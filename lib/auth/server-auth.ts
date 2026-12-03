import { NextRequest, NextResponse } from 'next/server';
import { auth, currentUser } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import type { User } from '@/types';

export interface AuthSessionResult {
  authorized: boolean;
  userId?: string;
  user?: User;
  isAdmin: boolean;
  error?: string;
  status?: number;
}

function isAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  const allowed = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return allowed.includes(email.trim().toLowerCase());
}

/**
 * Validates the authenticated Clerk session for user-scoped & mutation APIs.
 * Ensures Supabase state is hydrated and prevents cross-user IDOR access.
 */
export async function requireAuthenticatedUser(
  req: NextRequest,
  targetUserId?: string | null
): Promise<AuthSessionResult> {
  await db.ensureSynced();

  try {
    const { userId } = await auth();
    if (!userId) {
      return {
        authorized: false,
        isAdmin: false,
        error: 'Unauthorized: Authentication required. Please sign in.',
        status: 401,
      };
    }

    let user = db.getUser(userId);
    if (!user) {
      try {
        const clerkUser = await currentUser();
        const email = clerkUser?.primaryEmailAddress?.emailAddress || '';
        const name = clerkUser?.fullName || clerkUser?.username || email.split('@')[0] || 'User';
        const roleMeta = (clerkUser?.publicMetadata as Record<string, any> | undefined)?.role;
        const role =
          isAdminEmail(email) || roleMeta === 'ADMIN' || roleMeta === 'SUPER_ADMIN'
            ? 'SUPER_ADMIN'
            : 'CUSTOMER';

        user = db.upsertUser({
          id: userId,
          name,
          email,
          role,
          avatarUrl: clerkUser?.imageUrl,
          phone: clerkUser?.primaryPhoneNumber?.phoneNumber,
        });
      } catch {
        // Proceed with minimal Clerk userId if currentUser() is unavailable
      }
    }

    const isAdmin =
      user?.role === 'ADMIN' ||
      user?.role === 'SUPER_ADMIN' ||
      isAdminEmail(user?.email);

    if (targetUserId && targetUserId !== userId && !isAdmin) {
      return {
        authorized: false,
        isAdmin: false,
        error: 'Forbidden: Cannot access or modify another user account.',
        status: 403,
      };
    }

    return {
      authorized: true,
      userId,
      user,
      isAdmin,
    };
  } catch {
    return {
      authorized: false,
      isAdmin: false,
      error: 'Unauthorized: Invalid or missing session.',
      status: 401,
    };
  }
}

export function unauthorizedResponse(result: { error?: string; status?: number }) {
  return NextResponse.json(
    { error: result.error || 'Unauthorized' },
    { status: result.status || 401 }
  );
}
