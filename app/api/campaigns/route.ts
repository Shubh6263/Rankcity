import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const publisherId = searchParams.get('publisherId') || searchParams.get('ownerId');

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

    const isOwner = Boolean(publisherId && camp.publisherId === publisherId);

    return {
      ...camp,
      // Req 8: Competitor maxBidPaise & maxBudgetPaise must NEVER be exposed publicly or to rivals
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
    const result = db.createCampaign(body);

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({ success: true, campaign: result.campaign, payment: result.payment });
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
