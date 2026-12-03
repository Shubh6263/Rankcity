import { NextRequest } from 'next/server';
import { auth, currentUser } from '@clerk/nextjs/server';
import { db } from '@/lib/db';

export interface AdminAuthResult {
  authorized: boolean;
  adminId?: string;
  role?: string;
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
 * Validates that an incoming NextRequest originates from an authorized administrator.
 * Supports:
 * 1. Dedicated x-admin-key header / Bearer token matching ADMIN_SECRET_KEY or SUPABASE_SERVICE_ROLE_KEY
 * 2. Clerk session token (matching role ADMIN/SUPER_ADMIN in DB, Clerk publicMetadata, or ADMIN_EMAILS)
 * 3. Development-only x-admin-id header (strictly disabled in production)
 */
export async function verifyAdminRequest(req: NextRequest): Promise<AdminAuthResult> {
  await db.ensureSynced();

  // 1. Check Bearer / Admin Secret Key (for server-to-server, scripts, and automation)
  const authHeader = req.headers.get('authorization') || '';
  const adminKeyHeader = req.headers.get('x-admin-key') || '';
  const validSecrets = [process.env.ADMIN_SECRET_KEY, process.env.SUPABASE_SERVICE_ROLE_KEY].filter(
    (key): key is string => Boolean(key && key.trim().length > 0)
  );

  if (validSecrets.length > 0) {
    if (adminKeyHeader && validSecrets.includes(adminKeyHeader.trim())) {
      return { authorized: true, adminId: 'system_admin_key', role: 'SUPER_ADMIN' };
    }
    if (authHeader.startsWith('Bearer ')) {
      const token = authHeader.slice(7).trim();
      if (validSecrets.includes(token)) {
        return { authorized: true, adminId: 'system_admin_key', role: 'SUPER_ADMIN' };
      }
    }
  }

  // 2. Check Clerk Session Auth
  try {
    const { userId } = await auth();
    if (userId) {
      let user = db.getUser(userId);
      if (user && (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN')) {
        return { authorized: true, adminId: user.id, role: user.role };
      }

      // Check Clerk user metadata or configured ADMIN_EMAILS env list
      const clerkUser = await currentUser();
      const email = clerkUser?.primaryEmailAddress?.emailAddress || user?.email;
      const metaRole = (clerkUser?.publicMetadata as Record<string, any> | undefined)?.role;

      if (isAdminEmail(email) || metaRole === 'ADMIN' || metaRole === 'SUPER_ADMIN') {
        const assignedRole = metaRole === 'ADMIN' ? 'ADMIN' : 'SUPER_ADMIN';
        user = db.upsertUser({
          id: userId,
          name: clerkUser?.fullName || clerkUser?.username || user?.name || 'Admin',
          email: email || '',
          role: assignedRole,
          avatarUrl: clerkUser?.imageUrl,
        });
        db.updateUser(userId, { role: assignedRole });
        return { authorized: true, adminId: userId, role: assignedRole };
      }

      return {
        authorized: false,
        error: 'Forbidden: User does not possess administrative privileges.',
        status: 403,
      };
    }
  } catch {
    // Clerk session check could throw if unauthenticated in non-standard context
  }

  // 3. Fallback header check strictly restricted to local non-production environments
  if (process.env.NODE_ENV !== 'production') {
    const explicitAdminId = req.headers.get('x-admin-id');
    if (explicitAdminId) {
      const candidateUser = db.getUser(explicitAdminId);
      if (candidateUser && (candidateUser.role === 'ADMIN' || candidateUser.role === 'SUPER_ADMIN')) {
        return { authorized: true, adminId: candidateUser.id, role: candidateUser.role };
      }
    }
  }

  return {
    authorized: false,
    error: 'Unauthorized: Authentication required. Admin role credentials missing.',
    status: 401,
  };
}
