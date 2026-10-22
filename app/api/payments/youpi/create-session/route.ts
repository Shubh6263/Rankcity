import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { createYoupiCheckoutSession } from '@/lib/youpi';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { userId, amountPaise, customerPhone, customerName } = body;

    if (!userId || !amountPaise || Number(amountPaise) <= 0) {
      return NextResponse.json(
        { error: 'Valid userId and amountPaise are required.' },
        { status: 400 }
      );
    }

    // 1. Create internal PaymentRequest record in db
    const payResult = db.createPaymentRequest({
      userId,
      amountPaise: Number(amountPaise),
      paymentMethod: 'YOUPI_UPI',
    });

    if (!payResult.success || !payResult.payment) {
      return NextResponse.json(
        { error: payResult.error || 'Failed to initialize payment record.' },
        { status: 400 }
      );
    }

    // 2. Create YouPI Gateway Checkout Session
    const youpiSession = await createYoupiCheckoutSession({
      amountPaise: Number(amountPaise),
      merchantOrderId: payResult.payment.id,
      customerPhone: customerPhone || undefined,
      customerName: customerName || undefined,
      notes: `RankCity Wallet Recharge for ${userId}`,
    });

    payResult.payment.paymentReference = youpiSession.paymentId || youpiSession.sessionId;
    payResult.payment.updatedAt = new Date().toISOString();

    return NextResponse.json(
      {
        success: true,
        paymentId: payResult.payment.id,
        sessionId: youpiSession.id || youpiSession.sessionId,
        checkoutUrl: youpiSession.checkoutUrl,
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
