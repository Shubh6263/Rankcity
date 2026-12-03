import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { locationDb } from '@/lib/location/service';
import { requireAuthenticatedUser, unauthorizedResponse } from '@/lib/auth/server-auth';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  await db.ensureSynced();
  const { id } = await params;
  const business = db.getBusinessById(id) || db.getBusinessBySlug(id);

  if (!business) {
    return NextResponse.json({ error: 'Business listing not found' }, { status: 404 });
  }

  let authUserId: string | null = null;
  try {
    authUserId = (await auth()).userId || null;
  } catch {
    authUserId = null;
  }
  const authUser = authUserId ? db.getUser(authUserId) : undefined;
  const canViewPrivate = Boolean(
    authUserId && (business.ownerId === authUserId || authUser?.role === 'ADMIN' || authUser?.role === 'SUPER_ADMIN')
  );

  const category = db.getCategoryById(business.categoryId);
  const location = db.getLocationById(business.locationId);
  const activeCampaign = db.campaigns.find(
    (c) => (c.businessId === business.id || c.websiteId === business.id) && (c.status === 'active' || c.status === 'ACTIVE')
  );

  const safeBusiness = canViewPrivate
    ? business
    : (() => {
        const {
          verificationDocType: _vdt,
          verificationDocNumber: _vdn,
          verificationDocUrl: _vdu,
          rejectionReason: _rr,
          ownerPhone: _op,
          ownerEmail: _oe,
          ...pub
        } = business;
        return pub;
      })();

  return NextResponse.json({
    business: {
      ...safeBusiness,
      categoryName: category?.name,
      locationName: location ? `${location.city}, ${location.state}` : 'India',
      activeCampaign,
    },
  });
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuthenticatedUser(req);
    if (!session.authorized || !session.userId) {
      return unauthorizedResponse(session);
    }

    const { id } = await params;
    const body = await req.json();
    const { status, rejectionReason, isFeatured, ...updates } = body;

    const biz = db.getBusinessById(id) || db.getBusinessBySlug(id);
    if (!biz) {
      return NextResponse.json({ error: 'Business not found' }, { status: 404 });
    }
    if (biz.ownerId !== session.userId && !session.isAdmin) {
      return NextResponse.json({ error: 'Forbidden: You do not own this business.' }, { status: 403 });
    }

    if (status || typeof isFeatured === 'boolean') {
      if (!session.isAdmin) {
        return NextResponse.json({ error: 'Forbidden: Admin role required to change status or featured state.' }, { status: 403 });
      }
      if (status) {
        db.updateBusinessStatus(biz.id, status, rejectionReason);
      }
      if (typeof isFeatured === 'boolean') {
        db.updateBusiness(biz.id, { isFeatured });
      }
    }

    if (Object.keys(updates).length > 0) {
      const { isVerified: _iv, ownerId: _oi, ...ownerSafeUpdates } = updates;
      db.updateBusiness(biz.id, session.isAdmin ? updates : ownerSafeUpdates);
    }

    return NextResponse.json({ success: true, business: db.getBusinessById(biz.id) });
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuthenticatedUser(req);
    if (!session.authorized || !session.userId) {
      return unauthorizedResponse(session);
    }

    const { id } = await params;
    const body = await req.json();

    if (body.stateId || body.districtId || body.cityId || body.villageId) {
      const hierarchyCheck = locationDb.validateHierarchy({
        stateId: body.stateId,
        districtId: body.districtId,
        cityId: body.cityId,
        villageId: body.villageId,
      });
      if (!hierarchyCheck.valid) {
        return NextResponse.json({ error: hierarchyCheck.error }, { status: 400 });
      }
    }

    const biz = db.getBusinessById(id) || db.getBusinessBySlug(id);
    if (!biz) {
      return NextResponse.json({ error: 'Business not found' }, { status: 404 });
    }
    if (biz.ownerId !== session.userId && !session.isAdmin) {
      return NextResponse.json({ error: 'Forbidden: You do not own this business.' }, { status: 403 });
    }

    const { status: _s, isVerified: _iv, isFeatured: _if, ownerId: _oi, ...safeUpdates } = body;
    const updated = db.updateBusiness(biz.id, session.isAdmin ? body : safeUpdates);
    if (!updated) {
      return NextResponse.json({ error: 'Failed to update business' }, { status: 400 });
    }

    return NextResponse.json({ success: true, business: updated });
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
