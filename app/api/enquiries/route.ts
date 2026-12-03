import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAuthenticatedUser, unauthorizedResponse } from '@/lib/auth/server-auth';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const businessId = searchParams.get('businessId') || undefined;
    const ownerId = searchParams.get('ownerId') || undefined;

    const session = await requireAuthenticatedUser(request, ownerId);
    if (!session.authorized || !session.userId) {
      return unauthorizedResponse(session);
    }

    if (businessId && !session.isAdmin) {
      const biz = db.getBusinessById(businessId);
      if (!biz || biz.ownerId !== session.userId) {
        return NextResponse.json({ success: false, error: 'Forbidden: Not business owner.' }, { status: 403 });
      }
    }

    const effectiveOwnerId = session.isAdmin ? ownerId : (businessId ? undefined : session.userId);
    const leads = db.getLeads(businessId, effectiveOwnerId);
    return NextResponse.json({ success: true, leads });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await db.ensureSynced();
    const body = await request.json();
    const {
      businessId,
      campaignId,
      customerName,
      customerPhone,
      customerEmail,
      message,
      serviceRequested,
      preferredTime,
      type = 'enquiry',
    } = body;

    if (!businessId || !customerName || !customerPhone || !message) {
      return NextResponse.json(
        { success: false, error: 'businessId, customerName, customerPhone, and message are required' },
        { status: 400 }
      );
    }

    const result = db.createLead({
      businessId,
      campaignId,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      customerEmail: customerEmail?.trim(),
      message: message.trim(),
      serviceRequested,
      preferredTime,
      type,
    });

    if (!result.success) {
      return NextResponse.json({ success: false, error: result.error }, { status: 400 });
    }

    return NextResponse.json({ success: true, lead: result.lead }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
