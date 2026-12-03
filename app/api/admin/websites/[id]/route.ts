import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyAdminRequest } from '@/lib/auth/admin-check';

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authResult = await verifyAdminRequest(req);
    if (!authResult.authorized) {
      return NextResponse.json(
        { error: authResult.error },
        { status: authResult.status || 401 }
      );
    }

    const { id } = await params;
    const body = await req.json();
    const { status, rejectionReason, isFeatured } = body;

    const web = db.getWebsiteById(id);
    if (!web) {
      return NextResponse.json({ error: 'Website not found' }, { status: 404 });
    }

    if (status) {
      db.updateWebsiteStatus(id, status, rejectionReason);
    }

    if (typeof isFeatured === 'boolean') {
      db.updateBusiness(id, { isFeatured });
    }

    return NextResponse.json({ success: true, website: db.getWebsiteById(id) });
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
