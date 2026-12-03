import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAuthenticatedUser, unauthorizedResponse } from '@/lib/auth/server-auth';

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuthenticatedUser(request);
    if (!session.authorized || !session.userId) {
      return unauthorizedResponse(session);
    }

    const { id } = await params;
    const member = db.teamMembers.find((m) => m.id === id);
    if (!member) {
      return NextResponse.json({ success: false, error: 'Team member not found' }, { status: 404 });
    }

    const biz = db.getBusinessById(member.businessId);
    if (biz && biz.ownerId !== session.userId && !session.isAdmin) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }

    const ok = db.removeTeamMember(id);
    if (!ok) {
      return NextResponse.json({ success: false, error: 'Team member not found' }, { status: 404 });
    }
    return NextResponse.json({ success: true, message: 'Team member removed' });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
