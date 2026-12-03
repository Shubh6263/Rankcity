import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAuthenticatedUser, unauthorizedResponse } from '@/lib/auth/server-auth';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const requestedUserId = searchParams.get('userId') || undefined;

    const session = await requireAuthenticatedUser(request, requestedUserId);
    if (!session.authorized || !session.userId) {
      return unauthorizedResponse(session);
    }

    const effectiveUserId = session.isAdmin ? requestedUserId : session.userId;
    const invoices = db.getInvoices(effectiveUserId);
    return NextResponse.json(
      { success: true, invoices },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
        },
      }
    );
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message },
      {
        status: 500,
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
        },
      }
    );
  }
}
