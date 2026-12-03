import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAuthenticatedUser, unauthorizedResponse } from '@/lib/auth/server-auth';

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { userId, name, email, phone, companyName, avatarUrl } = body;

    const session = await requireAuthenticatedUser(req, userId);
    if (!session.authorized || !session.userId) {
      return unauthorizedResponse(session);
    }

    const targetUserId = session.isAdmin && userId ? userId : session.userId;

    const updates: Record<string, any> = {};
    if (typeof name === 'string' && name.trim()) updates.name = name.trim();
    if (typeof email === 'string' && email.trim()) updates.email = email.trim();
    if (typeof phone === 'string') updates.phone = phone.trim();
    if (typeof companyName === 'string') updates.companyName = companyName.trim();
    if (typeof avatarUrl === 'string') updates.avatarUrl = avatarUrl.trim();

    const updatedUser = db.updateUser(targetUserId, updates);

    if (!updatedUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      user: updatedUser,
      message: 'Profile updated successfully',
    });
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
