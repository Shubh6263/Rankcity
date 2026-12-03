import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAuthenticatedUser, unauthorizedResponse } from '@/lib/auth/server-auth';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuthenticatedUser(req);
    if (!session.authorized || !session.userId) {
      return unauthorizedResponse(session);
    }

    const { id } = await params;
    const existingPayment = db.getPaymentById(id);
    if (!existingPayment) {
      return NextResponse.json({ error: 'Payment record not found.' }, { status: 404 });
    }
    if (existingPayment.userId !== session.userId && !session.isAdmin) {
      return NextResponse.json({ error: 'Forbidden: You do not own this payment.' }, { status: 403 });
    }

    const body = await req.json();
    const { utr, screenshotUrl } = body;

    if (!utr || typeof utr !== 'string' || utr.trim().length < 6) {
      return NextResponse.json(
        { error: 'Valid UTR / Transaction Reference (minimum 6 characters) is mandatory.' },
        { status: 400 }
      );
    }

    const result = db.submitPaymentUtr({
      paymentId: id,
      utr: utr.trim(),
      screenshotUrl: screenshotUrl || undefined,
    });

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      message: 'Payment details submitted successfully. Under admin verification.',
      payment: result.payment,
    });
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
