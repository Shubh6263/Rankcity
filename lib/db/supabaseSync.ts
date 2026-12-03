import { supabaseAdmin } from '@/lib/supabase/server';
import type {
  AuditLog,
  BidRecord,
  BusinessVerification,
  Campaign,
  EnquiryLead,
  Favorite,
  FraudAlert,
  Invoice,
  NotificationItem,
  PaymentRequest,
  Review,
  BusinessTeamMember,
  User,
  Wallet,
  WalletTransaction,
} from '@/types';
import type { PlatformConfig } from '@/lib/ranking/types';

function isSupabaseConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY));
}

export function runAsyncPersist(taskName: string, fn: () => Promise<{ error: any } | void>): void {
  if (!isSupabaseConfigured()) return;
  Promise.resolve()
    .then(fn)
    .then((res) => {
      if (res && (res as any).error) {
        console.error(`[Supabase:${taskName}]`, (res as any).error.message || (res as any).error);
      }
    })
    .catch((err) => {
      console.error(`[Supabase:${taskName}]`, err?.message || err);
    });
}

export async function ensureProfileRow(userId: string, fallbackName = 'RankCity User', fallbackEmail = ''): Promise<void> {
  if (!isSupabaseConfigured() || !userId) return;
  await supabaseAdmin
    .from('profiles')
    .upsert(
      {
        id: userId,
        name: fallbackName,
        email: fallbackEmail,
      },
      { onConflict: 'id', ignoreDuplicates: true }
    );
}

export function persistWallet(wallet: Wallet, user?: User): void {
  runAsyncPersist('wallets.upsert', async () => {
    await ensureProfileRow(wallet.userId, user?.name, user?.email);
    return supabaseAdmin.from('wallets').upsert(
      {
        user_id: wallet.userId,
        balance_paise: wallet.balancePaise,
        reserved_paise: wallet.reservedPaise,
        updated_at: wallet.updatedAt,
      },
      { onConflict: 'user_id' }
    );
  });
}

export function persistTransaction(tx: WalletTransaction, user?: User): void {
  runAsyncPersist('wallet_transactions.upsert', async () => {
    await ensureProfileRow(tx.userId, user?.name, user?.email);
    return supabaseAdmin.from('wallet_transactions').upsert(
      {
        id: tx.id,
        user_id: tx.userId,
        amount_paise: tx.amountPaise,
        type: tx.type,
        status: tx.status,
        description: tx.description,
        payment_method: tx.paymentMethod || 'UPI',
        gateway_ref: tx.gatewayRef || null,
        upi_id: tx.upiId || null,
        timestamp: tx.timestamp,
      },
      { onConflict: 'id' }
    );
  });
}

export function persistPaymentRequest(p: PaymentRequest): void {
  runAsyncPersist('payment_requests.upsert', () =>
    supabaseAdmin.from('payment_requests').upsert(
      {
        id: p.id,
        business_id: p.businessId || 'wallet_topup',
        business_name: p.businessName || null,
        campaign_id: p.campaignId || '',
        user_id: p.userId,
        amount_paise: p.amountPaise,
        platform_fee_paise: p.platformFeePaise,
        gst_paise: p.gstPaise,
        total_amount_paise: p.totalAmountPaise,
        utr: p.utr || null,
        payment_method: p.paymentMethod || 'UPI',
        upi_id: p.upiId || null,
        payment_reference: p.paymentReference || null,
        screenshot_url: p.screenshotUrl || null,
        status: p.status,
        submitted_at: p.submittedAt || null,
        verified_at: p.verifiedAt || null,
        verified_by: p.verifiedBy || null,
        rejection_reason: p.rejectionReason || null,
        created_at: p.createdAt,
        updated_at: p.updatedAt || p.createdAt,
      },
      { onConflict: 'id' }
    )
  );
}

