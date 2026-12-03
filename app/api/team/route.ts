import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAuthenticatedUser, unauthorizedResponse } from '@/lib/auth/server-auth';

export async function GET(request: NextRequest) {
  try {
    const session = await requireAuthenticatedUser(request);
    if (!session.authorized || !session.userId) {
      return unauthorizedResponse(session);
    }

    const { searchParams } = new URL(request.url);
    const businessId = searchParams.get('businessId') || undefined;

    if (businessId && !session.isAdmin) {
      const biz = db.getBusinessById(businessId);
      if (!biz || biz.ownerId !== session.userId) {
        return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
      }
    }

    const allMembers = db.getTeamMembers(businessId);
    const teamMembers = session.isAdmin || businessId
      ? allMembers
      : allMembers.filter((m) => db.getBusinessById(m.businessId)?.ownerId === session.userId);

    return NextResponse.json({ success: true, teamMembers });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireAuthenticatedUser(request);
    if (!session.authorized || !session.userId) {
      return unauthorizedResponse(session);
    }

    const body = await request.json();
    const { businessId, name, email, role, permissions } = body;

    if (!businessId || !name || !email) {
      return NextResponse.json({ success: false, error: 'businessId, name, and email are required' }, { status: 400 });
    }

    const biz = db.getBusinessById(businessId);
    if (!biz) {
      return NextResponse.json({ success: false, error: 'Business not found.' }, { status: 404 });
    }
    if (biz.ownerId !== session.userId && !session.isAdmin) {
      return NextResponse.json({ success: false, error: 'Forbidden: Only business owner can manage team.' }, { status: 403 });
    }

    const res = db.addTeamMember({
      businessId,
      name: name.trim(),
      email: email.trim(),
      role: role || 'BUSINESS_MANAGER',
      permissions: Array.isArray(permissions) ? permissions : ['manage_profile', 'manage_leads'],
    });

    if (!res.success) {
      return NextResponse.json({ success: false, error: res.error }, { status: 400 });
    }

    return NextResponse.json({ success: true, member: res.member }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
