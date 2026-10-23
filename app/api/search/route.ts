import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const query = searchParams.get('q') || undefined;
    const city = searchParams.get('city') || undefined;
    const location = searchParams.get('location') || undefined;
    const category = searchParams.get('category') || undefined;
    const subcategory = searchParams.get('subcategory') || undefined;
    const rawPage = searchParams.get('page') ? parseInt(searchParams.get('page')!, 10) : 1;
    const page = Math.max(1, isNaN(rawPage) ? 1 : rawPage);
    const rawPageSize = searchParams.get('pageSize')
      ? parseInt(searchParams.get('pageSize')!, 10)
      : db.settings.organicPageSize || 20;
    // Cap pageSize between 1 and 50 to prevent bulk scraping dumps
    const pageSize = Math.min(Math.max(1, isNaN(rawPageSize) ? 20 : rawPageSize), 50);

    const result = db.searchAndRankBusinesses({
      query,
      city,
      locationSlug: location,
      categorySlug: category,
      subcategorySlug: subcategory,
      page,
      pageSize,
    });

    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
