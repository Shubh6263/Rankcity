import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { persistCampaign, persistWallet } from '@/lib/db/supabaseSync';
import { requireAuthenticatedUser, unauthorizedResponse } from '@/lib/auth/server-auth';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  await db.ensureSynced();
  const { id } = await params;
  const campaign = db.campaigns.find((c) => c.id === id);

  if (!campaign) {
    return NextResponse.json({ error: 'Campaign not found' }, { status: 404 });
  }

  let authUserId: string | null = null;
  try {
    authUserId = (await auth()).userId || null;
  } catch {
    authUserId = null;
  }
  const authUser = authUserId ? db.getUser(authUserId) : undefined;
  const isOwner = Boolean(
    authUserId && (campaign.publisherId === authUserId || authUser?.role === 'ADMIN' || authUser?.role === 'SUPER_ADMIN')
  );

  const business = db.getBusinessById(campaign.businessId || campaign.websiteId || '');
  const category = db.getCategoryById(campaign.categoryId);
  const location = db.getLocationById(campaign.locationId);

  return NextResponse.json({
    campaign: {
      ...campaign,
      maxBidPaise: isOwner ? campaign.maxBidPaise : undefined,
      maxBudgetPaise: isOwner ? campaign.maxBudgetPaise : undefined,
      businessName: business?.name || 'Local Business',
      websiteTitle: business?.name || 'Local Business',
      categoryName: category?.name || '',
      locationName: location ? `${location.city}, ${location.state}` : '',
      positionHistory: db.positionHistory[campaign.id] || [],
    },
  });
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuthenticatedUser(req);
    if (!session.authorized || !session.userId) {
      return unauthorizedResponse(session);
    }

    const { id } = await params;
    const body = await req.json();
    const { status, extendDays, autoBidEnabled, maxBidPaise } = body;

    const campaign = db.campaigns.find((c) => c.id === id);
    if (!campaign) {
      return NextResponse.json({ error: 'Campaign not found' }, { status: 404 });
    }
    if (campaign.publisherId !== session.userId && !session.isAdmin) {
      return NextResponse.json({ error: 'Forbidden: You do not own this campaign.' }, { status: 403 });
    }

    if (status) {
      const normalizedStatus = String(status).toUpperCase();
      if (normalizedStatus === 'ACTIVE') {
        const isPaymentConfirmed =
          campaign.status === 'PAYMENT_CONFIRMED' ||
          campaign.status === 'ACTIVE' ||
          campaign.status === 'active' ||
          campaign.status === 'OUTBID' ||
          campaign.status === 'PAUSED' ||
          campaign.status === 'paused';
        if (!isPaymentConfirmed) {
          return NextResponse.json(
            { error: 'Campaign can become active only after its payment is confirmed (Req 9).' },
            { status: 400 }
          );
        }
        campaign.status = 'ACTIVE';
      } else if (normalizedStatus === 'PAUSED') {
        campaign.status = 'PAUSED';
      } else if (normalizedStatus === 'EXPIRED') {
        campaign.status = 'expired';
      } else if (normalizedStatus === 'COMPLETED' || normalizedStatus === 'ENDED') {
        campaign.status = 'completed';
      }
    }

    if (typeof autoBidEnabled === 'boolean') {
      campaign.autoBidEnabled = autoBidEnabled;
    }

    if (extendDays && typeof extendDays === 'number' && extendDays > 0 && session.isAdmin) {
      campaign.durationDays += extendDays;
      const currentEnd = new Date(campaign.endDate).getTime();
      campaign.endDate = new Date(currentEnd + extendDays * 24 * 60 * 60 * 1000).toISOString();
    }

    if (maxBidPaise && typeof maxBidPaise === 'number' && maxBidPaise > 0) {
      campaign.maxBidPaise = maxBidPaise;
    }

    campaign.updatedAt = new Date().toISOString();
    db.recalculateVickreyRankings(campaign.categoryId, campaign.locationId, campaign.subcategoryId);
    persistCampaign(campaign, db.getUser(campaign.publisherId));

    return NextResponse.json({ success: true, campaign });
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuthenticatedUser(req);
    if (!session.authorized || !session.userId) {
      return unauthorizedResponse(session);
    }

    const { id } = await params;
    const idx = db.campaigns.findIndex((c) => c.id === id);

    if (idx === -1) {
      return NextResponse.json({ error: 'Campaign not found' }, { status: 404 });
    }

    const campaign = db.campaigns[idx];
    if (campaign.publisherId !== session.userId && !session.isAdmin) {
      return NextResponse.json({ error: 'Forbidden: You do not own this campaign.' }, { status: 403 });
    }

    campaign.status = 'completed';
    campaign.updatedAt = new Date().toISOString();

    const wallet = db.getWallet(campaign.publisherId);
    if (wallet && wallet.reservedPaise >= campaign.maxBidPaise) {
      wallet.reservedPaise = Math.max(0, wallet.reservedPaise - campaign.maxBidPaise);
      wallet.updatedAt = new Date().toISOString();
      persistWallet(wallet, db.getUser(campaign.publisherId));
    }

    db.recalculateVickreyRankings(campaign.categoryId, campaign.locationId, campaign.subcategoryId);
    persistCampaign(campaign, db.getUser(campaign.publisherId));

    return NextResponse.json({ success: true, message: 'Campaign ended successfully' });
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
