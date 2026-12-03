import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyAdminRequest } from '@/lib/auth/admin-check';
import { supabaseAdmin } from '@/lib/supabase/server';
import { runAsyncPersist } from '@/lib/db/supabaseSync';

export async function GET() {
  await db.ensureSynced();
  const categories = db.getCategories();
  const locations = db.getLocations();
  return NextResponse.json(
    { categories, locations },
    {
      headers: {
        'Cache-Control': 'public, max-age=60, stale-while-revalidate=300',
      },
    }
  );
}

export async function POST(req: NextRequest) {
  try {
    const authResult = await verifyAdminRequest(req);
    if (!authResult.authorized) {
      return NextResponse.json(
        { error: authResult.error },
        { status: authResult.status || 401 }
      );
    }

    const body = await req.json();
    const { name, description, minBidPaise, bidIncrementPaise, commissionPercent, subcategories } = body;

    if (!name) {
      return NextResponse.json({ error: 'Category name is required' }, { status: 400 });
    }

    const catId = `cat_${Date.now()}`;
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const newCat = {
      id: catId,
      name,
      slug,
      description: description || '',
      iconName: 'Tag',
      minBidPaise: minBidPaise || 1000,
      bidIncrementPaise: bidIncrementPaise || 100,
      commissionPercent: commissionPercent || 15,
      isActive: true,
      subcategories: Array.isArray(subcategories)
        ? subcategories.map((s: string, idx: number) => ({
            id: `sub_${Date.now()}_${idx}`,
            categoryId: catId,
            name: s,
            slug: s.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          }))
        : [],
    };

    db.categories.push(newCat);
    runAsyncPersist('categories.upsert', () =>
      supabaseAdmin.from('categories').upsert({
        id: newCat.id,
        name: newCat.name,
        slug: newCat.slug,
        description: newCat.description,
        icon_name: newCat.iconName,
        min_bid_paise: newCat.minBidPaise,
        bid_increment_paise: newCat.bidIncrementPaise,
        commission_percent: newCat.commissionPercent,
        is_active: newCat.isActive,
      }, { onConflict: 'id' })
    );
    return NextResponse.json({ success: true, category: newCat });
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
