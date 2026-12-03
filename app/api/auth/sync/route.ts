import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAuthenticatedUser, unauthorizedResponse } from '@/lib/auth/server-auth';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { userId, name, email, avatarUrl, phone } = body;

    const session = await requireAuthenticatedUser(req, userId);
    if (!session.authorized || !session.userId) {
      return unauthorizedResponse(session);
    }

    const effectiveUserId = session.userId;
    const existingUser = db.getUser(effectiveUserId);
    const existingBusinesses = db.getBusinesses(effectiveUserId);
    const role = existingUser?.role || (existingBusinesses.length > 0 ? 'BUSINESS_OWNER' : 'CUSTOMER');

    const user = db.upsertUser({
      id: effectiveUserId,
      name: name || existingUser?.name || session.user?.name || 'User',
      email: email || existingUser?.email || session.user?.email || '',
      role,
      phone: phone || existingUser?.phone,
      avatarUrl: avatarUrl || existingUser?.avatarUrl,
    });

    const wallet = db.getWallet(user.id);
    const businesses = db.getBusinesses(user.id);

    return NextResponse.json({
      success: true,
      user,
      wallet,
      businesses,
    });
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
