import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAuthenticatedUser, unauthorizedResponse } from '@/lib/auth/server-auth';
import { verifyAdminRequest } from '@/lib/auth/admin-check';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const businessId = searchParams.get('businessId') || undefined;
    const campaignId = searchParams.get('campaignId') || undefined;
    const requestedUserId = searchParams.get('userId') || undefined;

    // Allow either admin API key or authenticated session
    const adminKeyAuth = await verifyAdminRequest(req);
    let effectiveUserId = requestedUserId;

    if (!adminKeyAuth.authorized) {
      const session = await requireAuthenticatedUser(req, requestedUserId);
      if (!session.authorized || !session.userId) {
        return unauthorizedResponse(session);
      }
      effectiveUserId = session.isAdmin ? requestedUserId : session.userId;
    }

    const payments = db.getPayments({ businessId, campaignId, userId: effectiveUserId });
    return NextResponse.json(
      { success: true, payments },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
        },
      }
    );
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message },
      {
        status: 500,
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
        },
      }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { businessId, campaignId, userId, amountPaise, paymentMethod } = body;

    const session = await requireAuthenticatedUser(req, userId);
    if (!session.authorized || !session.userId) {
      return unauthorizedResponse(session);
    }

    const numericAmount = Number(amountPaise);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return NextResponse.json(
        { error: 'Positive amountPaise is required.' },
        { status: 400 }
      );
    }

    const effectiveUserId = session.isAdmin && userId ? userId : session.userId;

    const result = db.createPaymentRequest({
      businessId,
      campaignId,
      userId: effectiveUserId,
      amountPaise: numericAmount,
      paymentMethod: paymentMethod || 'UPI',
    });

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({ success: true, payment: result.payment });
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
