import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAuthenticatedUser, unauthorizedResponse } from '@/lib/auth/server-auth';

export async function GET(request: NextRequest) {
  try {
    const session = await requireAuthenticatedUser(request);
    if (!session.authorized || !session.userId) {
      return unauthorizedResponse(session);
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status') || undefined;
    const allVerifs = db.getVerifications(status);
    const verifications = session.isAdmin
      ? allVerifs
      : allVerifs.filter((v) => v.submittedBy === session.userId);

    return NextResponse.json({ success: true, verifications });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireAuthenticatedUser(request);
    if (!session.authorized || !session.userId) {
      return unauthorizedResponse(session);
    }

    const body = await request.json();
    const { businessId, submitterName, documentType, documentNumber, documentUrl, notes } = body;

    if (!businessId || !documentType || !documentNumber) {
      return NextResponse.json(
        { success: false, error: 'businessId, documentType, and documentNumber are required' },
        { status: 400 }
      );
    }

    const res = db.submitVerification({
      businessId,
      submittedBy: session.userId,
      submitterName: submitterName || session.user?.name || 'Business Owner',
      documentType,
      documentNumber,
      documentUrl,
      notes,
    });

    if (!res.success) {
      return NextResponse.json({ success: false, error: res.error }, { status: 400 });
    }

    return NextResponse.json({ success: true, verification: res.verification }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
