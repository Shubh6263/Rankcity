import {
  initialUsers,
  initialCategories,
  initialLocations,
  initialBusinesses,
  initialCampaigns,
  initialBids,
  initialWallets,
  initialTransactions,
  initialNotifications,
  initialPositionHistory,
  initialFraudAlerts,
  initialVerifications,
  initialReviews,
  initialEnquiries,
  initialTeamMembers,
  initialInvoices,
  initialAuditLogs,
  initialFavorites,
  initialPayments,
} from './initialData';
import {
  User,
  Category,
  LocationHierarchy,
  Business,
  Campaign,
  BidRecord,
  Wallet,
  WalletTransaction,
  NotificationItem,
  FraudAlert,
  PositionHistoryPoint,
  AdminPlatformStats,
  BusinessVerification,
  Review,
  EnquiryLead,
  BusinessTeamMember,
  Invoice,
  AuditLog,
  Favorite,
  UserRole,
  PaymentRequest,
} from '@/types';
import { supabaseAdmin } from '@/lib/supabase/server';
import {
  persistAuditLog,
  persistBid,
  persistCampaign,
  persistEnquiry,
  persistFavorite,
  persistFraudAlert,
  persistInvoice,
  persistNotification,
  persistPaymentRequest,
  persistReview,
  persistSettings,
  persistTeamMember,
  persistTransaction,
  persistVerification,
  persistWallet,
  runAsyncPersist,
} from './supabaseSync';
import { locationDb } from '@/lib/location/service';
import { DEFAULT_PLATFORM_CONFIG, validatePlatformConfig } from '@/lib/billing/config';
import {
  PlatformConfig,
  SearchAndRankingContext,
  SearchAndRankingResponse,
  SponsoredPlacement,
  PaginatedOrganicResults,
} from '@/lib/ranking/types';
import { rankOrganicBusinesses, calculateOrganicScore } from '@/lib/ranking/organic';
import {
  recalculateAuctionRankings,
  getSponsoredPlacements,
  isCampaignEligibleForPlacement,
} from '@/lib/ranking/sponsored';

/**
 * System-internal Business Code generator.
 * Format: MC-[CITY_3]-[CAT_4]-[SEQ_4] (e.g. MC-IND-HOSP-1001)
 * Used by developers, API, and admin system; hidden from regular public users.
 */
export function generateBusinessCode(
  city: string = 'Indore',
  categoryIdOrSlug: string = 'GEN',
  sequenceNum: number = 1001
): string {
  const cityCode = (city || 'IND')
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
    .substring(0, 3) || 'IND';

  let catCode = 'GEN';
  const c = (categoryIdOrSlug || '').toLowerCase();
  if (c.includes('hosp') || c.includes('hotel') || c.includes('stay')) catCode = 'HOSP';
  else if (c.includes('din') || c.includes('rest') || c.includes('food') || c.includes('cafe')) catCode = 'DINE';
  else if (c.includes('health') || c.includes('med') || c.includes('clinic') || c.includes('hospit')) catCode = 'HLTH';
  else if (c.includes('serv') || c.includes('plumb') || c.includes('elect')) catCode = 'SERV';
  else if (c.includes('edu') || c.includes('school') || c.includes('coach')) catCode = 'EDUC';
  else if (c.includes('auto') || c.includes('car') || c.includes('bike')) catCode = 'AUTO';
  else if (c.includes('ret') || c.includes('shop') || c.includes('store')) catCode = 'RETL';
  else if (c.includes('real') || c.includes('prop')) catCode = 'PROP';
  else {
    catCode = categoryIdOrSlug.toUpperCase().replace(/[^A-Z]/g, '').substring(0, 4) || 'GEN';
  }

  const seqStr = String(sequenceNum).padStart(4, '0');
  return `MC-${cityCode}-${catCode}-${seqStr}`;
}

class DatabaseStore {
  users: User[] = [...initialUsers];
  categories: Category[] = [...initialCategories];
  locations: LocationHierarchy[] = [...initialLocations];
  businesses: Business[] = [...initialBusinesses];
  campaigns: Campaign[] = [...initialCampaigns];

  private syncPromise: Promise<void> | null = null;
  private hasSynced = false;

  constructor() {
    // Ensure every business in memory has a unique businessCode assigned
    let seq = 1001;
    this.businesses.forEach((biz) => {
      if (!biz.businessCode) {
        biz.businessCode = generateBusinessCode(biz.city, biz.categoryId, seq++);
      }
    });

    this.ensureSynced();
  }

  async ensureSynced(): Promise<void> {
    if (this.hasSynced) return;
    if (!this.syncPromise) {
      this.syncPromise = this.syncWithSupabase().finally(() => {
        this.hasSynced = true;
      });
    }
    return this.syncPromise;
  }

