-- =========================================================================
-- RANKCITY RANKING AND MONETIZATION MODEL MIGRATION
-- Run this in Supabase SQL Editor:
-- Dashboard -> SQL Editor -> New Query -> Paste & Run
-- =========================================================================

-- Enable UUID extension if not already available
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. PLATFORM CONFIGURATION TABLE
-- Configurable platform parameters (Req 7, 14):
-- - Up to 3 sponsored positions
-- - 30-day monthly campaign duration
-- - Minimum bid floor & bid increments
-- - Organic page size (20 results per page)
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

-- Seed initial global platform settings if not exists
INSERT INTO public.platform_settings (id, max_sponsored_positions, campaign_duration_days, default_min_bid_paise, default_bid_increment_paise, platform_commission_percent, gst_percent, organic_page_size)
VALUES ('global_default', 3, 30, 1000, 100, 15.00, 18.00, 20)
ON CONFLICT (id) DO NOTHING;

-- 2. ENSURE BUSINESSES TABLE SUPPORTS FREE LISTINGS & ORGANIC METRICS
-- Free listings are eligible for organic discovery without mandatory payment (Req 1, 2, 12).
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'businesses' AND column_name = 'verification_status') THEN
    ALTER TABLE public.businesses ADD COLUMN verification_status TEXT NOT NULL DEFAULT 'unverified' CHECK (verification_status IN ('unverified', 'pending', 'verified', 'rejected'));
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'businesses' AND column_name = 'is_suspended') THEN
    ALTER TABLE public.businesses ADD COLUMN is_suspended BOOLEAN NOT NULL DEFAULT false;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'businesses' AND column_name = 'profile_score') THEN
    ALTER TABLE public.businesses ADD COLUMN profile_score NUMERIC(5,2) DEFAULT 0.0;
  END IF;
END $$;

-- 3. CAMPAIGNS TABLE ENHANCEMENTS FOR MONTHLY SPONSORED AUCTIONS
-- Server-side auction calculations and payment lifecycle (Req 7, 9, 10)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'campaigns' AND column_name = 'payment_id') THEN
    ALTER TABLE public.campaigns ADD COLUMN payment_id TEXT;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'campaigns' AND column_name = 'duration_days') THEN
    ALTER TABLE public.campaigns ADD COLUMN duration_days INTEGER NOT NULL DEFAULT 30;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'campaigns' AND column_name = 'effective_bid_paise') THEN
    ALTER TABLE public.campaigns ADD COLUMN effective_bid_paise BIGINT NOT NULL DEFAULT 1000;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'campaigns' AND column_name = 'max_bid_paise') THEN
    ALTER TABLE public.campaigns ADD COLUMN max_bid_paise BIGINT NOT NULL DEFAULT 1000;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'campaigns' AND column_name = 'current_rank') THEN
    ALTER TABLE public.campaigns ADD COLUMN current_rank INTEGER NOT NULL DEFAULT 99;
  END IF;
END $$;

-- 4. PERFORMANCE INDEXES FOR ORGANIC & SPONSORED DISCOVERY
CREATE INDEX IF NOT EXISTS idx_businesses_organic_lookup 
  ON public.businesses (category_id, location_id, status, is_suspended);

CREATE INDEX IF NOT EXISTS idx_businesses_rating_reviews 
  ON public.businesses (rating DESC, review_count DESC);

CREATE INDEX IF NOT EXISTS idx_campaigns_auction_active 
  ON public.campaigns (category_id, location_id, status, end_date);

CREATE INDEX IF NOT EXISTS idx_campaigns_max_bid_desc 
  ON public.campaigns (max_bid_paise DESC, created_at ASC);

-- 5. AUDIT LOGS TABLE FOR STATE TRANSITIONS & BID INTEGRITY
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

COMMENT ON TABLE public.campaigns IS 'Sponsored monthly campaigns. Competitor max_bid_paise must NEVER be exposed publicly via client APIs.';
COMMENT ON TABLE public.businesses IS 'Local business listings. Free listings remain eligible for organic search discovery indefinitely.';
