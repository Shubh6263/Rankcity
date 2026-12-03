-- =========================================================================
-- RANKCITY PUBLIC LAUNCH PERSISTENCE MIGRATION (SELF-CONTAINED)
-- Ensures platform_settings, audit_logs, wallets, payments, bids, invoices,
-- reviews, leads, notifications, verifications, team members, favorites, and
-- fraud alerts exist and survive Render restarts. Safe to re-run (idempotent).
-- =========================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 0. PLATFORM SETTINGS & AUDIT LOGS (included here so migration works standalone)
CREATE TABLE IF NOT EXISTS public.platform_settings (
  id TEXT PRIMARY KEY DEFAULT 'global_default',
  max_sponsored_positions INTEGER NOT NULL DEFAULT 3 CHECK (max_sponsored_positions BETWEEN 1 AND 10),
  campaign_duration_days INTEGER NOT NULL DEFAULT 30 CHECK (campaign_duration_days BETWEEN 1 AND 365),
  default_min_bid_paise BIGINT NOT NULL DEFAULT 1000 CHECK (default_min_bid_paise >= 100),
  default_bid_increment_paise BIGINT NOT NULL DEFAULT 100 CHECK (default_bid_increment_paise >= 10),
  platform_commission_percent NUMERIC(5,2) NOT NULL DEFAULT 15.00 CHECK (platform_commission_percent >= 0),
  gst_percent NUMERIC(5,2) NOT NULL DEFAULT 18.00 CHECK (gst_percent >= 0),
  organic_page_size INTEGER NOT NULL DEFAULT 20 CHECK (organic_page_size BETWEEN 1 AND 100),
  instant_outbid_alerts BOOLEAN NOT NULL DEFAULT true,
  maintenance_mode BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.platform_settings (
  id, max_sponsored_positions, campaign_duration_days, default_min_bid_paise,
  default_bid_increment_paise, platform_commission_percent, gst_percent, organic_page_size
)
VALUES ('global_default', 3, 30, 1000, 100, 15.00, 18.00, 20)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id TEXT PRIMARY KEY DEFAULT ('aud_' || floor(extract(epoch from now()))::text || '_' || substr(md5(random()::text), 1, 6)),
  actor_id TEXT NOT NULL,
  actor_name TEXT NOT NULL DEFAULT 'System',
  actor_role TEXT NOT NULL DEFAULT 'SYSTEM',
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  ip_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON public.audit_logs (action, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_target ON public.audit_logs (target_type, target_id);

-- 1. PAYMENT REQUESTS TABLE (YouPI Gateway + Manual UPI UTR Verification)
CREATE TABLE IF NOT EXISTS public.payment_requests (
  id TEXT PRIMARY KEY,
  business_id TEXT NOT NULL DEFAULT 'wallet_topup',
  business_name TEXT,
  campaign_id TEXT NOT NULL DEFAULT '',
  user_id TEXT NOT NULL,
  amount_paise BIGINT NOT NULL,
  platform_fee_paise BIGINT NOT NULL DEFAULT 0,
  gst_paise BIGINT NOT NULL DEFAULT 0,
  total_amount_paise BIGINT NOT NULL,
  utr TEXT,
  payment_method TEXT NOT NULL DEFAULT 'UPI',
  upi_id TEXT,
  payment_reference TEXT,
  screenshot_url TEXT,
  status TEXT NOT NULL DEFAULT 'PAYMENT_PENDING',
  submitted_at TIMESTAMPTZ,
  verified_at TIMESTAMPTZ,
  verified_by TEXT,
  rejection_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payment_requests_user ON public.payment_requests (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payment_requests_status ON public.payment_requests (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payment_requests_ref ON public.payment_requests (payment_reference);
CREATE UNIQUE INDEX IF NOT EXISTS idx_payment_requests_utr_unique
  ON public.payment_requests (LOWER(utr))
  WHERE utr IS NOT NULL AND status <> 'PAYMENT_REJECTED';

-- 2. BIDS TABLE
CREATE TABLE IF NOT EXISTS public.bids (
  id TEXT PRIMARY KEY,
  campaign_id TEXT NOT NULL,
  publisher_id TEXT NOT NULL,
  publisher_name TEXT NOT NULL DEFAULT 'Business Owner',
  business_name TEXT NOT NULL DEFAULT 'Local Business',
  max_bid_paise BIGINT NOT NULL,
  effective_price_paise BIGINT NOT NULL,
  rank_awarded INTEGER NOT NULL DEFAULT 1,
  is_auto_bid BOOLEAN NOT NULL DEFAULT false,
  category_slug TEXT NOT NULL DEFAULT 'general',
  location_slug TEXT NOT NULL DEFAULT '',
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_bids_campaign ON public.bids (campaign_id, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_bids_publisher ON public.bids (publisher_id, timestamp DESC);

-- 3. INVOICES TABLE
CREATE TABLE IF NOT EXISTS public.invoices (
  id TEXT PRIMARY KEY,
  invoice_number TEXT UNIQUE NOT NULL,
  user_id TEXT NOT NULL,
  business_id TEXT,
  business_name TEXT,
  campaign_id TEXT,
  amount_paise BIGINT NOT NULL,
  tax_paise BIGINT NOT NULL DEFAULT 0,
  total_paise BIGINT NOT NULL,
  status TEXT NOT NULL DEFAULT 'paid',
  description TEXT NOT NULL,
  payment_method TEXT,
  gateway_ref TEXT,
  date TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_invoices_user ON public.invoices (user_id, date DESC);

-- 4. BUSINESS VERIFICATIONS TABLE
CREATE TABLE IF NOT EXISTS public.business_verifications (
  id TEXT PRIMARY KEY,
  business_id TEXT NOT NULL,
  business_name TEXT NOT NULL,
  submitted_by TEXT NOT NULL,
  submitter_name TEXT NOT NULL,
  document_type TEXT NOT NULL,
  document_number TEXT NOT NULL,
  document_url TEXT,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  rejection_reason TEXT,
  reviewed_by TEXT,
  reviewed_at TIMESTAMPTZ,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_verifications_status ON public.business_verifications (status, submitted_at DESC);

-- 5. NOTIFICATIONS TABLE
CREATE TABLE IF NOT EXISTS public.notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL,
  read BOOLEAN NOT NULL DEFAULT false,
  action_url TEXT,
  quick_bid_amount_paise BIGINT,
  campaign_id TEXT,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications (user_id, timestamp DESC);

-- 6. FAVORITES TABLE
CREATE TABLE IF NOT EXISTS public.favorites (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  business_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_favorite_user_business UNIQUE (user_id, business_id)
);

-- 7. TEAM MEMBERS TABLE
CREATE TABLE IF NOT EXISTS public.team_members (
  id TEXT PRIMARY KEY,
  business_id TEXT NOT NULL,
  business_name TEXT,
  user_id TEXT,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'BUSINESS_MANAGER',
  permissions JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'active',
  added_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. FRAUD ALERTS TABLE
CREATE TABLE IF NOT EXISTS public.fraud_alerts (
  id TEXT PRIMARY KEY,
  publisher_id TEXT NOT NULL,
  business_id TEXT,
  risk_score INTEGER NOT NULL DEFAULT 0,
  reason TEXT NOT NULL,
  ip_address TEXT,
  detected_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  status TEXT NOT NULL DEFAULT 'flagged'
);

-- 9. ADDITIONAL COLUMNS ON EXISTING TABLES (Guarded by table existence)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'businesses') THEN
    ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS verification_status TEXT NOT NULL DEFAULT 'unverified';
    ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS is_suspended BOOLEAN NOT NULL DEFAULT false;
    ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS profile_score NUMERIC(5,2) DEFAULT 0.0;
    ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS card_photos JSONB;
    ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS profile_photos JSONB;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'campaigns') THEN
    ALTER TABLE public.campaigns ADD COLUMN IF NOT EXISTS payment_id TEXT;
    ALTER TABLE public.campaigns ADD COLUMN IF NOT EXISTS duration_days INTEGER NOT NULL DEFAULT 30;
    ALTER TABLE public.campaigns ADD COLUMN IF NOT EXISTS effective_bid_paise BIGINT NOT NULL DEFAULT 1000;
    ALTER TABLE public.campaigns ADD COLUMN IF NOT EXISTS max_bid_paise BIGINT NOT NULL DEFAULT 1000;
    ALTER TABLE public.campaigns ADD COLUMN IF NOT EXISTS current_rank INTEGER NOT NULL DEFAULT 99;
    ALTER TABLE public.campaigns ADD COLUMN IF NOT EXISTS subcategory_id TEXT;
    ALTER TABLE public.campaigns ADD COLUMN IF NOT EXISTS suspension_reason TEXT;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'reviews') THEN
    ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS business_name TEXT;
    ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS user_avatar TEXT;
    ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS photos JSONB DEFAULT '[]'::jsonb;
    ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS reply JSONB;
    ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'enquiries') THEN
    ALTER TABLE public.enquiries ADD COLUMN IF NOT EXISTS business_name TEXT;
    ALTER TABLE public.enquiries ADD COLUMN IF NOT EXISTS campaign_id TEXT;
    ALTER TABLE public.enquiries ADD COLUMN IF NOT EXISTS service_requested TEXT;
    ALTER TABLE public.enquiries ADD COLUMN IF NOT EXISTS preferred_time TEXT;
    ALTER TABLE public.enquiries ADD COLUMN IF NOT EXISTS type TEXT NOT NULL DEFAULT 'enquiry';
    ALTER TABLE public.enquiries ADD COLUMN IF NOT EXISTS notes TEXT;
  END IF;
END $$;

-- 10. ENABLE RLS & SERVICE ROLE ACCESS
ALTER TABLE public.payment_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bids ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fraud_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'payment_requests',
    'bids',
    'invoices',
    'business_verifications',
    'notifications',
    'favorites',
    'team_members',
    'fraud_alerts',
    'platform_settings',
    'audit_logs'
  ]
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS "Service Role Full Access %I" ON public.%I', tbl, tbl);
    EXECUTE format('CREATE POLICY "Service Role Full Access %I" ON public.%I FOR ALL USING (auth.role() = ''service_role'') WITH CHECK (auth.role() = ''service_role'')', tbl, tbl);
  END LOOP;
END $$;