export function persistCampaign(c: Campaign, user?: User): void {
  runAsyncPersist('campaigns.upsert', async () => {
    await ensureProfileRow(c.publisherId, user?.name, user?.email);
    return supabaseAdmin.from('campaigns').upsert(
      {
        id: c.id,
        publisher_id: c.publisherId,
        business_id: c.businessId || c.websiteId,
        category_id: c.categoryId,
        location_id: c.locationId,
        subcategory_id: c.subcategoryId || null,
        target_rank: c.targetPosition || c.currentRank || 1,
        current_rank: c.currentRank,
        max_bid_paise: c.maxBidPaise,
        effective_bid_paise: c.effectiveBidPaise,
        spent_paise: c.spentPaise,
        duration_days: c.durationDays || 30,
        status: c.status,
        suspension_reason: c.suspensionReason || null,
        start_date: c.startDate,
        end_date: c.endDate,
        auto_bid_enabled: c.autoBidEnabled,
        max_budget_paise: c.maxBudgetPaise,
        payment_id: c.paymentId || null,
        created_at: c.createdAt,
        updated_at: c.updatedAt,
      },
      { onConflict: 'id' }
    );
  });
}

export function persistBid(b: BidRecord): void {
  runAsyncPersist('bids.upsert', () =>
    supabaseAdmin.from('bids').upsert(
      {
        id: b.id,
        campaign_id: b.campaignId,
        publisher_id: b.publisherId,
        publisher_name: b.publisherName,
        business_name: b.businessName,
        max_bid_paise: b.maxBidPaise,
        effective_price_paise: b.effectivePricePaise,
        rank_awarded: b.rankAwarded,
        is_auto_bid: b.isAutoBid,
        category_slug: b.categorySlug,
        location_slug: b.locationSlug,
        timestamp: b.timestamp,
      },
      { onConflict: 'id' }
    )
  );
}

export function persistInvoice(inv: Invoice): void {
  runAsyncPersist('invoices.upsert', () =>
    supabaseAdmin.from('invoices').upsert(
      {
        id: inv.id,
        invoice_number: inv.invoiceNumber,
        user_id: inv.userId,
        business_id: inv.businessId || null,
        business_name: inv.businessName || null,
        campaign_id: inv.campaignId || null,
        amount_paise: inv.amountPaise,
        tax_paise: inv.taxPaise,
        total_paise: inv.totalPaise,
        status: inv.status,
        description: inv.description,
        payment_method: inv.paymentMethod || null,
        gateway_ref: inv.gatewayRef || null,
        date: inv.date,
      },
      { onConflict: 'id' }
    )
  );
}

export function persistReview(rev: Review): void {
  runAsyncPersist('reviews.upsert', async () => {
    await ensureProfileRow(rev.userId, rev.userName);
    return supabaseAdmin.from('reviews').upsert(
      {
        id: rev.id,
        business_id: rev.businessId,
        business_name: rev.businessName,
        user_id: rev.userId,
        user_name: rev.userName,
        user_avatar: rev.userAvatar || null,
        rating: rev.rating,
        comment: rev.comment,
        photos: rev.photos || [],
        reply: rev.reply || null,
        status: rev.status,
        created_at: rev.createdAt,
        updated_at: rev.updatedAt || null,
      },
      { onConflict: 'id' }
    );
  });
}

export function persistEnquiry(lead: EnquiryLead): void {
  runAsyncPersist('enquiries.upsert', () =>
    supabaseAdmin.from('enquiries').upsert(
      {
        id: lead.id,
        business_id: lead.businessId,
        business_name: lead.businessName,
        campaign_id: lead.campaignId || null,
        name: lead.customerName,
        phone: lead.customerPhone,
        email: lead.customerEmail || null,
        message: lead.message,
        service_requested: lead.serviceRequested || null,
        preferred_time: lead.preferredTime || null,
        type: lead.type,
        status: lead.status,
        notes: lead.notes || null,
        created_at: lead.createdAt,
      },
      { onConflict: 'id' }
    )
  );
}