  async syncWithSupabase() {
    try {
      const [
        bizResult,
        campResult,
        catResult,
        locResult,
        profResult,
        walletResult,
        txResult,
        payResult,
        bidResult,
        invResult,
        revResult,
        enqResult,
        verifResult,
        notifResult,
        favResult,
        teamResult,
        fraudResult,
        auditResult,
        settingsResult,
      ] = await Promise.allSettled([
        supabaseAdmin.from('businesses').select('*'),
        supabaseAdmin.from('campaigns').select('*'),
        supabaseAdmin.from('categories').select('*'),
        supabaseAdmin.from('locations').select('*'),
        supabaseAdmin.from('profiles').select('*'),
        supabaseAdmin.from('wallets').select('*'),
        supabaseAdmin.from('wallet_transactions').select('*').order('timestamp', { ascending: false }),
        supabaseAdmin.from('payment_requests').select('*').order('created_at', { ascending: false }),
        supabaseAdmin.from('bids').select('*').order('timestamp', { ascending: false }),
        supabaseAdmin.from('invoices').select('*').order('date', { ascending: false }),
        supabaseAdmin.from('reviews').select('*').order('created_at', { ascending: false }),
        supabaseAdmin.from('enquiries').select('*').order('created_at', { ascending: false }),
        supabaseAdmin.from('business_verifications').select('*').order('submitted_at', { ascending: false }),
        supabaseAdmin.from('notifications').select('*').order('timestamp', { ascending: false }),
        supabaseAdmin.from('favorites').select('*'),
        supabaseAdmin.from('team_members').select('*'),
        supabaseAdmin.from('fraud_alerts').select('*').order('detected_at', { ascending: false }),
        supabaseAdmin.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(200),
        supabaseAdmin.from('platform_settings').select('*').eq('id', 'global_default').maybeSingle(),
      ]);

      if (profResult.status === 'fulfilled' && !profResult.value.error && Array.isArray(profResult.value.data)) {
        this.users = profResult.value.data.map((u: any) => ({
          id: u.id,
          name: u.name || 'User',
          email: u.email || '',
          role: (u.role || 'CUSTOMER') as UserRole,
          phone: u.phone || '',
          companyName: u.company_name || undefined,
          avatarUrl: u.avatar_url || undefined,
          createdAt: u.created_at || new Date().toISOString(),
        }));
      }

      if (bizResult.status === 'fulfilled' && !bizResult.value.error && Array.isArray(bizResult.value.data)) {
        this.businesses = bizResult.value.data.map((b: any) => ({
          id: b.id,
          ownerId: b.owner_id,
          name: b.name,
          slug: b.slug,
          description: b.description || '',
          categoryId: b.category_id,
          locationId: b.location_id,
          stateId: b.state_id,
          districtId: b.district_id,
          cityId: b.city_id,
          localityId: b.locality_id,
          address: b.address,
          locality: b.locality,
          city: b.city,
          state: b.state,
          country: b.country,
          pincode: b.pincode,
          latitude: b.latitude,
          longitude: b.longitude,
          phone: b.phone,
          whatsapp: b.whatsapp,
          email: b.email,
          website: b.website,
          openingHours: b.opening_hours,
          priceRange: b.price_range,
          services: Array.isArray(b.services) ? b.services : [],
          amenities: Array.isArray(b.amenities) ? b.amenities : [],
          coverImage: b.cover_image,
          photos: Array.isArray(b.photos) ? b.photos : [],
          cardPhotos: Array.isArray(b.card_photos) ? b.card_photos : undefined,
          profilePhotos: Array.isArray(b.profile_photos) ? b.profile_photos : undefined,
          rating: Number(b.rating) || 0,
          reviewCount: Number(b.review_count) || 0,
          isVerified: b.is_verified ?? false,
          isFeatured: b.is_featured ?? false,
          verificationStatus: b.verification_status || undefined,
          isSuspended: b.is_suspended ?? false,
          status: b.status || 'approved',
          totalViews: b.total_views || 0,
          totalCalls: b.total_calls || 0,
          totalWhatsapp: b.total_whatsapp || 0,
          totalDirections: b.total_directions || 0,
          totalWebsiteClicks: b.total_website_clicks || 0,
          createdAt: b.created_at,
          title: b.name,
          url: b.website || '',
        }));
      }

      if (campResult.status === 'fulfilled' && !campResult.value.error && Array.isArray(campResult.value.data)) {
        this.campaigns = campResult.value.data.map((c: any) => ({
          id: c.id,
          businessId: c.business_id,
          websiteId: c.business_id,
          publisherId: c.publisher_id,
          categoryId: c.category_id,
          subcategoryId: c.subcategory_id || undefined,
          locationId: c.location_id,
          targetRank: c.target_rank || 1,
          currentRank: c.current_rank || 1,
          maxBidPaise: Number(c.max_bid_paise) || 1000,
          effectiveBidPaise: Number(c.effective_bid_paise) || 1000,
          spentPaise: Number(c.spent_paise) || 0,
          durationDays: Number(c.duration_days) || 30,
          startDate: c.start_date,
          endDate: c.end_date,
          status: c.status || 'active',
          suspensionReason: c.suspension_reason || undefined,
          paymentId: c.payment_id || undefined,
          autoBidEnabled: c.auto_bid_enabled || false,
          maxBudgetPaise: Number(c.max_budget_paise) || 50000,
          createdAt: c.created_at,
          updatedAt: c.updated_at,
        }));
      }

      if (catResult.status === 'fulfilled' && !catResult.value.error && catResult.value.data && catResult.value.data.length > 0) {
        this.categories = catResult.value.data.map((cat: any) => {
          const original = initialCategories.find((c) => c.id === cat.id);
          return {
            id: cat.id,
            name: cat.name,
            slug: cat.slug,
            description: cat.description || '',
            iconName: cat.icon_name || 'Building2',
            minBidPaise: Number(cat.min_bid_paise) || 1000,
            bidIncrementPaise: Number(cat.bid_increment_paise) || 100,
            commissionPercent: cat.commission_percent || 15,
            isActive: cat.is_active ?? true,
            subcategories: original?.subcategories || [],
          };
        });
      }

      if (locResult.status === 'fulfilled' && !locResult.value.error && locResult.value.data && locResult.value.data.length > 0) {
        this.locations = locResult.value.data.map((l: any) => ({
          id: l.id,
          country: l.country,
          state: l.state,
          city: l.city,
          locality: l.locality,
          slug: l.slug,
          latitude: l.latitude,
          longitude: l.longitude,
        }));
      }

      if (walletResult.status === 'fulfilled' && !walletResult.value.error && Array.isArray(walletResult.value.data)) {
        walletResult.value.data.forEach((w: any) => {
          this.wallets[w.user_id] = {
            userId: w.user_id,
            balancePaise: Number(w.balance_paise) || 0,
            reservedPaise: Number(w.reserved_paise) || 0,
            updatedAt: w.updated_at || new Date().toISOString(),
          };
        });
      }

      if (txResult.status === 'fulfilled' && !txResult.value.error && Array.isArray(txResult.value.data) && txResult.value.data.length > 0) {
        this.transactions = txResult.value.data.map((t: any) => ({
          id: t.id,
          userId: t.user_id,
          amountPaise: Number(t.amount_paise) || 0,
          type: t.type,
          status: t.status,
          description: t.description,
          paymentMethod: t.payment_method,
          gatewayRef: t.gateway_ref || undefined,
          upiId: t.upi_id || undefined,
          timestamp: t.timestamp,
        }));
      }

      if (payResult.status === 'fulfilled' && !payResult.value.error && Array.isArray(payResult.value.data) && payResult.value.data.length > 0) {
        this.payments = payResult.value.data.map((p: any) => ({
          id: p.id,
          businessId: p.business_id || 'wallet_topup',
          businessName: p.business_name || undefined,
          campaignId: p.campaign_id || '',
          userId: p.user_id,
          amountPaise: Number(p.amount_paise) || 0,
          platformFeePaise: Number(p.platform_fee_paise) || 0,
          gstPaise: Number(p.gst_paise) || 0,
          totalAmountPaise: Number(p.total_amount_paise) || 0,
          utr: p.utr || undefined,
          paymentMethod: p.payment_method || 'UPI',
          upiId: p.upi_id || undefined,
          paymentReference: p.payment_reference || undefined,
          screenshotUrl: p.screenshot_url || undefined,
          status: p.status,
          submittedAt: p.submitted_at || undefined,
          verifiedAt: p.verified_at || undefined,
          verifiedBy: p.verified_by || undefined,
          rejectionReason: p.rejection_reason || undefined,
          createdAt: p.created_at,
          updatedAt: p.updated_at || undefined,
        }));
      }

      if (bidResult.status === 'fulfilled' && !bidResult.value.error && Array.isArray(bidResult.value.data) && bidResult.value.data.length > 0) {
        this.bids = bidResult.value.data.map((b: any) => ({
          id: b.id,
          campaignId: b.campaign_id,
          publisherId: b.publisher_id,
          publisherName: b.publisher_name,
          businessName: b.business_name,
          websiteTitle: b.business_name,
          maxBidPaise: Number(b.max_bid_paise) || 0,
          effectivePricePaise: Number(b.effective_price_paise) || 0,
          rankAwarded: Number(b.rank_awarded) || 1,
          isAutoBid: Boolean(b.is_auto_bid),
          categorySlug: b.category_slug,
          locationSlug: b.location_slug,
          timestamp: b.timestamp,
        }));
      }

      if (invResult.status === 'fulfilled' && !invResult.value.error && Array.isArray(invResult.value.data) && invResult.value.data.length > 0) {
        this.invoices = invResult.value.data.map((i: any) => ({
          id: i.id,
          invoiceNumber: i.invoice_number,
          userId: i.user_id,
          businessId: i.business_id || undefined,
          businessName: i.business_name || undefined,
          campaignId: i.campaign_id || undefined,
          amountPaise: Number(i.amount_paise) || 0,
          taxPaise: Number(i.tax_paise) || 0,
          totalPaise: Number(i.total_paise) || 0,
          status: i.status,
          description: i.description,
          paymentMethod: i.payment_method || undefined,
          gatewayRef: i.gateway_ref || undefined,
          date: i.date,
        }));
      }

      if (revResult.status === 'fulfilled' && !revResult.value.error && Array.isArray(revResult.value.data) && revResult.value.data.length > 0) {
        this.reviews = revResult.value.data.map((r: any) => ({
          id: r.id,
          businessId: r.business_id,
          businessName: r.business_name || '',
          userId: r.user_id,
          userName: r.user_name,
          userAvatar: r.user_avatar || undefined,
          rating: Number(r.rating) || 5,
          comment: r.comment,
          photos: Array.isArray(r.photos) ? r.photos : [],
          reply: r.reply || undefined,
          status: r.status || 'approved',
          createdAt: r.created_at,
          updatedAt: r.updated_at || undefined,
        }));
      }

      if (enqResult.status === 'fulfilled' && !enqResult.value.error && Array.isArray(enqResult.value.data) && enqResult.value.data.length > 0) {
        this.enquiries = enqResult.value.data.map((e: any) => ({
          id: e.id,
          businessId: e.business_id,
          businessName: e.business_name || '',
          campaignId: e.campaign_id || undefined,
          customerName: e.name,
          customerPhone: e.phone,
          customerEmail: e.email || undefined,
          message: e.message,
          serviceRequested: e.service_requested || undefined,
          preferredTime: e.preferred_time || undefined,
          type: e.type || 'enquiry',
          status: e.status || 'new',
          notes: e.notes || undefined,
          createdAt: e.created_at,
        }));
      }

      if (verifResult.status === 'fulfilled' && !verifResult.value.error && Array.isArray(verifResult.value.data) && verifResult.value.data.length > 0) {
        this.verifications = verifResult.value.data.map((v: any) => ({
          id: v.id,
          businessId: v.business_id,
          businessName: v.business_name,
          submittedBy: v.submitted_by,
          submitterName: v.submitter_name,
          documentType: v.document_type,
          documentNumber: v.document_number,
          documentUrl: v.document_url || undefined,
          notes: v.notes || undefined,
          status: v.status,
          rejectionReason: v.rejection_reason || undefined,
          reviewedBy: v.reviewed_by || undefined,
          reviewedAt: v.reviewed_at || undefined,
          submittedAt: v.submitted_at,
        }));
      }

      if (notifResult.status === 'fulfilled' && !notifResult.value.error && Array.isArray(notifResult.value.data) && notifResult.value.data.length > 0) {
        this.notifications = notifResult.value.data.map((n: any) => ({
          id: n.id,
          userId: n.user_id,
          title: n.title,
          message: n.message,
          type: n.type,
          read: Boolean(n.read),
          actionUrl: n.action_url || undefined,
          quickBidAmountPaise: n.quick_bid_amount_paise ? Number(n.quick_bid_amount_paise) : undefined,
          campaignId: n.campaign_id || undefined,
          timestamp: n.timestamp,
        }));
      }

      if (favResult.status === 'fulfilled' && !favResult.value.error && Array.isArray(favResult.value.data)) {
        this.favorites = favResult.value.data.map((f: any) => ({
          id: f.id,
          userId: f.user_id,
          businessId: f.business_id,
          createdAt: f.created_at,
        }));
      }

      if (teamResult.status === 'fulfilled' && !teamResult.value.error && Array.isArray(teamResult.value.data)) {
        this.teamMembers = teamResult.value.data.map((m: any) => ({
          id: m.id,
          businessId: m.business_id,
          businessName: m.business_name || undefined,
          userId: m.user_id || undefined,
          name: m.name,
          email: m.email,
          role: m.role,
          permissions: Array.isArray(m.permissions) ? m.permissions : [],
          status: m.status,
          addedAt: m.added_at,
        }));
      }

      if (fraudResult.status === 'fulfilled' && !fraudResult.value.error && Array.isArray(fraudResult.value.data)) {
        this.fraudAlerts = fraudResult.value.data.map((f: any) => ({
          id: f.id,
          publisherId: f.publisher_id,
          businessId: f.business_id || undefined,
          riskScore: Number(f.risk_score) || 0,
          reason: f.reason,
          ipAddress: f.ip_address || '',
          detectedAt: f.detected_at,
          status: f.status,
        }));
      }

      if (auditResult.status === 'fulfilled' && !auditResult.value.error && Array.isArray(auditResult.value.data) && auditResult.value.data.length > 0) {
        this.auditLogs = auditResult.value.data.map((a: any) => ({
          id: a.id,
          actorId: a.actor_id,
          actorName: a.actor_name,
          actorRole: a.actor_role,
          action: a.action,
          targetType: a.target_type,
          targetId: a.target_id,
          details: a.details || {},
          ipAddress: a.ip_address || undefined,
          timestamp: a.created_at,
        }));
      }

      if (settingsResult.status === 'fulfilled' && !settingsResult.value.error && settingsResult.value.data) {
        const s = settingsResult.value.data;
        this.settings = {
          ...this.settings,
          maxSponsoredPositions: Number(s.max_sponsored_positions) || this.settings.maxSponsoredPositions,
          campaignDurationDays: Number(s.campaign_duration_days) || this.settings.campaignDurationDays,
          defaultMinBidPaise: Number(s.default_min_bid_paise) || this.settings.defaultMinBidPaise,
          defaultBidIncrementPaise: Number(s.default_bid_increment_paise) || this.settings.defaultBidIncrementPaise,
          defaultIncrementPaise: Number(s.default_bid_increment_paise) || this.settings.defaultIncrementPaise,
          platformCommissionPercent: Number(s.platform_commission_percent) || this.settings.platformCommissionPercent,
          gstPercent: Number(s.gst_percent) || this.settings.gstPercent,
          organicPageSize: Number(s.organic_page_size) || this.settings.organicPageSize,
          instantOutbidAlerts: s.instant_outbid_alerts ?? this.settings.instantOutbidAlerts,
          maintenanceMode: s.maintenance_mode ?? this.settings.maintenanceMode,
        };
      }
    } catch (e) {
      console.error('Supabase parallel sync notice:', e);
    }
  }
  bids: BidRecord[] = [...initialBids];
  wallets: Record<string, Wallet> = { ...initialWallets };
  transactions: WalletTransaction[] = [...initialTransactions];
  notifications: NotificationItem[] = [...initialNotifications];
  positionHistory: Record<string, PositionHistoryPoint[]> = { ...initialPositionHistory };
  fraudAlerts: FraudAlert[] = [...initialFraudAlerts];
  verifications: BusinessVerification[] = [...initialVerifications];
  reviews: Review[] = [...initialReviews];
  enquiries: EnquiryLead[] = [...initialEnquiries];
  teamMembers: BusinessTeamMember[] = [...initialTeamMembers];
  invoices: Invoice[] = [...initialInvoices];
  auditLogs: AuditLog[] = [...initialAuditLogs];
  favorites: Favorite[] = [...initialFavorites];
  payments: PaymentRequest[] = [...initialPayments];

  // Global platform ranking, auction, and billing settings (Req 7, 14)
  settings: PlatformConfig & { currency: string } = {
    ...DEFAULT_PLATFORM_CONFIG,
    currency: 'INR',
  };

  // Backwards compatibility getter for websites
  get websites(): Business[] {
    return this.businesses;
  }

  // --- Users ---
  getUsers(): User[] {
    return this.users;
  }

  getUser(id: string): User | undefined {
    return this.users.find((u) => u.id === id);
  }

  private isAdminEmail(email?: string): boolean {
    if (!email) return false;
    const raw = process.env.ADMIN_EMAILS || '';
    const allowed = raw
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    return allowed.includes(email.trim().toLowerCase());
  }

  upsertUser(data: { id: string; name: string; email: string; role?: UserRole; phone?: string; avatarUrl?: string }): User {
    const elevatedByEmail = this.isAdminEmail(data.email);
    let user = this.users.find((u) => u.id === data.id);
    if (user) {
      let changed = false;
      if (data.name && user.name !== data.name) {
        user.name = data.name;
        changed = true;
      }
      if (data.email && user.email !== data.email) {
        user.email = data.email;
        changed = true;
      }
      if (data.avatarUrl && user.avatarUrl !== data.avatarUrl) {
        user.avatarUrl = data.avatarUrl;
        changed = true;
      }
      if (elevatedByEmail && user.role !== 'SUPER_ADMIN' && user.role !== 'ADMIN') {
        user.role = 'SUPER_ADMIN';
        changed = true;
      }
      if (changed) {
        runAsyncPersist('profiles.update', () =>
          supabaseAdmin.from('profiles').upsert({
            id: user!.id,
            name: user!.name,
            email: user!.email,
            role: user!.role,
            phone: user!.phone || null,
            avatar_url: user!.avatarUrl || null,
          }, { onConflict: 'id' })
        );
      }
      return user;
    }
    user = {
      id: data.id,
      name: data.name || 'Member',
      email: data.email || '',
      role: elevatedByEmail ? 'SUPER_ADMIN' : (data.role || 'CUSTOMER'),
      phone: data.phone || '',
      avatarUrl: data.avatarUrl,
      createdAt: new Date().toISOString(),
    };
    this.users.push(user);

    // Asynchronously persist profile to Supabase
    runAsyncPersist('profiles.upsert', () =>
      supabaseAdmin.from('profiles').upsert({
        id: user!.id,
        name: user!.name,
        email: user!.email,
        role: user!.role,
        phone: user!.phone || null,
        avatar_url: user!.avatarUrl || null,
      }, { onConflict: 'id' })
    );

    return user;
  }

  updateUser(id: string, updates: Partial<User>): User | null {
    const user = this.users.find((u) => u.id === id);
    if (!user) return null;
    Object.assign(user, updates);

    // Asynchronously persist profile updates to Supabase
    supabaseAdmin.from('profiles').upsert({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone || null,
      avatar_url: user.avatarUrl || null,
    }).then(({ error }: any) => {
      if (error) console.error('Supabase profile update error:', error);
    });

    return user;
  }

  // --- Categories & Locations ---
  getCategories(): Category[] {
    return this.categories;
  }

  getCategoryBySlug(slug: string): Category | undefined {
    const normalized = slug.toLowerCase();
    const aliasMap: Record<string, string> = {
      dining: 'restaurants',
      food: 'restaurants',
      hospitality: 'hotels',
      hotel: 'hotels',
      medical: 'healthcare',
      health: 'healthcare',
      fitness: 'services',
      service: 'services',
      retail: 'shopping',
      shop: 'shopping',
      coaching: 'education',
    };
    const targetSlug = aliasMap[normalized] || normalized;
    return this.categories.find((c) => c.slug === targetSlug || c.id === targetSlug || c.slug === normalized);
  }

  getCategoryById(id: string): Category | undefined {
    return this.categories.find((c) => c.id === id);
  }

