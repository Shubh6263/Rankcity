import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAuthenticatedUser, unauthorizedResponse } from '@/lib/auth/server-auth';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuthenticatedUser(request);
    if (!session.authorized || !session.userId) {
      return unauthorizedResponse(session);
    }

    const { id } = await params;
    const rev = db.reviews.find((r) => r.id === id);
    if (!rev) {
      return NextResponse.json({ success: false, error: 'Review not found.' }, { status: 404 });
    }

    const biz = db.getBusinessById(rev.businessId);
    if (biz && biz.ownerId !== session.userId && !session.isAdmin) {
      return NextResponse.json({ success: false, error: 'Forbidden: Only business owner can reply.' }, { status: 403 });
    }

    const body = await request.json();
    const { replyText, authorName } = body;

    if (!replyText?.trim()) {
      return NextResponse.json({ success: false, error: 'Reply text is required' }, { status: 400 });
    }

    const result = db.replyToReview(id, replyText.trim(), authorName || session.user?.name || 'Business Owner');
    if (!result.success) {
      return NextResponse.json({ success: false, error: result.error }, { status: 404 });
    }

    return NextResponse.json({ success: true, review: result.review });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