export function persistVerification(v: BusinessVerification): void {
  runAsyncPersist('business_verifications.upsert', () =>
    supabaseAdmin.from('business_verifications').upsert(
      {
        id: v.id,
        business_id: v.businessId,
        business_name: v.businessName,
        submitted_by: v.submittedBy,
        submitter_name: v.submitterName,
        document_type: v.documentType,
        document_number: v.documentNumber,
        document_url: v.documentUrl || null,
        notes: v.notes || null,
        status: v.status,
        rejection_reason: v.rejectionReason || null,
        reviewed_by: v.reviewedBy || null,
        reviewed_at: v.reviewedAt || null,
        submitted_at: v.submittedAt,
      },
      { onConflict: 'id' }
    )
  );
}

export function persistNotification(n: NotificationItem): void {
  runAsyncPersist('notifications.upsert', () =>
    supabaseAdmin.from('notifications').upsert(
      {
        id: n.id,
        user_id: n.userId,
        title: n.title,
        message: n.message,
        type: n.type,
        read: n.read,
        action_url: n.actionUrl || null,
        quick_bid_amount_paise: n.quickBidAmountPaise || null,
        campaign_id: n.campaignId || null,
        timestamp: n.timestamp,
      },
      { onConflict: 'id' }
    )
  );
}

export function persistFavorite(fav: Favorite | null, deleteMatch?: { userId: string; businessId: string }): void {
  runAsyncPersist('favorites.sync', () => {
    if (fav) {
      return supabaseAdmin.from('favorites').upsert(
        {
          id: fav.id,
          user_id: fav.userId,
          business_id: fav.businessId,
          created_at: fav.createdAt,
        },
        { onConflict: 'id' }
      );
    }
    if (deleteMatch) {
      return supabaseAdmin
        .from('favorites')
        .delete()
        .eq('user_id', deleteMatch.userId)
        .eq('business_id', deleteMatch.businessId);
    }
  });
}

export function persistTeamMember(member: BusinessTeamMember | null, deleteId?: string): void {
  runAsyncPersist('team_members.sync', () => {
    if (member) {
      return supabaseAdmin.from('team_members').upsert(
        {
          id: member.id,
          business_id: member.businessId,
          business_name: member.businessName || null,
          user_id: member.userId || null,
          name: member.name,
          email: member.email,
          role: member.role,
          permissions: member.permissions,
          status: member.status,
          added_at: member.addedAt,
        },
        { onConflict: 'id' }
      );
    }
    if (deleteId) {
      return supabaseAdmin.from('team_members').delete().eq('id', deleteId);
    }
  });
}

export function persistFraudAlert(alert: FraudAlert): void {
  runAsyncPersist('fraud_alerts.upsert', () =>
    supabaseAdmin.from('fraud_alerts').upsert(
      {
        id: alert.id,
        publisher_id: alert.publisherId,
        business_id: alert.businessId || alert.websiteId || null,
        risk_score: alert.riskScore,
        reason: alert.reason,
        ip_address: alert.ipAddress,
        detected_at: alert.detectedAt,
        status: alert.status,
      },
      { onConflict: 'id' }
    )
  );
}

export function persistAuditLog(log: AuditLog): void {
  runAsyncPersist('audit_logs.insert', () =>
    supabaseAdmin.from('audit_logs').upsert(
      {
        id: log.id,
        actor_id: log.actorId,
        actor_name: log.actorName,
        actor_role: log.actorRole,
        action: log.action,
        target_type: log.targetType,
        target_id: log.targetId,
        details: log.details || {},
        ip_address: log.ipAddress || null,
        created_at: log.timestamp,
      },
      { onConflict: 'id' }
    )
  );
}

export function persistSettings(settings: PlatformConfig): void {
  runAsyncPersist('platform_settings.upsert', () =>
    supabaseAdmin.from('platform_settings').upsert(
      {
        id: 'global_default',
        max_sponsored_positions: settings.maxSponsoredPositions,
        campaign_duration_days: settings.campaignDurationDays,
        default_min_bid_paise: settings.defaultMinBidPaise,
        default_bid_increment_paise: settings.defaultBidIncrementPaise,
        platform_commission_percent: settings.platformCommissionPercent,
        gst_percent: settings.gstPercent,
        organic_page_size: settings.organicPageSize,
        instant_outbid_alerts: settings.instantOutbidAlerts,
        maintenance_mode: settings.maintenanceMode,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    )
  );
}