  updateCategory(id: string, updates: Partial<Category>): Category | null {
    const cat = this.categories.find((c) => c.id === id);
    if (!cat) return null;
    Object.assign(cat, updates);
    return cat;
  }

  getLocations(): LocationHierarchy[] {
    return this.locations;
  }

  getLocationBySlug(slug: string): LocationHierarchy | undefined {
    const existing = this.locations.find((l) => l.slug === slug || l.city.toLowerCase() === slug.toLowerCase());
    if (existing) return existing;

    const found = locationDb.getCities({ search: slug, limit: 1 }).items[0];
    if (found) {
      const d = locationDb.getDistrictById(found.districtId);
      const s = d ? locationDb.getStateById(d.stateId) : undefined;
      return {
        id: found.id,
        name: found.name,
        city: found.name,
        state: s?.name || 'Madhya Pradesh',
        stateId: s?.id,
        country: 'India',
        district: d?.name,
        districtId: d?.id,
        slug: found.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        latitude: found.latitude,
        longitude: found.longitude,
      };
    }
    return undefined;
  }

  getLocationById(id: string): LocationHierarchy | undefined {
    const existing = this.locations.find((l) => l.id === id);
    if (existing) return existing;

    const city = locationDb.getCityById(id);
    if (city) {
      const d = locationDb.getDistrictById(city.districtId);
      const s = d ? locationDb.getStateById(d.stateId) : undefined;
      return {
        id: city.id,
        name: city.name,
        city: city.name,
        state: s?.name || 'Madhya Pradesh',
        stateId: s?.id,
        country: 'India',
        district: d?.name,
        districtId: d?.id,
        slug: city.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        latitude: city.latitude,
        longitude: city.longitude,
      };
    }
    return undefined;
  }

  // --- Businesses ---
  getBusinesses(
    filter?:
      | string
      | {
          ownerId?: string;
          locationId?: string;
          cityId?: string;
          districtId?: string;
          stateId?: string;
          city?: string;
          pincode?: string;
          search?: string;
        }
  ): Business[] {
    if (!filter) return this.businesses;
    if (typeof filter === 'string') {
      return this.businesses.filter((b) => b.ownerId === filter);
    }

    return this.businesses.filter((b) => {
      if (filter.ownerId && b.ownerId !== filter.ownerId) return false;
      if (filter.locationId && b.locationId !== filter.locationId && b.cityId !== filter.locationId) return false;
      if (filter.cityId && b.cityId !== filter.cityId && b.locationId !== filter.cityId) return false;
      if (filter.districtId && b.districtId !== filter.districtId) return false;
      if (filter.stateId && b.stateId !== filter.stateId) return false;
      if (filter.city && (!b.city || b.city.toLowerCase() !== filter.city.toLowerCase())) return false;
      if (filter.pincode && b.pincode !== filter.pincode) return false;
      if (filter.search) {
        const q = filter.search.toLowerCase();
        const matchName = b.name ? b.name.toLowerCase().includes(q) : false;
        const matchCity = b.city ? b.city.toLowerCase().includes(q) : false;
        const matchAddr = b.address ? b.address.toLowerCase().includes(q) : false;
        const matchCode = b.businessCode ? b.businessCode.toLowerCase().includes(q) : false;
        if (!matchName && !matchCity && !matchAddr && !matchCode) return false;
      }
      return true;
    });
  }

  getWebsites(
    filter?:
      | string
      | {
          ownerId?: string;
          locationId?: string;
          cityId?: string;
          districtId?: string;
          stateId?: string;
          city?: string;
          pincode?: string;
          search?: string;
        }
  ): Business[] {
    return this.getBusinesses(filter);
  }

  getBusinessById(id: string): Business | undefined {
    if (!id) return undefined;
    const cleanUpper = id.trim().toUpperCase();
    return this.businesses.find((b) => b.id === id || b.businessCode?.toUpperCase() === cleanUpper);
  }

  getBusinessByCode(code: string): Business | undefined {
    if (!code) return undefined;
    const cleanUpper = code.trim().toUpperCase();
    return this.businesses.find((b) => b.businessCode?.toUpperCase() === cleanUpper);
  }

  getWebsiteById(id: string): Business | undefined {
    return this.getBusinessById(id);
  }

  getBusinessBySlug(slug: string): Business | undefined {
    if (!slug) return undefined;
    const s = slug.toLowerCase();
    const cleanUpper = slug.trim().toUpperCase();
    return (
      this.businesses.find(
        (b) => b.slug.toLowerCase() === s || b.businessCode?.toUpperCase() === cleanUpper
      ) ||
      (s === 'the-grand-palace-hotel-suites-indore'
        ? this.businesses.find((b) => b.slug === 'hotel-the-grand-imperial' || b.id === 'biz_hotel_grand_palace')
        : undefined) ||
      (s === 'hotel-the-grand-imperial'
        ? this.businesses.find((b) => b.id === 'biz_hotel_grand_palace')
        : undefined)
    );
  }

