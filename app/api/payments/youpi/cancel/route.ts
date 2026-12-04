import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { persistPaymentRequest } from '@/lib/db/supabaseSync';
import { cancelYoupiPaymentSession } from '@/lib/youpi';
import { requireAuthenticatedUser, unauthorizedResponse } from '@/lib/auth/server-auth';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const session = await requireAuthenticatedUser(req);
    if (!session.authorized || !session.userId) {
      return unauthorizedResponse(session);
    }

    const body = await req.json().catch(() => ({}));
    const { paymentId, reason = 'expired' } = body;

    if (!paymentId) {
      return NextResponse.json({ error: 'paymentId is required' }, { status: 400 });
    }

    const payment = db.getPaymentById(paymentId);
    if (!payment) {
      return NextResponse.json({ error: 'Payment not found' }, { status: 404 });
    }

    if (payment.userId !== session.userId && !session.isAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Do not cancel already confirmed or submitted payments
    if (payment.status !== 'PAYMENT_PENDING') {
      return NextResponse.json({ success: true, status: payment.status });
    }

    const gatewaySessionId = payment.paymentReference || payment.id;
    await cancelYoupiPaymentSession(gatewaySessionId);

    payment.status = reason === 'cancelled' ? 'PAYMENT_REJECTED' : 'EXPIRED';
    payment.rejectionReason =
      reason === 'cancelled' ? 'Cancelled by user' : 'UPI payment session expired';
    payment.updatedAt = new Date().toISOString();
    persistPaymentRequest(payment);

    return NextResponse.json({ success: true, status: payment.status });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'Failed to cancel YouPI session' },
      { status: 500 }
    );
  }
}
