import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { persistPaymentRequest } from '@/lib/db/supabaseSync';
import { createYoupiCheckoutSession } from '@/lib/youpi';
import { requireAuthenticatedUser, unauthorizedResponse } from '@/lib/auth/server-auth';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { userId, amountPaise, customerPhone, customerName } = body;

    const session = await requireAuthenticatedUser(req, userId);
    if (!session.authorized || !session.userId) {
      return unauthorizedResponse(session);
    }

    const numericAmount = Number(amountPaise);
    if (!Number.isFinite(numericAmount) || numericAmount < 5000) {
      return NextResponse.json(
        { error: 'Minimum wallet recharge amount is ₹50 (5000 paise).' },
        { status: 400 }
      );
    }

    const effectiveUserId = session.isAdmin && userId ? userId : session.userId;

    // 1. Create internal PaymentRequest record in db
    const payResult = db.createPaymentRequest({
      userId: effectiveUserId,
      amountPaise: numericAmount,
      paymentMethod: 'YOUPI_UPI',
    });

    if (!payResult.success || !payResult.payment) {
      return NextResponse.json(
        { error: payResult.error || 'Failed to initialize payment record.' },
        { status: 400 }
      );
    }

    // 2. Create YouPI Gateway Checkout Session
    const appBaseUrl = (process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin).replace(/\/$/, '');
    const youpiSession = await createYoupiCheckoutSession({
      amountPaise: numericAmount,
      merchantOrderId: payResult.payment.id,
      customerPhone: customerPhone || session.user?.phone || undefined,
      customerName: customerName || session.user?.name || undefined,
      notes: `RankCity Wallet Recharge for ${effectiveUserId}`,
      returnUrl: `${appBaseUrl}/publisher/wallet`,
    });

    payResult.payment.paymentReference = youpiSession.paymentId || youpiSession.sessionId;
    payResult.payment.updatedAt = new Date().toISOString();
    persistPaymentRequest(payResult.payment);

    const expiresAt =
      youpiSession.expiresAt ||
      new Date(Date.now() + 5 * 60 * 1000).toISOString();

    return NextResponse.json(
      {
        success: true,
        paymentId: payResult.payment.id,
        sessionId: youpiSession.paymentId || youpiSession.id || youpiSession.sessionId,
        checkoutUrl: youpiSession.checkoutUrl,
        expiresAt,
        session: youpiSession,
      },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
        },
      }
    );
  } catch (error: any) {
    console.error('[YouPI Create Session Error]:', error);
    return NextResponse.json(
      { error: error.message || 'Error creating YouPI checkout session' },
      { status: 500 }
    );
  }
}