  createBusiness(data: {
    ownerId: string;
    name: string;
    description: string;
    fullDescription?: string;
    businessType?: string;
    yearEstablished?: number;
    categoryId: string;
    subcategoryId?: string;
    locationId?: string;
    stateId?: string;
    districtId?: string;
    cityId?: string;
    localityId?: string;
    pincodeId?: string;
    address: string;
    locality?: string;
    city?: string;
    state?: string;
    country?: string;
    pincode?: string;
    landmark?: string;
    buildingInfo?: string;
    serviceAreas?: string[];
    phone: string;
    alternatePhone?: string;
    whatsapp?: string;
    whatsappEnabled?: boolean;
    email: string;
    website?: string;
    directionsUrl?: string;
    logo?: string;
    coverImage?: string;
    photos?: string[];
    openingHours?: string;
    weeklyHours?: Record<string, { open: string; close: string; isClosed?: boolean; isOpen24Hours?: boolean }>;
    priceRange?: '₹' | '₹₹' | '₹₹₹' | '₹₹₹₹';
    startingPrice?: string;
    services?: string[];
    amenities?: string[];
    businessAttributes?: string[];
    socialLinks?: {
      instagram?: string;
      facebook?: string;
      twitter?: string;
      linkedin?: string;
    };
    googleBusinessUrl?: string;
    ownerName?: string;
    ownerDesignation?: string;
    ownerPhone?: string;
    ownerEmail?: string;
    verificationDocType?: string;
    verificationDocNumber?: string;
    verificationDocUrl?: string;
  }): { success: boolean; business?: Business; error?: string } {
    if (!data.name?.trim()) {
      return { success: false, error: 'Business name is required.' };
    }
    if (!data.address?.trim()) {
      return { success: false, error: 'Business address is required.' };
    }
    if (!data.phone?.trim()) {
      return { success: false, error: 'Contact phone number is required.' };
    }

    // Optional website URL validation if provided
    if (data.website?.trim()) {
      try {
        const u = new URL(data.website.startsWith('http') ? data.website : `https://${data.website}`);
        data.website = u.href;
      } catch {
        return { success: false, error: 'Please enter a valid website URL or leave it empty.' };
      }
    }

    const loc = (data.locationId ? this.getLocationById(data.locationId) : undefined) || this.locations[0];
    const slugBase = data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const citySlug = (data.city || loc.city).toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const slug = `${slugBase}-${citySlug}-${Math.random().toString(36).substring(2, 5)}`;

    const customDirections = data.directionsUrl?.trim()
      ? (data.directionsUrl.startsWith('http') ? data.directionsUrl : `https://${data.directionsUrl}`)
      : `https://maps.google.com/?q=${encodeURIComponent(data.name + ' ' + data.address + ' ' + (data.city || loc.city))}`;

    const businessSeq = this.businesses.length + 1001;
    const businessCode = generateBusinessCode(data.city || loc.city, data.categoryId, businessSeq);

    const newBusiness: Business = {
      id: `biz_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      businessCode,
      ownerId: data.ownerId,
      name: data.name,
      slug,
      description: data.description,
      fullDescription: data.fullDescription || data.description,
      businessType: data.businessType || 'Retail Store',
      yearEstablished: data.yearEstablished,
      categoryId: data.categoryId,
      subcategoryId: data.subcategoryId,
      locationId: data.locationId || data.cityId || loc.id,
      stateId: data.stateId,
      districtId: data.districtId,
      cityId: data.cityId,
      localityId: data.localityId,
      pincodeId: data.pincodeId,
      address: data.address,
      locality: data.locality || loc.locality || 'City Center',
      city: data.city || loc.city,
      state: data.state || loc.state,
      country: data.country || loc.country || 'India',
      pincode: data.pincode || '452010',
      landmark: data.landmark,
      buildingInfo: data.buildingInfo,
      serviceAreas: data.serviceAreas,
      latitude: loc.latitude || 22.7196,
      longitude: loc.longitude || 75.8577,
      phone: data.phone,
      alternatePhone: data.alternatePhone,
      whatsapp: data.whatsapp || data.phone,
      whatsappEnabled: data.whatsappEnabled ?? true,
      email: data.email,
      website: data.website || undefined,
      directionsUrl: customDirections,
      mapLink: customDirections,
      logo: data.logo,
      coverImage: data.coverImage,
      photos: data.photos || [],
      openingHours: data.openingHours || 'Open Mon - Sat: 9:00 AM - 9:00 PM',
      weeklyHours: data.weeklyHours,
      priceRange: data.priceRange || '₹₹',
      startingPrice: data.startingPrice,
      services: data.services || ['Consultation', 'Express Service', 'Appointments'],
      amenities: data.amenities || ['Parking', 'Air Conditioned', 'Card Accepted', 'UPI Accepted'],
      businessAttributes: data.businessAttributes || [],
      socialLinks: data.socialLinks,
      googleBusinessUrl: data.googleBusinessUrl,
      ownerName: data.ownerName,
      ownerDesignation: data.ownerDesignation,
      ownerPhone: data.ownerPhone,
      ownerEmail: data.ownerEmail,
      verificationDocType: data.verificationDocType,
      verificationDocNumber: data.verificationDocNumber,
      verificationDocUrl: data.verificationDocUrl,
      rating: 0,
      reviewCount: 0,
      isVerified: (data as any).isVerified ?? false,
      isFeatured: false,
      status: 'approved',
      totalViews: 0,
      totalCalls: 0,
      totalWhatsapp: 0,
      totalDirections: 0,
      totalWebsiteClicks: 0,
      createdAt: new Date().toISOString(),
      title: data.name,
      url: data.website || customDirections,
    };

    this.businesses.unshift(newBusiness);

    // Asynchronously persist to Supabase with FK guarantee
    const insertBusinessToSupabase = () => {
      supabaseAdmin.from('businesses').upsert({
        id: newBusiness.id,
        owner_id: newBusiness.ownerId,
        name: newBusiness.name,
        slug: newBusiness.slug,
        description: newBusiness.description,
        category_id: newBusiness.categoryId,
        location_id: newBusiness.locationId,
        state_id: newBusiness.stateId,
        district_id: newBusiness.districtId,
        city_id: newBusiness.cityId,
        address: newBusiness.address,
        locality: newBusiness.locality,
        city: newBusiness.city,
        state: newBusiness.state,
        country: newBusiness.country,
        pincode: newBusiness.pincode,
        latitude: newBusiness.latitude,
        longitude: newBusiness.longitude,
        phone: newBusiness.phone,
        whatsapp: newBusiness.whatsapp,
        email: newBusiness.email,
        website: newBusiness.website,
        opening_hours: newBusiness.openingHours,
        price_range: newBusiness.priceRange,
        services: newBusiness.services,
        amenities: newBusiness.amenities,
        rating: newBusiness.rating,
        review_count: newBusiness.reviewCount,
        is_verified: newBusiness.isVerified,
        is_featured: newBusiness.isFeatured,
        status: newBusiness.status,
      }, { onConflict: 'id' }).then(({ error }: any) => {
        if (error) console.error('Supabase business upsert error:', error);
      });
    };

    if (newBusiness.ownerId) {
      supabaseAdmin.from('profiles').upsert({
        id: newBusiness.ownerId,
        name: newBusiness.ownerName || 'Business Owner',
        email: newBusiness.email || newBusiness.ownerEmail || '',
        role: 'BUSINESS_OWNER',
      }, { onConflict: 'id' }).then(() => {
        insertBusinessToSupabase();
      });
    } else {
      insertBusinessToSupabase();
    }

    return { success: true, business: newBusiness };
  }

  // Alias for backward compatibility
  createWebsite(data: any) {
    return this.createBusiness({
      ownerId: data.publisherId || data.ownerId,
      name: data.title || data.name,
      description: data.description,
      categoryId: data.categoryId,
      subcategoryId: data.subcategoryId,
      locationId: data.locationId,
      address: data.address || 'Commercial Center, Main Road',
      phone: data.contactPhone || '+91 98260 00000',
      email: data.contactEmail || data.email,
      website: data.url || data.website,
    });
  }

  updateBusiness(id: string, updates: Partial<Business>): Business | null {
    const biz = this.businesses.find((b) => b.id === id || b.slug === id);
    if (!biz) return null;

    // Optional website URL cleanup if modified
    if (updates.website !== undefined) {
      if (updates.website && updates.website.trim()) {
        try {
          const u = new URL(updates.website.startsWith('http') ? updates.website : `https://${updates.website}`);
          updates.website = u.href;
        } catch {
          // ignore or keep as is
        }
      } else {
        updates.website = undefined;
      }
    }

    // Directions URL formatting if modified
    if (updates.directionsUrl !== undefined && updates.directionsUrl.trim()) {
      const dUrl = updates.directionsUrl.startsWith('http') ? updates.directionsUrl : `https://${updates.directionsUrl}`;
      updates.directionsUrl = dUrl;
      updates.mapLink = dUrl;
    }

    // Update title/url compatibility fields if name/website changed
    if (updates.name) {
      updates.title = updates.name;
    }
    if (updates.website || updates.directionsUrl) {
      updates.url = updates.website || updates.directionsUrl || biz.url;
    }

    updates.updatedAt = new Date().toISOString();
    Object.assign(biz, updates);

    // Asynchronously persist update to Supabase
    const supabaseUpdates: Record<string, any> = {};
    if (biz.name !== undefined) supabaseUpdates.name = biz.name;
    if (biz.description !== undefined) supabaseUpdates.description = biz.description;
    if (biz.categoryId !== undefined) supabaseUpdates.category_id = biz.categoryId;
    if (biz.locationId !== undefined) supabaseUpdates.location_id = biz.locationId;
    if (biz.stateId !== undefined) supabaseUpdates.state_id = biz.stateId;
    if (biz.districtId !== undefined) supabaseUpdates.district_id = biz.districtId;
    if (biz.cityId !== undefined) supabaseUpdates.city_id = biz.cityId;
    if (biz.localityId !== undefined) supabaseUpdates.locality_id = biz.localityId;
    if (biz.address !== undefined) supabaseUpdates.address = biz.address;
    if (biz.locality !== undefined) supabaseUpdates.locality = biz.locality;
    if (biz.city !== undefined) supabaseUpdates.city = biz.city;
    if (biz.state !== undefined) supabaseUpdates.state = biz.state;
    if (biz.country !== undefined) supabaseUpdates.country = biz.country;
    if (biz.pincode !== undefined) supabaseUpdates.pincode = biz.pincode;
    if (biz.phone !== undefined) supabaseUpdates.phone = biz.phone;
    if (biz.whatsapp !== undefined) supabaseUpdates.whatsapp = biz.whatsapp;
    if (biz.email !== undefined) supabaseUpdates.email = biz.email;
    if (biz.website !== undefined) supabaseUpdates.website = biz.website;
    if (biz.openingHours !== undefined) supabaseUpdates.opening_hours = biz.openingHours;
    if (biz.priceRange !== undefined) supabaseUpdates.price_range = biz.priceRange;
    if (biz.services !== undefined) supabaseUpdates.services = biz.services;
    if (biz.amenities !== undefined) supabaseUpdates.amenities = biz.amenities;
    if (biz.photos !== undefined) supabaseUpdates.photos = biz.photos;
    if (biz.cardPhotos !== undefined) supabaseUpdates.card_photos = biz.cardPhotos;
    if (biz.profilePhotos !== undefined) supabaseUpdates.profile_photos = biz.profilePhotos;
    if (biz.coverImage !== undefined) supabaseUpdates.cover_image = biz.coverImage;
    if (biz.logo !== undefined) supabaseUpdates.logo = biz.logo;

    supabaseAdmin.from('businesses').update(supabaseUpdates).eq('id', biz.id).then(({ error }: any) => {
      if (error) console.error('Supabase business update error:', error);
    });

    return biz;
  }

  updateBusinessStatus(id: string, status: Business['status'], rejectionReason?: string): Business | null {
    const biz = this.businesses.find((b) => b.id === id);
    if (!biz) return null;
    biz.status = status;
    if (rejectionReason) biz.rejectionReason = rejectionReason;
    if (status === 'approved') biz.isVerified = true;
    runAsyncPersist('businesses.status', () =>
      supabaseAdmin.from('businesses').update({ status: biz.status, is_verified: biz.isVerified }).eq('id', biz.id)
    );
    return biz;
  }

  updateWebsiteStatus(id: string, status: any, reason?: string) {
    return this.updateBusinessStatus(id, status, reason);
  }

  recordLead(businessId: string, leadType: 'call' | 'whatsapp' | 'directions' | 'website' | 'view'): void {
    const biz = this.businesses.find((b) => b.id === businessId || b.slug === businessId);
    if (!biz) return;

    if (leadType === 'call') biz.totalCalls += 1;
    else if (leadType === 'whatsapp') biz.totalWhatsapp += 1;
    else if (leadType === 'directions') biz.totalDirections += 1;
    else if (leadType === 'website') {
      biz.totalWebsiteClicks += 1;
      biz.totalClicks = (biz.totalClicks || 0) + 1;
    }
    else if (leadType === 'view') biz.totalViews += 1;

    runAsyncPersist('businesses.counters', () =>
      supabaseAdmin.from('businesses').update({
        total_views: biz.totalViews,
        total_calls: biz.totalCalls,
        total_whatsapp: biz.totalWhatsapp,
        total_directions: biz.totalDirections,
        total_website_clicks: biz.totalWebsiteClicks,
      }).eq('id', biz.id)
    );
  }

  recordWebsiteClick(id: string): void {
    this.recordLead(id, 'website');
  }

  recordWebsiteView(id: string): void {
    this.recordLead(id, 'view');
  }

  // --- Campaign Expiration & Lifecycle (Req 10, 12) ---
  checkAndExpireCampaigns(): Campaign[] {
    const now = Date.now();
    const expired: Campaign[] = [];
    this.campaigns.forEach((c) => {
      const isActive = c.status === 'active' || c.status === 'ACTIVE';
      if (isActive && c.endDate && new Date(c.endDate).getTime() < now) {
        c.status = 'expired';
        c.updatedAt = new Date(now).toISOString();
        expired.push(c);
        persistCampaign(c, this.getUser(c.publisherId));

        // Req 12: Business free listing is preserved indefinitely!
        // Notify owner
        this.createNotification({
          userId: c.publisherId,
          title: 'Sponsored Campaign Concluded',
          message: 'Your monthly sponsored campaign has expired. Your free business listing remains fully discoverable in organic rankings.',
          type: 'CAMPAIGN_EXPIRED',
          campaignId: c.id,
        });

        this.createAuditLog({
          actorId: 'system',
          actorName: 'System Cron',
          actorRole: 'SYSTEM' as UserRole,
          action: 'CAMPAIGN_EXPIRED',
          targetType: 'campaign',
          targetId: c.id,
          details: { businessId: c.businessId, expiredAt: c.updatedAt },
        });
      }
    });

    if (expired.length > 0) {
      // Recalculate auction clusters affected
      const clusters = new Set(expired.map((c) => `${c.categoryId}:::${c.locationId}`));
      clusters.forEach((cl) => {
        const [catId, locId] = cl.split(':::');
        this.recalculateVickreyRankings(catId, locId);
      });
    }

    return expired;
  }

  // --- Vickrey Second-Price Local Auction Engine (Req 7, 10, 14) ---
  recalculateVickreyRankings(categoryId: string, locationId: string, subcategoryId?: string): Campaign[] {
    const category = this.getCategoryById(categoryId) || this.categories[0];
    const minBidPaise = category?.minBidPaise || this.settings.defaultMinBidPaise;
    const incrementPaise = category?.bidIncrementPaise || this.settings.defaultBidIncrementPaise;

    const previousRanks = new Map<string, number>();
    this.campaigns.forEach((c) => previousRanks.set(c.id, c.currentRank));

    const result = recalculateAuctionRankings(this.campaigns, this.businesses, {
      categoryId,
      locationId,
      subcategoryId,
      minBidPaise,
      bidIncrementPaise: incrementPaise,
      maxSponsoredPositions: this.settings.maxSponsoredPositions,
      now: Date.now(),
    });

    // Send outbid alerts if enabled
    if (this.settings.instantOutbidAlerts) {
      result.outbidCampaigns.forEach((c) => {
        const prev = previousRanks.get(c.id);
        if (prev && prev <= this.settings.maxSponsoredPositions) {
          const loc = this.getLocationById(locationId);
          this.createNotification({
            userId: c.publisherId,
            title: `You've been outbid in ${loc?.city || 'Indore'}`,
            message: `Your campaign dropped from #${prev}. Current leading placement requires an increased bid.`,
            type: 'CAMPAIGN_OUTBID',
            campaignId: c.id,
          });
        }
      });
    }

    return result.activePlacements;
  }

  // --- Search & Rankings Engine (Req 3, 4, 5, 6, 8, 11) ---
  getRankings(
    categorySlug: string,
    locationSlug?: string,
    subcategorySlug?: string,
    options?: { page?: number; pageSize?: number; requesterUserId?: string; requesterIsAdmin?: boolean }
  ) {
    this.checkAndExpireCampaigns();

    const resolvedCat = this.getCategoryBySlug(categorySlug) || this.getCategoryById(categorySlug);
    const category = resolvedCat || this.categories[0];
    const subcategory = subcategorySlug
      ? category.subcategories.find((s) => s.slug === subcategorySlug)
      : undefined;

    // Resolve location
    const location = locationSlug
      ? this.locations.find(
          (l) =>
            l.slug === locationSlug ||
            l.slug.includes(locationSlug) ||
            locationSlug.includes(l.slug) ||
            l.id === locationSlug ||
            l.city.toLowerCase() === locationSlug.toLowerCase()
        )
      : this.locations[0];

    // Recalculate sponsored auction positions
    this.recalculateVickreyRankings(category.id, location?.id || '', subcategory?.id);

    // 1. Sponsored placements: up to 3 paid positions (Req 3, 4, 11)
    // Competitor max bids are stripped (Req 8)
    const sponsored = getSponsoredPlacements(
      this.campaigns,
      this.businesses,
      {
        categoryId: category.id,
        subcategoryId: subcategory?.id,
        locationId: location?.id,
        requesterUserId: options?.requesterUserId,
        requesterIsAdmin: options?.requesterIsAdmin,
      },
      this.settings
    );

    // 2. Organic listings: 20 per page, independently ranked (Req 5, 6)
    const organic = rankOrganicBusinesses(
      this.businesses,
      {
        categoryId: category.id,
        subcategoryId: subcategory?.id,
        locationId: location?.id,
        city: location?.city,
        page: options?.page || 1,
        pageSize: options?.pageSize || this.settings.organicPageSize,
      },
      this.reviews,
      this.settings.organicPageSize
    );

    // Top rated businesses (organic highlights)
    const topRatedBusinesses = organic.items.slice(0, 6);

    // Backward-compatibility items: ONLY contains actual active payment-confirmed campaigns!
    // (Unfilled slots are left unfilled; organic businesses are NEVER disguised as sponsored!) (Req 11)
    const items = sponsored.map((s) => {
      const camp = this.campaigns.find((c) => c.id === s.campaignId);
      const owner = this.users.find((u) => u.id === s.publisherId);
      return {
        campaign: camp || {
          id: s.campaignId,
          businessId: s.businessId,
          websiteId: s.businessId,
          publisherId: s.publisherId,
          categoryId: category.id,
          locationId: location?.id || 'loc_default',
          maxBidPaise: s.ownerMaxBidPaise || s.effectiveBidPaise,
          effectiveBidPaise: s.effectiveBidPaise,
          currentRank: s.sponsoredRank,
          durationDays: this.settings.campaignDurationDays,
          startDate: new Date().toISOString(),
          endDate: new Date(Date.now() + 30 * 86400000).toISOString(),
          status: 'ACTIVE' as const,
          autoBidEnabled: false,
          maxBudgetPaise: s.effectiveBidPaise * 2,
          spentPaise: 0,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        business: s.business,
        website: s.business,
        publisher: {
          id: owner?.id || s.publisherId,
          name: owner?.name || 'Verified Business Owner',
          companyName: owner?.companyName,
        },
      };
    });

    const highestBidPaise = sponsored.length > 0 ? sponsored[0].effectiveBidPaise : 0;
    const minNextBidPaise =
      (sponsored.length > 0 ? sponsored[0].effectiveBidPaise : (category.minBidPaise || this.settings.defaultMinBidPaise)) +
      (category.bidIncrementPaise || this.settings.defaultBidIncrementPaise);

    return {
      category,
      subcategory,
      location: location || this.locations[0],
      sponsored,
      organic,
      items,
      topRatedBusinesses,
      highestBidPaise,
      minNextBidPaise,
      totalCompetitors: sponsored.length,
      totalOrganic: organic.total,
      page: organic.page,
      pageSize: organic.pageSize,
      totalPages: organic.totalPages,
      hasMore: organic.hasMore,
      config: {
        maxSponsoredPositions: this.settings.maxSponsoredPositions,
        campaignDurationDays: this.settings.campaignDurationDays,
        minBidPaise: category.minBidPaise || this.settings.defaultMinBidPaise,
        bidIncrementPaise: category.bidIncrementPaise || this.settings.defaultBidIncrementPaise,
        organicPageSize: this.settings.organicPageSize,
      },
    };
  }

  // --- Unified Search and Ranking Query (Req 3, 4, 5, 6, 8, 11) ---
  searchAndRankBusinesses(context: SearchAndRankingContext): SearchAndRankingResponse {
    this.checkAndExpireCampaigns();

    const category = context.categoryId
      ? this.getCategoryById(context.categoryId)
      : context.categorySlug
      ? this.getCategoryBySlug(context.categorySlug)
      : undefined;

    const location = context.locationId
      ? this.getLocationById(context.locationId)
      : context.locationSlug
      ? this.getLocationBySlug(context.locationSlug)
      : context.city
      ? this.locations.find((l) => l.city.toLowerCase() === context.city?.toLowerCase() || l.slug === context.city?.toLowerCase())
      : undefined;

    if (category && location) {
      this.recalculateVickreyRankings(category.id, location.id, context.subcategoryId);
    } else if (category) {
      const affectedLocs = new Set(this.campaigns.filter((c) => c.categoryId === category.id).map((c) => c.locationId));
      affectedLocs.forEach((locId) => this.recalculateVickreyRankings(category.id, locId));
    } else if (location) {
      const affectedCats = new Set(this.campaigns.filter((c) => c.locationId === location.id).map((c) => c.categoryId));
      affectedCats.forEach((catId) => this.recalculateVickreyRankings(catId, location.id));
    }

    const sponsored = getSponsoredPlacements(
      this.campaigns,
      this.businesses,
      {
        ...context,
        categoryId: category?.id || context.categoryId,
        locationId: location?.id || context.locationId,
      },
      this.settings
    );

    const organic = rankOrganicBusinesses(
      this.businesses,
      {
        ...context,
        categoryId: category?.id || context.categoryId,
        locationId: location?.id || context.locationId,
        city: context.city || location?.city,
      },
      this.reviews,
      this.settings.organicPageSize
    );

    return {
      category,
      subcategory: context.subcategoryId && category
        ? category.subcategories.find((s) => s.id === context.subcategoryId)
        : undefined,
      location,
      sponsored,
      organic,
      totalSponsored: sponsored.length,
      totalOrganic: organic.total,
      config: {
        maxSponsoredPositions: this.settings.maxSponsoredPositions,
        campaignDurationDays: this.settings.campaignDurationDays,
        minBidPaise: category?.minBidPaise || this.settings.defaultMinBidPaise,
        bidIncrementPaise: category?.bidIncrementPaise || this.settings.defaultBidIncrementPaise,
        organicPageSize: this.settings.organicPageSize,
      },
    };
  }

  // --- Platform Configuration Management (Req 14) ---
  updateSettings(
    updates: Partial<PlatformConfig>,
    adminId: string = 'user_admin'
  ): { success: boolean; settings?: PlatformConfig; error?: string } {
    const validation = validatePlatformConfig(updates);
    if (!validation.valid) {
      return { success: false, error: validation.error };
    }

    Object.assign(this.settings, updates);
    persistSettings(this.settings);

    const admin = this.getUser(adminId);
    this.createAuditLog({
      actorId: adminId,
      actorName: admin?.name || 'Administrator',
      actorRole: (admin?.role as UserRole) || 'ADMIN',
      action: 'UPDATE_PLATFORM_SETTINGS',
      targetType: 'system',
      targetId: 'platform_settings',
      details: updates,
    });

    return { success: true, settings: this.settings };
  }

  // --- Campaign Creation ---
  createCampaign(data: {
    businessId?: string;
    websiteId?: string;
    publisherId: string;
    categoryId: string;
    subcategoryId?: string;
    locationId: string;
    maxBidPaise: number;
    durationDays: number;
    autoBidEnabled?: boolean;
    maxBudgetPaise?: number;
    paymentMethod?: 'UPI' | 'WALLET_INTERNAL';
  }): { success: boolean; campaign?: Campaign; payment?: PaymentRequest; error?: string } {
    const targetBizId = data.businessId || data.websiteId;
    const business = this.getBusinessById(targetBizId || '');
    if (!business) return { success: false, error: 'Business listing not found.' };

    const category = this.getCategoryById(data.categoryId);
    if (!category) return { success: false, error: 'Category not found.' };

    const minBid = category.minBidPaise || this.settings.defaultMinBidPaise;
    if (data.maxBidPaise < minBid) {
      return { success: false, error: `Minimum bid must be at least ₹${minBid / 100}.` };
    }

    // Calculate required initial price for the campaign based on active competitors in category/location
    const activeCompetitors = this.campaigns.filter((c) => {
      const matchCat = c.categoryId === data.categoryId;
      const matchSub = data.subcategoryId ? c.subcategoryId === data.subcategoryId : true;
      const matchLoc = data.locationId ? c.locationId === data.locationId : true;
      const isActiveStatus = c.status === 'active' || c.status === 'ACTIVE';
      const isNotExpired = !c.endDate || new Date(c.endDate).getTime() >= Date.now();
      return matchCat && matchSub && matchLoc && isActiveStatus && isNotExpired;
    }).sort((a, b) => b.maxBidPaise - a.maxBidPaise);

    let calculatedEffectivePricePaise = minBid; // Default initial campaign amount: 1000 paise (₹10)
    if (activeCompetitors.length > 0) {
      const competitorBelow = activeCompetitors.find((c) => c.maxBidPaise < data.maxBidPaise);
      if (competitorBelow) {
        calculatedEffectivePricePaise = Math.min(
          data.maxBidPaise,
          competitorBelow.maxBidPaise + (category.bidIncrementPaise || this.settings.defaultBidIncrementPaise)
        );
      } else if (data.maxBidPaise >= activeCompetitors[0].maxBidPaise) {
        calculatedEffectivePricePaise = Math.min(
          data.maxBidPaise,
          activeCompetitors[0].maxBidPaise + (category.bidIncrementPaise || this.settings.defaultBidIncrementPaise)
        );
      } else {
        calculatedEffectivePricePaise = minBid;
      }
    }

    const useWallet = data.paymentMethod === 'WALLET_INTERNAL';
    const wallet = this.getWallet(data.publisherId);
    const availableBalance = wallet.balancePaise - wallet.reservedPaise;

    if (useWallet) {
      if (availableBalance < calculatedEffectivePricePaise) {
        return {
          success: false,
          error: `Insufficient wallet balance. Please add at least ₹${((calculatedEffectivePricePaise - availableBalance) / 100).toFixed(0)} to activate this campaign.`,
        };
      }
      wallet.reservedPaise += calculatedEffectivePricePaise;
      wallet.updatedAt = new Date().toISOString();
      persistWallet(wallet, this.getUser(data.publisherId));
    }

    const startDate = new Date();
    const endDate = new Date(startDate.getTime() + (data.durationDays || 30) * 24 * 60 * 60 * 1000);

    const newCampaign: Campaign = {
      id: `camp_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      businessId: business.id,
      websiteId: business.id,
      publisherId: data.publisherId,
      ownerId: data.publisherId,
      categoryId: data.categoryId,
      subcategoryId: data.subcategoryId,
      locationId: data.locationId,
      maxBidPaise: data.maxBidPaise,
      effectiveBidPaise: calculatedEffectivePricePaise,
      currentRank: 99,
      durationDays: data.durationDays || 30,
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
      status: useWallet ? 'ACTIVE' : 'PAYMENT_PENDING',
      autoBidEnabled: data.autoBidEnabled ?? true,
      maxBudgetPaise: data.maxBudgetPaise ?? data.maxBidPaise * 2,
      spentPaise: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.campaigns.push(newCampaign);

    let createdPayment: PaymentRequest | undefined;

    if (useWallet) {
      this.createTransaction({
        userId: data.publisherId,
        amountPaise: calculatedEffectivePricePaise,
        type: 'campaign_hold',
        status: 'successful',
        description: `Reserve hold for sponsored ranking of ${business.name}`,
        paymentMethod: 'WALLET_INTERNAL',
      });
      this.recalculateVickreyRankings(data.categoryId, data.locationId, data.subcategoryId);
    } else {
      // Manual UPI Payment verification flow (MVP default!)
      const payRes = this.createPaymentRequest({
        businessId: business.id,
        campaignId: newCampaign.id,
        userId: data.publisherId,
        amountPaise: calculatedEffectivePricePaise,
        paymentMethod: 'UPI',
      });
      if (payRes.payment) {
        createdPayment = payRes.payment;
      }
    }

    this.positionHistory[newCampaign.id] = [
      {
        date: 'Day 1',
        rank: newCampaign.currentRank,
        effectiveBidRupees: newCampaign.effectiveBidPaise / 100,
      },
    ];

    persistCampaign(newCampaign, this.getUser(data.publisherId));

    return { success: true, campaign: newCampaign, payment: createdPayment };
  }

  // --- Live Bidding Engine ---
  placeBid(data: {
    campaignId: string;
    publisherId: string;
    newMaxBidPaise: number;
    ipAddress?: string;
    autoBidEnabled?: boolean;
    maxBudgetPaise?: number;
  }): { success: boolean; campaign?: Campaign; error?: string; outbidCount?: number } {
    const campaign = this.campaigns.find((c) => c.id === data.campaignId);
    if (!campaign) return { success: false, error: 'Campaign not found.' };

    const category = this.getCategoryById(campaign.categoryId);
    const increment = category?.bidIncrementPaise || this.settings.defaultBidIncrementPaise;

    if (data.newMaxBidPaise <= campaign.maxBidPaise) {
      return {
        success: false,
        error: `New bid must exceed current max bid of ₹${(campaign.maxBidPaise / 100).toFixed(0)}.`,
      };
    }

    const deltaPaise = data.newMaxBidPaise - campaign.maxBidPaise;
    const wallet = this.getWallet(data.publisherId);
    const available = wallet.balancePaise - wallet.reservedPaise;

    if (available < deltaPaise) {
      return {
        success: false,
        error: `Insufficient wallet balance to cover the ₹${(deltaPaise / 100).toFixed(0)} bid increase. Please recharge your wallet.`,
      };
    }

    wallet.reservedPaise += deltaPaise;
    wallet.updatedAt = new Date().toISOString();
    persistWallet(wallet, this.getUser(data.publisherId));

    const previousRanks = new Map<string, number>();
    this.campaigns.forEach((c) => previousRanks.set(c.id, c.currentRank));

    const publisher = this.getUser(data.publisherId);
    const business = this.getBusinessById(campaign.businessId || campaign.websiteId || '');

    campaign.maxBidPaise = data.newMaxBidPaise;
    if (typeof data.autoBidEnabled === 'boolean') {
      campaign.autoBidEnabled = data.autoBidEnabled;
    }
    if (data.maxBudgetPaise && data.maxBudgetPaise > 0) {
      campaign.maxBudgetPaise = data.maxBudgetPaise;
    }
    campaign.updatedAt = new Date().toISOString();

    const bidRecord: BidRecord = {
      id: `bid_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      campaignId: campaign.id,
      publisherId: data.publisherId,
      publisherName: publisher?.name || 'Business Owner',
      businessName: business?.name || 'Local Business',
      websiteTitle: business?.name || 'Local Business',
      maxBidPaise: data.newMaxBidPaise,
      effectivePricePaise: campaign.effectiveBidPaise,
      rankAwarded: campaign.currentRank,
      isAutoBid: false,
      timestamp: new Date().toISOString(),
      categorySlug: category?.slug || 'general',
      locationSlug: campaign.locationId,
    };
    this.bids.unshift(bidRecord);
    persistBid(bidRecord);

    this.recalculateVickreyRankings(campaign.categoryId, campaign.locationId, campaign.subcategoryId);
    persistCampaign(campaign, this.getUser(data.publisherId));

    const rivals = this.campaigns.filter(
      (c) =>
        c.categoryId === campaign.categoryId &&
        c.locationId === campaign.locationId &&
        c.id !== campaign.id &&
        c.autoBidEnabled &&
        (c.status === 'active' || c.status === 'ACTIVE')
    );

    for (const rival of rivals) {
      if (rival.currentRank > 1 && rival.maxBudgetPaise >= campaign.maxBidPaise + increment) {
        const rivalWallet = this.getWallet(rival.publisherId);
        const autoBidTarget = campaign.maxBidPaise + increment;
        const rivalDelta = autoBidTarget - rival.maxBidPaise;

        if (rivalWallet.balancePaise - rivalWallet.reservedPaise >= rivalDelta) {
          rivalWallet.reservedPaise += rivalDelta;
          rivalWallet.updatedAt = new Date().toISOString();
          persistWallet(rivalWallet, this.getUser(rival.publisherId));
          rival.maxBidPaise = autoBidTarget;
          rival.updatedAt = new Date().toISOString();

          const rivalBiz = this.getBusinessById(rival.businessId || rival.websiteId || '');
          const autoBidRecord: BidRecord = {
            id: `bid_auto_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
            campaignId: rival.id,
            publisherId: rival.publisherId,
            publisherName: this.getUser(rival.publisherId)?.name || 'Competitor',
            businessName: rivalBiz?.name || 'Competitor Business',
            websiteTitle: rivalBiz?.name || 'Competitor Business',
            maxBidPaise: autoBidTarget,
            effectivePricePaise: rival.effectiveBidPaise,
            rankAwarded: 1,
            isAutoBid: true,
            timestamp: new Date().toISOString(),
            categorySlug: category?.slug || 'general',
            locationSlug: rival.locationId,
          };
          this.bids.unshift(autoBidRecord);
          persistBid(autoBidRecord);

          this.recalculateVickreyRankings(campaign.categoryId, campaign.locationId, campaign.subcategoryId);
          persistCampaign(rival, this.getUser(rival.publisherId));
        }
      }
    }

    let outbidCount = 0;
    const maxPositions = this.settings.maxSponsoredPositions;
    this.campaigns.forEach((c) => {
      const prev = previousRanks.get(c.id);
      // Only campaigns knocked OUT of the top sponsored positions become OUTBID
      if (prev && prev <= maxPositions && c.currentRank > maxPositions && (c.status === 'active' || c.status === 'ACTIVE')) {
        outbidCount++;
        c.status = 'OUTBID';
        c.updatedAt = new Date().toISOString();
        const rivalPub = this.getUser(c.publisherId);
        if (rivalPub) {
          const leader = this.campaigns.find(
            (item) => item.categoryId === c.categoryId && item.locationId === c.locationId && item.currentRank === 1
          );
          // Req 8: Never leak leader's maxBidPaise; use effective bid + increment
          const nextBidPaise = Math.max(
            (leader?.effectiveBidPaise || 0) + increment,
            category?.minBidPaise || this.settings.defaultMinBidPaise
          );

          const loc = this.getLocationById(campaign.locationId);
          this.notifications.unshift({
            id: `notif_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
            userId: c.publisherId,
            title: `You've been outbid in ${loc?.city || 'Indore'} → ${category?.name || 'Restaurants'}`,
            message: `Your position dropped from #${prev} to #${c.currentRank}. Current #1 bid is ₹${((leader?.effectiveBidPaise || 0) / 100).toFixed(0)}. Increase your bid to challenge for #1!`,
            type: 'CAMPAIGN_OUTBID',
            read: false,
            actionUrl: `/publisher/campaigns`,
            quickBidAmountPaise: nextBidPaise,
            campaignId: c.id,
            timestamp: new Date().toISOString(),
          });
        }
      }
    });

    return { success: true, campaign, outbidCount };
  }

  // --- Wallet & Payments ---
  getWallet(userId: string): Wallet {
    if (!this.wallets[userId]) {
      this.wallets[userId] = {
        userId,
        balancePaise: 0,
        reservedPaise: 0,
        updatedAt: new Date().toISOString(),
      };
    }
    return this.wallets[userId];
  }

  depositFunds(data: {
    userId: string;
    amountPaise: number;
    paymentMethod: 'UPI' | 'NET_BANKING' | 'CARD';
    upiId?: string;
  }): { success: boolean; transaction: WalletTransaction } {
    const wallet = this.getWallet(data.userId);
    wallet.balancePaise += data.amountPaise;
    wallet.updatedAt = new Date().toISOString();
    persistWallet(wallet, this.getUser(data.userId));

    const tx: WalletTransaction = {
      id: `tx_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      userId: data.userId,
      amountPaise: data.amountPaise,
      type: 'deposit',
      status: 'successful',
      description: `Recharge via ${data.paymentMethod}${data.upiId ? ` (${data.upiId})` : ''}`,
      paymentMethod: data.paymentMethod,
      gatewayRef: `PG_GATEWAY_${Date.now()}`,
      upiId: data.upiId,
      timestamp: new Date().toISOString(),
    };

    this.transactions.unshift(tx);
    persistTransaction(tx, this.getUser(data.userId));

    this.createNotification({
      userId: data.userId,
      title: 'Business Wallet Credited',
      message: `₹${(data.amountPaise / 100).toFixed(0)} added to your business wallet via ${data.paymentMethod}.`,
      type: 'wallet_credit',
      actionUrl: '/publisher/wallet',
    });

    return { success: true, transaction: tx };
  }

  getTransactions(userId?: string): WalletTransaction[] {
    if (userId) {
      return this.transactions.filter((t) => t.userId === userId);
    }
    return this.transactions;
  }

  createTransaction(txData: Omit<WalletTransaction, 'id' | 'timestamp'>): WalletTransaction {
    const tx: WalletTransaction = {
      ...txData,
      id: `tx_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      timestamp: new Date().toISOString(),
    };
    this.transactions.unshift(tx);
    persistTransaction(tx, this.getUser(tx.userId));
    return tx;
  }

  // --- Notifications ---
  getNotifications(userId: string): NotificationItem[] {
    return this.notifications.filter((n) => n.userId === userId);
  }

  markNotificationRead(id: string): void {
    const notif = this.notifications.find((n) => n.id === id);
    if (notif) {
      notif.read = true;
      persistNotification(notif);
    }
  }

  createNotification(data: Omit<NotificationItem, 'id' | 'timestamp' | 'read'> & { read?: boolean }): NotificationItem {
    const notif: NotificationItem = {
      id: `notif_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      read: data.read ?? false,
      timestamp: new Date().toISOString(),
      ...data,
    };
    this.notifications.unshift(notif);
    persistNotification(notif);
    return notif;
  }

  // --- Business Verification & Claiming ---
  getVerifications(status?: string): BusinessVerification[] {
    if (status && status !== 'all') {
      return this.verifications.filter((v) => v.status === status);
    }
    return this.verifications;
  }

  getVerificationById(id: string): BusinessVerification | undefined {
    return this.verifications.find((v) => v.id === id);
  }

  submitVerification(data: {
    businessId: string;
    submittedBy: string;
    submitterName: string;
    documentType: BusinessVerification['documentType'];
    documentNumber: string;
    documentUrl?: string;
    notes?: string;
  }): { success: boolean; verification?: BusinessVerification; error?: string } {
    const biz = this.getBusinessById(data.businessId);
    if (!biz) return { success: false, error: 'Business listing not found.' };

    const newVerif: BusinessVerification = {
      id: `verif_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      businessId: biz.id,
      businessName: biz.name,
      submittedBy: data.submittedBy,
      submitterName: data.submitterName,
      documentType: data.documentType,
      documentNumber: data.documentNumber,
      documentUrl: data.documentUrl || 'https://docs.rankcity.in/verif/upload_doc.pdf',
      notes: data.notes,
      status: 'pending',
      submittedAt: new Date().toISOString(),
    };

    this.verifications.unshift(newVerif);
    biz.verificationStatus = 'pending';
    persistVerification(newVerif);
    runAsyncPersist('businesses.verif_pending', () =>
      supabaseAdmin.from('businesses').update({ verification_status: 'pending' }).eq('id', biz.id)
    );

    this.logAudit({
      actorId: data.submittedBy,
      actorName: data.submitterName,
      actorRole: 'BUSINESS_OWNER',
      action: 'BUSINESS_VERIFICATION_SUBMITTED',
      targetType: 'verification',
      targetId: newVerif.id,
      details: { businessId: biz.id, businessName: biz.name, documentType: data.documentType },
    });

    return { success: true, verification: newVerif };
  }

  reviewVerification(
    id: string,
    status: 'approved' | 'rejected',
    notes: string | undefined,
    reviewerId: string
  ): { success: boolean; verification?: BusinessVerification; error?: string } {
    const verif = this.getVerificationById(id);
    if (!verif) return { success: false, error: 'Verification submission not found.' };

    const reviewer = this.getUser(reviewerId);
    verif.status = status;
    verif.reviewedBy = reviewerId;
    verif.reviewedAt = new Date().toISOString();
    if (notes) verif.notes = notes;
    persistVerification(verif);

    const biz = this.getBusinessById(verif.businessId);
    if (biz) {
      if (status === 'approved') {
        biz.isVerified = true;
        biz.verificationStatus = 'verified';
        biz.status = 'approved';
      } else {
        biz.verificationStatus = 'rejected';
        biz.rejectionReason = notes || 'Verification documentation rejected';
      }
      runAsyncPersist('businesses.verif_review', () =>
        supabaseAdmin.from('businesses').update({
          is_verified: biz.isVerified,
          verification_status: biz.verificationStatus,
          status: biz.status,
        }).eq('id', biz.id)
      );
    }

    this.createNotification({
      userId: verif.submittedBy,
      title: status === 'approved' ? 'Business Verification Approved!' : 'Verification Update Required',
      message:
        status === 'approved'
          ? `Congratulations! ${verif.businessName} has been verified by the moderation team. The verified trust badge is now live.`
          : `Verification for ${verif.businessName} was declined: ${notes || 'Documentation did not match records.'}`,
      type: status === 'approved' ? 'verification_approved' : 'verification_rejected',
      actionUrl: '/publisher/websites',
    });

    this.logAudit({
      actorId: reviewerId,
      actorName: reviewer?.name || 'Administrator',
      actorRole: (reviewer?.role as UserRole) || 'ADMIN',
      action: status === 'approved' ? 'BUSINESS_VERIFICATION_APPROVED' : 'BUSINESS_VERIFICATION_REJECTED',
      targetType: 'verification',
      targetId: verif.id,
      details: { businessId: verif.businessId, businessName: verif.businessName, reviewerNotes: notes },
    });

    return { success: true, verification: verif };
  }

  claimBusiness(
    businessId: string,
    userId: string,
    data: { applicantName: string; phone: string; email: string; businessRole: string; registrationNumber?: string; notes?: string }
  ): { success: boolean; business?: Business; error?: string } {
    const biz = this.getBusinessById(businessId);
    if (!biz) return { success: false, error: 'Business listing not found.' };

    biz.ownerId = userId;
    biz.claimStatus = 'claimed';
    biz.claimedBy = userId;
    biz.verificationStatus = 'pending';

    this.submitVerification({
      businessId: biz.id,
      submittedBy: userId,
      submitterName: data.applicantName,
      documentType: 'trade_license',
      documentNumber: data.registrationNumber || 'PENDING_DOCUMENT_UPLOAD',
      notes: `Claim request by ${data.applicantName} (${data.businessRole}, ${data.phone}): ${data.notes || 'Ownership claim submitted.'}`,
    });

    this.logAudit({
      actorId: userId,
      actorName: data.applicantName,
      actorRole: 'BUSINESS_OWNER',
      action: 'BUSINESS_CLAIM_SUBMITTED',
      targetType: 'business',
      targetId: biz.id,
      details: { businessName: biz.name, applicantPhone: data.phone, role: data.businessRole },
    });

    return { success: true, business: biz };
  }

  // --- Reviews & Reputation ---
  getReviews(businessId?: string, status?: string): Review[] {
    return this.reviews.filter((r) => {
      const matchBiz = businessId ? r.businessId === businessId : true;
      const matchStatus = status && status !== 'all' ? r.status === status : true;
      return matchBiz && matchStatus;
    });
  }

  createReview(data: {
    businessId: string;
    userId: string;
    userName: string;
    rating: number;
    comment: string;
    photos?: string[];
  }): { success: boolean; review?: Review; error?: string } {
    const biz = this.getBusinessById(data.businessId);
    if (!biz) return { success: false, error: 'Business listing not found.' };

    const newReview: Review = {
      id: `rev_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      businessId: biz.id,
      businessName: biz.name,
      userId: data.userId,
      userName: data.userName,
      rating: Math.min(5, Math.max(1, data.rating)),
      comment: data.comment,
      photos: data.photos || [],
      status: 'approved',
      createdAt: new Date().toISOString(),
    };

    this.reviews.unshift(newReview);
    persistReview(newReview);

    const bizReviews = this.reviews.filter((r) => r.businessId === biz.id && r.status === 'approved');
    const sum = bizReviews.reduce((acc, r) => acc + r.rating, 0);
    biz.reviewCount = bizReviews.length;
    biz.rating = Number((sum / bizReviews.length).toFixed(1));
    runAsyncPersist('businesses.rating', () =>
      supabaseAdmin.from('businesses').update({ rating: biz.rating, review_count: biz.reviewCount }).eq('id', biz.id)
    );

    this.createNotification({
      userId: biz.ownerId,
      title: 'New Customer Review Received',
      message: `${data.userName} rated ${biz.name} ${data.rating} stars: "${data.comment.slice(0, 80)}..."`,
      type: 'new_review',
      actionUrl: `/publisher/reviews`,
    });

    return { success: true, review: newReview };
  }

  replyToReview(
    reviewId: string,
    replyText: string,
    authorName: string
  ): { success: boolean; review?: Review; error?: string } {
    const rev = this.reviews.find((r) => r.id === reviewId);
    if (!rev) return { success: false, error: 'Review not found.' };

    rev.reply = {
      text: replyText,
      authorName,
      repliedAt: new Date().toISOString(),
    };
    rev.updatedAt = new Date().toISOString();
    persistReview(rev);

    return { success: true, review: rev };
  }

  moderateReview(
    reviewId: string,
    status: 'approved' | 'flagged' | 'rejected',
    moderatorId: string
  ): { success: boolean; review?: Review; error?: string } {
    const rev = this.reviews.find((r) => r.id === reviewId);
    if (!rev) return { success: false, error: 'Review not found.' };

    rev.status = status;
    rev.updatedAt = new Date().toISOString();
    persistReview(rev);

    const biz = this.getBusinessById(rev.businessId);
    if (biz) {
      const approvedReviews = this.reviews.filter((r) => r.businessId === biz.id && r.status === 'approved');
      if (approvedReviews.length > 0) {
        const sum = approvedReviews.reduce((acc, r) => acc + r.rating, 0);
        biz.reviewCount = approvedReviews.length;
        biz.rating = Number((sum / approvedReviews.length).toFixed(1));
        runAsyncPersist('businesses.rating_moderate', () =>
          supabaseAdmin.from('businesses').update({ rating: biz.rating, review_count: biz.reviewCount }).eq('id', biz.id)
        );
      }
    }

    const mod = this.getUser(moderatorId);
    this.logAudit({
      actorId: moderatorId,
      actorName: mod?.name || 'Moderator',
      actorRole: (mod?.role as UserRole) || 'MODERATOR',
      action: `REVIEW_MODERATED_${status.toUpperCase()}`,
      targetType: 'review',
      targetId: rev.id,
      details: { businessId: rev.businessId, reviewComment: rev.comment.slice(0, 60), newStatus: status },
    });

    return { success: true, review: rev };
  }

  // --- Leads & Enquiries ---
  getLeads(businessId?: string, ownerId?: string): EnquiryLead[] {
    return this.enquiries.filter((l) => {
      if (businessId) return l.businessId === businessId;
      if (ownerId) {
        const userBizIds = this.getBusinesses(ownerId).map((b) => b.id);
        return userBizIds.includes(l.businessId);
      }
      return true;
    });
  }

  createLead(data: {
    businessId: string;
    campaignId?: string;
    customerName: string;
    customerPhone: string;
    customerEmail?: string;
    message: string;
    serviceRequested?: string;
    preferredTime?: string;
    type: EnquiryLead['type'];
  }): { success: boolean; lead?: EnquiryLead; error?: string } {
    const biz = this.getBusinessById(data.businessId);
    if (!biz) return { success: false, error: 'Business not found.' };

    const activeCamp = data.campaignId
      ? this.campaigns.find((c) => c.id === data.campaignId)
      : this.campaigns.find((c) => (c.businessId === biz.id || c.websiteId === biz.id) && c.status === 'active');

    const newLead: EnquiryLead = {
      id: `lead_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      businessId: biz.id,
      businessName: biz.name,
      campaignId: activeCamp?.id,
      customerName: data.customerName,
      customerPhone: data.customerPhone,
      customerEmail: data.customerEmail,
      message: data.message,
      serviceRequested: data.serviceRequested,
      preferredTime: data.preferredTime,
      type: data.type,
      status: 'new',
      createdAt: new Date().toISOString(),
    };

    this.enquiries.unshift(newLead);
    persistEnquiry(newLead);
    this.recordLead(biz.id, data.type === 'enquiry' ? 'view' : data.type);

    this.createNotification({
      userId: biz.ownerId,
      title: `New Customer Lead: ${data.customerName}`,
      message: `${data.customerName} sent an inquiry for ${biz.name}: "${data.message.slice(0, 60)}..."`,
      type: 'new_enquiry',
      actionUrl: '/publisher/leads',
    });

    return { success: true, lead: newLead };
  }

  updateLeadStatus(id: string, status: EnquiryLead['status'], notes?: string): boolean {
    const lead = this.enquiries.find((l) => l.id === id);
    if (!lead) return false;
    lead.status = status;
    if (notes) lead.notes = notes;
    persistEnquiry(lead);
    return true;
  }

  // --- Team Members & RBAC Delegation ---
  getTeamMembers(businessId?: string): BusinessTeamMember[] {
    if (businessId) {
      return this.teamMembers.filter((m) => m.businessId === businessId);
    }
    return this.teamMembers;
  }

  addTeamMember(data: {
    businessId: string;
    name: string;
    email: string;
    role: 'BUSINESS_OWNER' | 'BUSINESS_MANAGER';
    permissions: ('manage_profile' | 'manage_campaigns' | 'manage_leads' | 'view_analytics' | 'manage_billing')[];
  }): { success: boolean; member?: BusinessTeamMember; error?: string } {
    const biz = this.getBusinessById(data.businessId);
    if (!biz) return { success: false, error: 'Business not found.' };

    const existing = this.teamMembers.find(
      (m) => m.businessId === data.businessId && m.email.toLowerCase() === data.email.toLowerCase()
    );
    if (existing) return { success: false, error: 'User is already a team member for this business.' };

    const member: BusinessTeamMember = {
      id: `team_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      businessId: biz.id,
      businessName: biz.name,
      name: data.name,
      email: data.email,
      role: data.role,
      permissions: data.permissions,
      status: 'active',
      addedAt: new Date().toISOString(),
    };

    this.teamMembers.push(member);
    persistTeamMember(member);
    return { success: true, member };
  }

  removeTeamMember(id: string): boolean {
    const index = this.teamMembers.findIndex((m) => m.id === id);
    if (index === -1) return false;
    this.teamMembers.splice(index, 1);
    persistTeamMember(null, id);
    return true;
  }

  // --- Invoices & GST Billing ---
  getInvoices(userId?: string): Invoice[] {
    if (userId) {
      return this.invoices.filter((i) => i.userId === userId);
    }
    return this.invoices;
  }

  createInvoice(data: Omit<Invoice, 'id'>): Invoice {
    const inv: Invoice = {
      ...data,
      id: `inv_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    };
    this.invoices.unshift(inv);
    persistInvoice(inv);
    return inv;
  }

  // --- Audit Logs ---
  getAuditLogs(limit = 100): AuditLog[] {
    return this.auditLogs.slice(0, limit);
  }

  logAudit(data: Omit<AuditLog, 'id' | 'timestamp'>): AuditLog {
    const log: AuditLog = {
      ...data,
      id: `audit_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      timestamp: new Date().toISOString(),
    };
    this.auditLogs.unshift(log);
    persistAuditLog(log);
    return log;
  }

  createAuditLog(data: Omit<AuditLog, 'id' | 'timestamp'>): AuditLog {
    return this.logAudit(data);
  }

  // --- Favorites / Saved ---
  getFavorites(userId: string): { favorites: Favorite[]; businesses: Business[] } {
    const userFavs = this.favorites.filter((f) => f.userId === userId);
    const bizList = userFavs
      .map((f) => this.getBusinessById(f.businessId))
      .filter((b): b is Business => Boolean(b));
    return { favorites: userFavs, businesses: bizList };
  }

  toggleFavorite(userId: string, businessId: string): { isFavorite: boolean } {
    const index = this.favorites.findIndex((f) => f.userId === userId && f.businessId === businessId);
    if (index >= 0) {
      this.favorites.splice(index, 1);
      persistFavorite(null, { userId, businessId });
      return { isFavorite: false };
    } else {
      const fav: Favorite = {
        id: `fav_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        userId,
        businessId,
        createdAt: new Date().toISOString(),
      };
      this.favorites.unshift(fav);
      persistFavorite(fav);
      return { isFavorite: true };
    }
  }

  isFavorite(userId: string, businessId: string): boolean {
    return this.favorites.some((f) => f.userId === userId && f.businessId === businessId);
  }

  // --- Campaign Suspension & Resumption ---
  suspendCampaign(campaignId: string, reason: string, adminId: string): { success: boolean; campaign?: Campaign; error?: string } {
    const camp = this.campaigns.find((c) => c.id === campaignId);
    if (!camp) return { success: false, error: 'Campaign not found.' };

    camp.status = 'suspended';
    camp.suspensionReason = reason;
    camp.updatedAt = new Date().toISOString();

    this.recalculateVickreyRankings(camp.categoryId, camp.locationId, camp.subcategoryId);
    persistCampaign(camp, this.getUser(camp.publisherId));

    const admin = this.getUser(adminId);
    this.logAudit({
      actorId: adminId,
      actorName: admin?.name || 'Administrator',
      actorRole: (admin?.role as UserRole) || 'ADMIN',
      action: 'CAMPAIGN_SUSPENDED',
      targetType: 'campaign',
      targetId: camp.id,
      details: { businessId: camp.businessId, reason },
    });

    this.createNotification({
      userId: camp.publisherId,
      title: 'Sponsored Campaign Suspended',
      message: `Your campaign has been suspended by administration: ${reason}`,
      type: 'campaign_suspended',
      actionUrl: '/publisher/campaigns',
    });

    return { success: true, campaign: camp };
  }

  resumeCampaign(campaignId: string, adminId: string): { success: boolean; campaign?: Campaign; error?: string } {
    const camp = this.campaigns.find((c) => c.id === campaignId);
    if (!camp) return { success: false, error: 'Campaign not found.' };

    camp.status = 'active';
    camp.suspensionReason = undefined;
    camp.updatedAt = new Date().toISOString();

    this.recalculateVickreyRankings(camp.categoryId, camp.locationId, camp.subcategoryId);
    persistCampaign(camp, this.getUser(camp.publisherId));

    const admin = this.getUser(adminId);
    this.logAudit({
      actorId: adminId,
      actorName: admin?.name || 'Administrator',
      actorRole: (admin?.role as UserRole) || 'ADMIN',
      action: 'CAMPAIGN_RESUMED',
      targetType: 'campaign',
      targetId: camp.id,
      details: { businessId: camp.businessId },
    });

    return { success: true, campaign: camp };
  }

  // --- Admin Stats ---
  getAdminStats(): AdminPlatformStats {
    const activeCampaigns = this.campaigns.filter((c) => c.status === 'active');
    const totalGmvPaise = activeCampaigns.reduce((acc, c) => acc + c.effectiveBidPaise, 0);
    const commissionRevenuePaise = Math.round((totalGmvPaise * this.settings.platformCommissionPercent) / 100);

    const totalCalls = this.businesses.reduce((acc, b) => acc + (b.totalCalls || 0), 0);
    const totalWhatsapp = this.businesses.reduce((acc, b) => acc + (b.totalWhatsapp || 0), 0);
    const totalDirections = this.businesses.reduce((acc, b) => acc + (b.totalDirections || 0), 0);

    return {
      totalUsers: this.users.length,
      totalPublishers: this.users.filter((u) => u.role === 'BUSINESS_OWNER' || u.role === 'PUBLISHER' || u.role === 'BUSINESS_MANAGER').length,
      totalBusinesses: this.businesses.length,
      totalWebsites: this.businesses.length,
      activeCampaigns: activeCampaigns.length,
      totalBidsCount: this.bids.length,
      gmvPaise: totalGmvPaise,
      commissionRevenuePaise,
      pendingApprovalsCount: this.businesses.filter((w) => w.status === 'pending').length,
      pendingVerificationsCount: this.verifications.filter((v) => v.status === 'pending').length,
      fraudAlertsCount: this.fraudAlerts.filter((f) => f.status === 'flagged').length,
      todayRevenuePaise: Math.round(commissionRevenuePaise * 0.14),
      totalCalls,
      totalWhatsapp,
      totalDirections,
      totalEnquiries: this.enquiries.length,
      totalReviews: this.reviews.length,
    };
  }

  getFraudAlerts(): FraudAlert[] {
    return this.fraudAlerts;
  }

  resolveFraudAlert(id: string, action: 'resolved' | 'banned'): boolean {
    const alert = this.fraudAlerts.find((f) => f.id === id);
    if (!alert) return false;
    alert.status = action;
    persistFraudAlert(alert);
    return true;
  }

  // --- Manual UPI Payments & Verification Engine ---
  getPayments(options?: { businessId?: string; campaignId?: string; userId?: string }): PaymentRequest[] {
    return this.payments.filter((p) => {
      if (options?.businessId && p.businessId !== options.businessId) return false;
      if (options?.campaignId && p.campaignId !== options.campaignId) return false;
      if (options?.userId && p.userId !== options.userId) return false;
      return true;
    }).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  getPaymentById(id: string): PaymentRequest | undefined {
    return this.payments.find((p) => p.id === id || p.paymentReference === id);
  }

  createPaymentRequest(data: {
    businessId?: string;
    campaignId?: string;
    userId: string;
    amountPaise: number;
    paymentMethod?: string;
    paymentReference?: string;
  }): { success: boolean; payment?: PaymentRequest; error?: string } {
    const business = data.businessId ? this.getBusinessById(data.businessId) : undefined;
    const campaign = data.campaignId ? this.campaigns.find((c) => c.id === data.campaignId) : undefined;

    const platformFeePaise = 0;
    const gstPaise = 0;
    const totalAmountPaise = data.amountPaise;

    const payment: PaymentRequest = {
      id: `pay_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      businessId: data.businessId || 'wallet_topup',
      businessName: business?.name || 'Wallet Recharge',
      campaignId: data.campaignId || '',
      userId: data.userId,
      amountPaise: data.amountPaise,
      platformFeePaise,
      gstPaise,
      totalAmountPaise,
      paymentMethod: data.paymentMethod || 'UPI',
      paymentReference: data.paymentReference,
      upiId: process.env.NEXT_PUBLIC_UPI_ID || 'patreshubham141@okhdfcbank',
      status: 'PAYMENT_PENDING',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.payments.push(payment);
    persistPaymentRequest(payment);
    if (campaign) {
      campaign.status = 'PAYMENT_PENDING';
      campaign.paymentId = payment.id;
      persistCampaign(campaign, this.getUser(campaign.publisherId));
    }

    return { success: true, payment };
  }

  submitPaymentUtr(data: {
    paymentId: string;
    utr: string;
    screenshotUrl?: string;
  }): { success: boolean; payment?: PaymentRequest; error?: string } {
    const payment = this.getPaymentById(data.paymentId);
    if (!payment) return { success: false, error: 'Payment record not found' };

    if (!data.utr || data.utr.trim().length < 6) {
      return { success: false, error: 'Valid UTR (minimum 6 characters) is required' };
    }

    const cleanUtr = data.utr.trim();
    const existingDuplicate = this.payments.find(
      (p) => p.id !== data.paymentId && p.utr?.toLowerCase() === cleanUtr.toLowerCase() && p.status !== 'PAYMENT_REJECTED'
    );
    if (existingDuplicate) {
      return { success: false, error: 'This UTR has already been submitted for another payment transaction.' };
    }

    payment.utr = cleanUtr;
    if (data.screenshotUrl) payment.screenshotUrl = data.screenshotUrl;
    payment.status = 'PAYMENT_SUBMITTED';
    payment.submittedAt = new Date().toISOString();
    payment.updatedAt = new Date().toISOString();
    persistPaymentRequest(payment);

    const campaign = this.campaigns.find((c) => c.id === payment.campaignId);
    if (campaign) {
      campaign.status = 'PAYMENT_SUBMITTED';
      campaign.updatedAt = new Date().toISOString();
      persistCampaign(campaign, this.getUser(campaign.publisherId));
    }

    this.createNotification({
      userId: payment.userId,
      title: 'Payment Submitted for Verification',
      message: `Your payment of ₹${(payment.totalAmountPaise / 100).toFixed(2)} (UTR: ${cleanUtr}) has been submitted. Our team will verify and activate your sponsored campaign shortly.`,
      type: 'PAYMENT_SUBMITTED',
      campaignId: payment.campaignId,
    });

    this.createAuditLog({
      actorId: payment.userId,
      actorName: 'Business Owner',
      actorRole: 'BUSINESS_OWNER',
      action: 'SUBMIT_PAYMENT_UTR',
      targetType: 'payment',
      targetId: payment.id,
      details: { utr: cleanUtr, campaignId: payment.campaignId, amountPaise: payment.totalAmountPaise },
    });

    return { success: true, payment };
  }

  confirmPayment(data: {
    paymentId: string;
    verifiedBy: string;
  }): { success: boolean; payment?: PaymentRequest; campaign?: Campaign; error?: string } {
    const payment = this.getPaymentById(data.paymentId);
    if (!payment) return { success: false, error: 'Payment record not found' };

    if (payment.status === 'PAYMENT_CONFIRMED') {
      return { success: false, error: 'Payment is already confirmed.' };
    }

    if (
      payment.status !== 'PAYMENT_SUBMITTED' &&
      payment.status !== 'UNDER_REVIEW' &&
      payment.status !== 'PAYMENT_PENDING'
    ) {
      return { success: false, error: `Cannot confirm payment in ${payment.status} state.` };
    }

    const campaign = payment.campaignId ? this.campaigns.find((c) => c.id === payment.campaignId) : undefined;

    const verifier = this.getUser(data.verifiedBy);
    payment.status = 'PAYMENT_CONFIRMED';
    payment.verifiedAt = new Date().toISOString();
    payment.verifiedBy = data.verifiedBy;
    payment.updatedAt = new Date().toISOString();
    persistPaymentRequest(payment);

    if (campaign) {
      // Activate campaign and set active period
      const startDate = new Date();
      const endDate = new Date(startDate.getTime() + (campaign.durationDays || 30) * 24 * 60 * 60 * 1000);
      campaign.status = 'ACTIVE';
      campaign.startDate = startDate.toISOString();
      campaign.endDate = endDate.toISOString();
      campaign.updatedAt = new Date().toISOString();

      // Recalculate auction ranking
      this.recalculateVickreyRankings(campaign.categoryId, campaign.locationId, campaign.subcategoryId);
      persistCampaign(campaign, this.getUser(campaign.publisherId));

      this.createTransaction({
        userId: payment.userId,
        amountPaise: payment.amountPaise,
        type: 'campaign_charge',
        status: 'successful',
        description: `Direct Campaign Placement (${campaign.businessId || 'Sponsored'}) - UTR: ${payment.utr || 'VERIFIED'}`,
        paymentMethod: 'UPI',
        gatewayRef: payment.utr || payment.id,
      });
    } else {
      // Direct Wallet Top-Up approval
      const wallet = this.getWallet(payment.userId);
      wallet.balancePaise += payment.amountPaise;
      wallet.updatedAt = new Date().toISOString();
      persistWallet(wallet, this.getUser(payment.userId));

      this.createTransaction({
        userId: payment.userId,
        amountPaise: payment.amountPaise,
        type: 'deposit',
        status: 'successful',
        description: `Verified Wallet Topup (UTR: ${payment.utr || 'VERIFIED'})`,
        paymentMethod: 'UPI',
        gatewayRef: payment.utr || payment.id,
      });
    }

    // Record invoice
    this.createInvoice({
      invoiceNumber: `INV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      userId: payment.userId,
      businessId: payment.businessId,
      businessName: payment.businessName,
      campaignId: payment.campaignId,
      amountPaise: payment.amountPaise + payment.platformFeePaise,
      taxPaise: payment.gstPaise,
      totalPaise: payment.totalAmountPaise,
      status: 'paid',
      description: campaign
        ? `Sponsored Ranking Campaign (${campaign.durationDays || 30} Days) - UTR: ${payment.utr || 'VERIFIED'}`
        : `Business Wallet Deposit Top-Up - UTR: ${payment.utr || 'VERIFIED'}`,
      paymentMethod: 'UPI',
      gatewayRef: payment.utr,
      date: new Date().toISOString(),
    });

    // Notify business owner
    this.createNotification({
      userId: payment.userId,
      title: campaign ? 'Payment Confirmed — Sponsored Campaign Active!' : 'Wallet Deposit Confirmed!',
      message: campaign
        ? `Your payment of ₹${(payment.totalAmountPaise / 100).toFixed(2)} has been confirmed. Your sponsored ranking is now ACTIVE!`
        : `Your wallet deposit of ₹${(payment.amountPaise / 100).toFixed(2)} has been confirmed and credited to your wallet balance.`,
      type: 'PAYMENT_CONFIRMED',
      campaignId: campaign?.id,
    });

    this.createAuditLog({
      actorId: data.verifiedBy,
      actorName: verifier?.name || 'Admin',
      actorRole: verifier?.role || 'ADMIN',
      action: 'CONFIRM_PAYMENT',
      targetType: 'payment',
      targetId: payment.id,
      details: { utr: payment.utr, campaignId: campaign?.id, totalAmountPaise: payment.totalAmountPaise },
    });

    return { success: true, payment, campaign };
  }

  rejectPayment(data: {
    paymentId: string;
    rejectionReason: string;
    verifiedBy: string;
  }): { success: boolean; payment?: PaymentRequest; error?: string } {
    const payment = this.getPaymentById(data.paymentId);
    if (!payment) return { success: false, error: 'Payment record not found' };

    if (!data.rejectionReason || data.rejectionReason.trim().length === 0) {
      return { success: false, error: 'Rejection reason is required.' };
    }

    if (payment.status === 'PAYMENT_CONFIRMED') {
      return { success: false, error: 'Cannot reject an already confirmed payment.' };
    }

    const verifier = this.getUser(data.verifiedBy);
    payment.status = 'PAYMENT_REJECTED';
    payment.rejectionReason = data.rejectionReason.trim();
    payment.verifiedAt = new Date().toISOString();
    payment.verifiedBy = data.verifiedBy;
    payment.updatedAt = new Date().toISOString();
    persistPaymentRequest(payment);

    const campaign = this.campaigns.find((c) => c.id === payment.campaignId);
    if (campaign) {
      campaign.status = 'REJECTED';
      campaign.updatedAt = new Date().toISOString();
      persistCampaign(campaign, this.getUser(campaign.publisherId));
    }

    this.createNotification({
      userId: payment.userId,
      title: 'Payment Verification Rejected',
      message: `Your payment submission for ₹${(payment.totalAmountPaise / 100).toFixed(2)} was rejected. Reason: ${data.rejectionReason}`,
      type: 'PAYMENT_REJECTED',
      campaignId: payment.campaignId,
    });

    this.createAuditLog({
      actorId: data.verifiedBy,
      actorName: verifier?.name || 'Admin',
      actorRole: verifier?.role || 'ADMIN',
      action: 'REJECT_PAYMENT',
      targetType: 'payment',
      targetId: payment.id,
      details: { reason: data.rejectionReason, utr: payment.utr },
    });

    return { success: true, payment };
  }

  // --- Sample & Dummy Data Management ---
  getDataCounts() {
    return {
      businesses: this.businesses.length,
      campaigns: this.campaigns.length,
      activeCampaigns: this.campaigns.filter((c) => c.status === 'active' || c.status === 'ACTIVE').length,
      bids: this.bids.length,
      transactions: this.transactions.length,
      notifications: this.notifications.length,
      fraudAlerts: this.fraudAlerts.length,
      verifications: this.verifications.length,
      reviews: this.reviews.length,
      enquiries: this.enquiries.length,
      payments: this.payments.length,
      isClean: this.businesses.length === 0,
    };
  }

  clearSampleData(): { success: boolean; message: string; counts: ReturnType<DatabaseStore['getDataCounts']> } {
    this.businesses = [];
    this.campaigns = [];
    this.bids = [];
    this.notifications = [];
    this.transactions = [];
    this.positionHistory = {};
    this.fraudAlerts = [];
    this.verifications = [];
    this.reviews = [];
    this.enquiries = [];
    this.teamMembers = [];
    this.invoices = [];
    this.favorites = [];
    this.payments = [];
    this.wallets = {};

    for (const u of this.users) {
      this.wallets[u.id] = {
        userId: u.id,
        balancePaise: 0,
        reservedPaise: 0,
        updatedAt: new Date().toISOString(),
      };
    }

    return {
      success: true,
      message: 'All dummy sample data has been removed. Platform is clean and ready for real businesses.',
      counts: this.getDataCounts(),
    };
  }

  seedSampleData(): { success: boolean; message: string; counts: ReturnType<DatabaseStore['getDataCounts']> } {
    this.syncWithSupabase();
    return {
      success: true,
      message: 'Synchronized with Supabase database. All records reflect live database entries.',
      counts: this.getDataCounts(),
    };
  }
}

declare global {
  var __rankAuctionDb: DatabaseStore | undefined;
}

export const db: DatabaseStore = globalThis.__rankAuctionDb ?? new DatabaseStore();
globalThis.__rankAuctionDb = db;
