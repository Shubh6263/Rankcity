import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAuthenticatedUser, unauthorizedResponse } from '@/lib/auth/server-auth';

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
  const user = db.getUser(targetUserId) || session.user;
  if (!user) {
    return NextResponse.json({ error: 'User not found' }, { status: 404 });
  }

  const wallet = db.getWallet(user.id);
  const unreadNotifs = db.getNotifications(user.id).filter((n) => !n.read).length;

  return NextResponse.json(
    {
      user,
      wallet,
      unreadNotifs,
      // Only expose full user roster to authenticated admins
      ...(session.isAdmin ? { allUsers: db.getUsers() } : {}),
    },
    {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
      },
    }
  );
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const { userId, name, companyName, phone } = body;

    const session = await requireAuthenticatedUser(req, userId);
    if (!session.authorized || !session.userId) {
      return unauthorizedResponse(session);
    }

    const targetUserId = session.isAdmin && userId ? userId : session.userId;
    const updated = db.updateUser(targetUserId, {
      ...(name && { name }),
      ...(companyName !== undefined && { companyName }),
      ...(phone !== undefined && { phone }),
    });

    if (!updated) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, user: updated });
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
