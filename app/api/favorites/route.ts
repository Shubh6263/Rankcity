import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAuthenticatedUser, unauthorizedResponse } from '@/lib/auth/server-auth';

export async function GET(request: NextRequest) {
  try {
    await db.ensureSynced();
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId') || 'guest_user';

    if (userId === 'guest_user' || userId === 'user_guest') {
      return NextResponse.json({ success: true, favorites: [], businesses: [] });
    }

    const session = await requireAuthenticatedUser(request, userId);
    if (!session.authorized || !session.userId) {
      return unauthorizedResponse(session);
    }

    const data = db.getFavorites(session.isAdmin ? userId : session.userId);
    return NextResponse.json({ success: true, ...data });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, businessId } = body;

    const session = await requireAuthenticatedUser(request, userId);
    if (!session.authorized || !session.userId) {
      return unauthorizedResponse(session);
    }

    if (!businessId) {
      return NextResponse.json({ success: false, error: 'businessId is required' }, { status: 400 });
    }

    const res = db.toggleFavorite(session.userId, businessId);
    return NextResponse.json({ success: true, isFavorite: res.isFavorite });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
