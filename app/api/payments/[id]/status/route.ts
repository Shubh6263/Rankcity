import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { persistPaymentRequest } from '@/lib/db/supabaseSync';
import { getYoupiPaymentStatus } from '@/lib/youpi';
import { requireAuthenticatedUser, unauthorizedResponse } from '@/lib/auth/server-auth';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuthenticatedUser(req);
    if (!session.authorized || !session.userId) {
      return unauthorizedResponse(session);
    }

    const { id } = await params;
    let payment = db.getPaymentById(id);

    if (!payment) {
      payment = db.payments.find((p) => p.paymentReference === id);
    }

    if (!payment) {
      return NextResponse.json(
        { error: 'Payment not found' },
        {
          status: 404,
          headers: {
            'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
          },
        }
      );
    }

    if (payment.userId !== session.userId && !session.isAdmin) {
      return NextResponse.json({ error: 'Forbidden: You do not own this payment.' }, { status: 403 });
    }

    // If payment is pending or under review, check YouPI gateway for live status
    if (payment.status !== 'PAYMENT_CONFIRMED' && payment.status !== 'PAYMENT_REJECTED') {
      try {
        const queryId = payment.paymentReference || payment.id;
        const youpi = await getYoupiPaymentStatus(queryId);

        if (
          youpi &&
          (youpi.status === 'SUCCESS' ||
            youpi.status === 'COMPLETED' ||
            youpi.status === 'SUCCESSFUL' ||
            youpi.internalStatus === 'SUCCESS')
        ) {
          const utr = youpi.metadata?.utr || youpi.utr || payment.utr || `YOUPI_${(payment.paymentReference || payment.id).slice(0, 8)}`;
          payment.utr = utr;

          db.confirmPayment({
            paymentId: payment.id,
            verifiedBy: 'YOUPI_STATUS_AUTO_SYNC',
          });

          // Reload updated payment
          payment = db.getPaymentById(payment.id)!;
        } else if (
          youpi &&
          payment.status === 'PAYMENT_PENDING' &&
          (youpi.status === 'EXPIRED' ||
            youpi.status === 'CANCELLED' ||
            youpi.status === 'FAILED' ||
            youpi.internalStatus === 'EXPIRED')
        ) {
          payment.status = youpi.status === 'EXPIRED' || youpi.internalStatus === 'EXPIRED' ? 'EXPIRED' : 'PAYMENT_REJECTED';
          payment.updatedAt = new Date().toISOString();
          persistPaymentRequest(payment);
        }
      } catch {
        // YouPI gateway call silent fallback
      }
    }

    return NextResponse.json(
      {
        success: true,
        status: payment.status,
        amountPaise: payment.amountPaise,
        utr: payment.utr,
        verifiedAt: payment.verifiedAt,
      },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
        },
      }
    );
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message },
      {
        status: 500,
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
        },
      }
    );
  }
}
