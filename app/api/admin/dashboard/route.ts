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

  const stats = db.getAdminStats();
  const businesses = db.getBusinesses();
  const campaigns = db.campaigns;
  const categories = db.getCategories();
  const fraudAlerts = db.getFraudAlerts();
  const recentBids = db.bids.slice(0, 15);
  const transactions = db.transactions.slice(0, 15);

  return NextResponse.json({
    stats,
    pendingWebsites: businesses.filter((w) => w.status === 'pending'),
    pendingBusinesses: businesses.filter((w) => w.status === 'pending'),
    allWebsites: businesses,
    allBusinesses: businesses,
    activeCampaigns: campaigns.filter((c) => c.status === 'active' || c.status === 'ACTIVE'),
    categories,
    fraudAlerts,
    recentBids,
    recentTransactions: transactions,
    settings: db.settings,
  });
}
