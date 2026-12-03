import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { requireAuthenticatedUser, unauthorizedResponse } from '@/lib/auth/server-auth';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(req: NextRequest) {
  await db.ensureSynced();
  const { searchParams } = new URL(req.url);
  const publisherId = searchParams.get('publisherId') || searchParams.get('ownerId');

  let authUserId: string | null = null;
  try {
    const clerkAuth = await auth();
    authUserId = clerkAuth.userId || null;
  } catch {
    authUserId = null;
  }
  const authUser = authUserId ? db.getUser(authUserId) : undefined;
  const requesterIsAdmin = authUser?.role === 'ADMIN' || authUser?.role === 'SUPER_ADMIN';

  const campaigns = publisherId
    ? db.campaigns.filter((c) => c.publisherId === publisherId)
    : db.campaigns;

  const enriched = campaigns.map((camp) => {
    const business = db.getBusinessById(camp.businessId || camp.websiteId || '');
    const category = db.getCategoryById(camp.categoryId);
    const location = db.getLocationById(camp.locationId);
    const positionHistory = db.positionHistory[camp.id] || [];

    const leader = db.campaigns.find(
      (c) =>
        c.categoryId === camp.categoryId &&
        c.locationId === camp.locationId &&
        (c.status === 'active' || c.status === 'ACTIVE') &&
        c.currentRank === 1
    );
    // Req 8: Never expose competitor maximum bids; use effective bid for floor reference
    const highestPaise = leader ? leader.effectiveBidPaise : camp.effectiveBidPaise;
    const increment = category?.bidIncrementPaise || db.settings.defaultBidIncrementPaise;
    const minNextPaise = Math.max(highestPaise + increment, category?.minBidPaise || db.settings.defaultMinBidPaise);

    // Strictly verify session before revealing private maxBidPaise / maxBudgetPaise
    const isOwner = Boolean(authUserId && (camp.publisherId === authUserId || requesterIsAdmin));

    return {
      ...camp,
      maxBidPaise: isOwner ? camp.maxBidPaise : undefined,
      maxBudgetPaise: isOwner ? camp.maxBudgetPaise : undefined,
      businessName: business?.name || 'Local Business',
      websiteTitle: business?.name || 'Local Business',
      websiteUrl: business?.website || '',
      businessAddress: business?.address || '',
      categoryName: category?.name || '',
      locationName: location ? `${location.city}, ${location.state}` : '',
      currentHighestBidPaise: highestPaise,
      minNextBidPaise: minNextPaise,
      bidIncrementPaise: increment,
      positionHistory,
    };
  });

  return NextResponse.json(
    { campaigns: enriched },
    {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
      },
    }
  );
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const session = await requireAuthenticatedUser(req, body.publisherId);
    if (!session.authorized || !session.userId) {
      return unauthorizedResponse(session);
    }

    const effectivePublisherId = session.isAdmin && body.publisherId ? body.publisherId : session.userId;
    const result = db.createCampaign({
      ...body,
      publisherId: effectivePublisherId,
    });

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({ success: true, campaign: result.campaign, payment: result.payment });
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
