import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAuthenticatedUser, unauthorizedResponse } from '@/lib/auth/server-auth';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const requestedUserId = searchParams.get('userId');

  const session = await requireAuthenticatedUser(req, requestedUserId);
  if (!session.authorized || !session.userId) {
    return unauthorizedResponse(session);
  }

  const targetUserId = session.isAdmin && requestedUserId ? requestedUserId : session.userId;
  const notifications = db.getNotifications(targetUserId);
  return NextResponse.json({ notifications });
}

export async function POST(req: NextRequest) {
  const session = await requireAuthenticatedUser(req);
  if (!session.authorized || !session.userId) {
    return unauthorizedResponse(session);
  }

  const body = await req.json();
  const { id } = body;
  if (id) {
    const notif = db.notifications.find((n) => n.id === id);
    if (notif && notif.userId !== session.userId && !session.isAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    db.markNotificationRead(id);
  }
  return NextResponse.json({ success: true });
}
