import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAuthenticatedUser, unauthorizedResponse } from '@/lib/auth/server-auth';
import { verifyAdminRequest } from '@/lib/auth/admin-check';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const requestedUserId = searchParams.get('userId');

  const session = await requireAuthenticatedUser(req, requestedUserId);
  if (!session.authorized || !session.userId) {
    return unauthorizedResponse(session);
  }

  const targetUserId = session.isAdmin && requestedUserId ? requestedUserId : session.userId;
  const wallet = db.getWallet(targetUserId);
  const transactions = db.getTransactions(targetUserId);

  return NextResponse.json(
    {
      wallet,
      availableBalancePaise: wallet.balancePaise - wallet.reservedPaise,
      transactions,
    },
    {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
      },
    }
  );
}

export async function POST(req: NextRequest) {
  try {
    // Direct unverified wallet top-ups are strictly restricted to Admins.
    // Publishers must recharge through YouPI (/api/payments/youpi/create-session) or UPI UTR verification.
    const adminAuth = await verifyAdminRequest(req);
    if (!adminAuth.authorized) {
      return NextResponse.json(
        { error: 'Direct wallet credits require verified UPI/YouPI payment confirmation or admin authorization.' },
        { status: adminAuth.status || 403 }
      );
    }

    const body = await req.json();
    const { userId, amountPaise, paymentMethod, upiId } = body;

    if (!userId || !amountPaise || Number(amountPaise) < 5000) {
      return NextResponse.json({ error: 'Minimum deposit amount is ₹50 (5000 paise)' }, { status: 400 });
    }

    const result = db.depositFunds({
      userId,
      amountPaise: Number(amountPaise),
      paymentMethod: paymentMethod || 'UPI',
      upiId,
    });

    return NextResponse.json({
      success: true,
      transaction: result.transaction,
      wallet: db.getWallet(userId),
    });
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
