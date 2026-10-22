import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const category = searchParams.get('category') || 'healthcare';
  const subcategory = searchParams.get('subcategory') || undefined;
  const location = searchParams.get('location') || undefined;
  const page = searchParams.get('page') ? parseInt(searchParams.get('page')!, 10) : 1;
  const pageSize = searchParams.get('pageSize') ? parseInt(searchParams.get('pageSize')!, 10) : 20;

  const data = db.getRankings(category, location, subcategory, { page, pageSize });

  // Req 8: Never expose competitor maximum bids in public API
  const sanitizedRecentBids = db.bids.slice(0, 10).map((b) => ({
    id: b.id,
    businessName: b.businessName,
    rankAwarded: b.rankAwarded,
    effectivePricePaise: b.effectivePricePaise,
    timestamp: b.timestamp,
    categorySlug: b.categorySlug,
    locationSlug: b.locationSlug,
  }));

  return NextResponse.json({
    ...data,
    recentBids: sanitizedRecentBids,
  });
}
