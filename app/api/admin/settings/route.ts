import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  return NextResponse.json({ settings: db.settings });
}

export async function POST(req: NextRequest) {
  try {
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
      adminId = 'user_admin',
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
      adminId
    );

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({ success: true, settings: result.settings });
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
