import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await db.ensureSynced();
    return NextResponse.json(
      {
        status: 'ok',
        service: 'rankcity',
        timestamp: new Date().toISOString(),
        uptimeSeconds: Math.round(process.uptime()),
      },
      { status: 200 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { status: 'degraded', error: error?.message || 'Health check error' },
      { status: 500 }
    );
  }
}
