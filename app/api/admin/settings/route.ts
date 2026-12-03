import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyAdminRequest } from '@/lib/auth/admin-check';

export async function GET(req: NextRequest) {
  const authResult = await verifyAdminRequest(req);
  if (!authResult.authorized) {
    return NextResponse.json(
      { error: authResult.error },
      { status: authResult.status || 401 }
    );
  }

  return NextResponse.json({ settings: db.settings });
}

export async function POST(req: NextRequest) {
  try {
    const authResult = await verifyAdminRequest(req);
    if (!authResult.authorized) {
      return NextResponse.json(
        { error: authResult.error },
        { status: authResult.status || 401 }
      );
    }

    const body = await req.json();
    const {
      maxSponsoredPositions,
      campaignDurationDays,
      platformCommissionPercent,
      gstPercent,
      defaultMinBidPaise,
      defaultBidIncrementPaise,
      defaultIncrementPaise,
      organicPageSize,
      instantOutbidAlerts,
      maintenanceMode,
    } = body;

    const increment = defaultBidIncrementPaise ?? defaultIncrementPaise;

    const result = db.updateSettings(
      {
        ...(typeof maxSponsoredPositions === 'number' && { maxSponsoredPositions }),
        ...(typeof campaignDurationDays === 'number' && { campaignDurationDays }),
        ...(typeof platformCommissionPercent === 'number' && { platformCommissionPercent }),
        ...(typeof gstPercent === 'number' && { gstPercent }),
        ...(typeof defaultMinBidPaise === 'number' && { defaultMinBidPaise }),
        ...(typeof increment === 'number' && {
          defaultBidIncrementPaise: increment,
          defaultIncrementPaise: increment,
        }),
        ...(typeof organicPageSize === 'number' && { organicPageSize }),
        ...(typeof instantOutbidAlerts === 'boolean' && { instantOutbidAlerts }),
        ...(typeof maintenanceMode === 'boolean' && { maintenanceMode }),
      },
      authResult.adminId || 'usr_admin'
    );

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({ success: true, settings: result.settings });
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
