import { asc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import { facultyCoordinators, users } from './schema.ts';

export const PRIMARY_ADMIN_EMAIL = 'gojosaturo1720001@gmail.com';
const DEFAULT_ADMIN_EMAILS = new Set([
  PRIMARY_ADMIN_EMAIL,
  'jnanasagarr592@gmail.com',
]);

function isConfiguredAdminEmail(normalizedEmail: string): boolean {
  if (DEFAULT_ADMIN_EMAILS.has(normalizedEmail)) return true;
  const extra = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return extra.includes(normalizedEmail);
}

export async function getOrCreateUser(
  uid: string,
  email: string,
  displayName?: string
) {
  try {
    const normalizedEmail = email.trim().toLowerCase();

    const [facultyMatch] = await db
      .select({ id: facultyCoordinators.id })
      .from(facultyCoordinators)
      .where(eq(facultyCoordinators.email, normalizedEmail));

    const existing = await db
      .select()
      .from(users)
      .where(eq(users.uid, uid));

    if (existing.length > 0) {
      const current = existing[0];
      let nextRole = current.role;
      if (isConfiguredAdminEmail(normalizedEmail)) {
        nextRole = 'admin';
      } else if (facultyMatch && current.role === 'student') {
        nextRole = 'faculty';
      }

      const [updated] = await db
        .update(users)
        .set({
          email,
          ...(displayName ? { displayName } : {}),
          ...(nextRole !== current.role ? { role: nextRole } : {}),
        })
        .where(eq(users.uid, uid))
        .returning();

      return updated;
    }

    const existingAdmins = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.role, 'admin'));

    let assignedRole = 'student';
    if (isConfiguredAdminEmail(normalizedEmail) || existingAdmins.length === 0) {
      assignedRole = 'admin';
    } else if (facultyMatch) {
      assignedRole = 'faculty';
    }

    const [created] = await db
      .insert(users)
      .values({
        uid,
        email,
        displayName: displayName || null,
        role: assignedRole,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          ...(displayName ? { displayName } : {}),
          ...(assignedRole === 'admin' ? { role: 'admin' } : {}),
        },
      })
      .returning();

    return created;
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Unable to sync user account. Please try again later.', {
      cause: error,
    });
  }
}

export async function listAllUsers() {
  try {
    return await db
      .select({
        id: users.id,
        uid: users.uid,
        email: users.email,
        displayName: users.displayName,
        role: users.role,
        createdAt: users.createdAt,
      })
      .from(users)
      .orderBy(asc(users.id));
  } catch (error) {
    console.error('Database user list query failed:', error);
    throw new Error('Unable to load user directory.', { cause: error });
  }
}

export async function updateUserRole(
  userId: number,
  role: 'admin' | 'faculty' | 'student'
) {
  try {
    const [target] = await db
      .select()
      .from(users)
      .where(eq(users.id, userId));

    if (!target) {
      return null;
    }

    if (
      target.email.trim().toLowerCase() === PRIMARY_ADMIN_EMAIL &&
      role !== 'admin'
    ) {
      throw new Error('The primary campus administrator cannot be demoted.');
    }

    const [updated] = await db
      .update(users)
      .set({ role })
      .where(eq(users.id, userId))
      .returning({
        id: users.id,
        uid: users.uid,
        email: users.email,
        displayName: users.displayName,
        role: users.role,
        createdAt: users.createdAt,
      });

    return updated || null;
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('primary campus administrator')
    ) {
      throw error;
    }
    console.error('Database user role update failed:', error);
    throw new Error('Unable to update user role.', { cause: error });
  }
}
