import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyAdminRequest } from '@/lib/auth/admin-check';

export async function GET(req: NextRequest) {
  const authResult = await verifyAdminRequest(req);
  if (!authResult.authorized) {
    return NextResponse.json(
      { error: authResult.error },
      { status: authResult.status || 401 }
    );
  }

  const counts = db.getDataCounts();
  return NextResponse.json({
    success: true,
    counts,
    hasData: !counts.isClean,
  });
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

    const body = await req.json().catch(() => ({}));
    const { action } = body;

    if (action === 'clear' || action === 'remove_dummy') {
      if (process.env.NODE_ENV === 'production') {
        return NextResponse.json(
          { error: 'Bulk clear is disabled in production to protect live business and financial records.' },
          { status: 403 }
        );
      }
      const result = db.clearSampleData();
      return NextResponse.json(result);
    }

    if (action === 'seed' || action === 'make_dummy') {
      await db.syncWithSupabase();
      return NextResponse.json({
        success: true,
        message: 'Synchronized with Supabase database.',
        counts: db.getDataCounts(),
      });
    }

    return NextResponse.json(
      { error: 'Invalid action. Supported actions: "clear" (dev only) and "seed" (resync).' },
      { status: 400 }
    );
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
