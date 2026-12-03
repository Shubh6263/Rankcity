import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyYoupiWebhookSignature } from '@/lib/youpi';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function POST(req: NextRequest) {
  try {
    await db.ensureSynced();
    const rawBody = await req.text();
    const signature =
      req.headers.get('x-gateway-signature') ||
      req.headers.get('x-youpi-signature') ||
      req.headers.get('x-signature');

    // In production, enforce signature verification
    const isDev = process.env.NODE_ENV !== 'production';
    if (!isDev) {
      const isValid = verifyYoupiWebhookSignature(rawBody, signature);
      if (!isValid) {
        console.warn('[YouPI Webhook] Invalid signature received');
        return NextResponse.json({ error: 'Invalid HMAC signature' }, { status: 401 });
      }
    }

    const payload = JSON.parse(rawBody);
    console.log('[YouPI Webhook Event Received]:', payload);

    const { event, orderId, paymentId, amountPaise, metadata } = payload;
    const utr = metadata?.utr || payload.utr || payload.rrn || 'AUTO_VERIFIED_UPI';

    if (event === 'SUCCESS' || event === 'payment.success') {
      const targetPaymentId = orderId || paymentId;
      if (!targetPaymentId) {
        return NextResponse.json({ error: 'Missing orderId / paymentId' }, { status: 400 });
      }

      let existingPayment = db.getPaymentById(targetPaymentId);
      if (!existingPayment && orderId) {
        existingPayment = db.getPaymentById(orderId);
      }
      if (!existingPayment && paymentId) {
        existingPayment = db.getPaymentById(paymentId);
      }

      if (!existingPayment) {
        console.warn(`[YouPI Webhook] Payment ${targetPaymentId} not found in DB`);
        return NextResponse.json({ error: 'Payment not found' }, { status: 404 });
      }

      // If not yet confirmed, confirm it and credit the wallet
      if (existingPayment.status !== 'PAYMENT_CONFIRMED') {
        existingPayment.utr = utr;

        const result = db.confirmPayment({
          paymentId: existingPayment.id,
          verifiedBy: 'YOUPI_AUTOMATED_OBSERVER',
        });

        if (!result.success) {
          console.error(`[YouPI Webhook] Confirm payment failed:`, result.error);
          return NextResponse.json({ error: result.error }, { status: 500 });
        }

        console.log(`[YouPI Webhook] Payment ${existingPayment.id} successfully confirmed & wallet credited!`);
      }
    }

    return NextResponse.json({ received: true });
  } catch (error: any) {
    console.error('[YouPI Webhook Error]:', error);
    return NextResponse.json({ error: error.message || 'Webhook processing failed' }, { status: 500 });
  }
}
