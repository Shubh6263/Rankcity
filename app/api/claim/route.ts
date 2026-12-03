import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAuthenticatedUser, unauthorizedResponse } from '@/lib/auth/server-auth';

export async function POST(request: NextRequest) {
  try {
    const session = await requireAuthenticatedUser(request);
    if (!session.authorized || !session.userId) {
      return unauthorizedResponse(session);
    }

    const body = await request.json();
    const { businessId, applicantName, phone, email, businessRole, registrationNumber, notes } = body;

    if (!businessId || !applicantName || !phone) {
      return NextResponse.json(
        { success: false, error: 'businessId, applicantName, and phone are required for business claiming' },
        { status: 400 }
      );
    }

    const existing = db.getBusinessById(businessId);
    if (!existing) {
      return NextResponse.json({ success: false, error: 'Business listing not found.' }, { status: 404 });
    }
    if (existing.claimStatus === 'verified' && existing.ownerId && existing.ownerId !== session.userId && !session.isAdmin) {
      return NextResponse.json(
        { success: false, error: 'This business listing has already been claimed and verified by its owner.' },
        { status: 403 }
      );
    }

    const res = db.claimBusiness(businessId, session.userId, {
      applicantName,
      phone,
      email: email || session.user?.email || '',
      businessRole: businessRole || 'Owner',
      registrationNumber,
      notes,
    });

    if (!res.success) {
      return NextResponse.json({ success: false, error: res.error }, { status: 400 });
    }

    return NextResponse.json({ success: true, business: res.business }, { status: 200 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
