import { hashPassword } from "better-auth/crypto";
import { prisma } from "../../db";
import { Role } from "../../generated/prisma/client";

/** Public user shape returned by the users API. */
const userSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  createdAt: true,
} as const;

/** Better Auth credential accounts all use the same provider id. */
const CREDENTIAL_PROVIDER_ID = "credential";

/** Emails are stored lowercase so uniqueness checks are case-insensitive. */
function normalizeEmail(email: string) {
  return email.toLowerCase();
}

/** Error carrying an HTTP status the central error handler can preserve. */
function httpError(status: number, message: string) {
  return Object.assign(new Error(message), { status });
}

export function listUsers() {
  return prisma.user.findMany({
    where: { deletedAt: null },
    select: userSelect,
    orderBy: { createdAt: "desc" },
  });
}

/**
 * Creates an agent user plus its credential account.
 *
 * The role is always `Role.agent` — never taken from the caller (see AGENTS.md).
 * Errors (e.g. a duplicate email) are left to bubble to the central error
 * handler in `server/src/middleware/error.ts`.
 */
export function createUser(input: { name: string; email: string; password: string }) {
  const { name, email, password } = input;

  return prisma.$transaction(async (tx) => {
    const id = crypto.randomUUID();

    const created = await tx.user.create({
      data: { id, name, email: normalizeEmail(email), role: Role.agent },
      select: userSelect,
    });

    await tx.account.create({
      data: {
        id: crypto.randomUUID(),
        accountId: id,
        providerId: CREDENTIAL_PROVIDER_ID,
        userId: id,
        password: await hashPassword(password),
      },
    });

    return created;
  });
}

/**
 * Updates a user's public fields and, only when a non-empty password is given,
 * its credential account password. The role is never touched.
 *
 * A missing user rejects with Prisma's P2025, mapped to 404 by the central
 * error handler. Other errors (e.g. a duplicate email) bubble up as usual.
 */
export function updateUser(
  id: string,
  input: { name: string; email: string; password?: string },
) {
  const { name, email, password } = input;

  return prisma.$transaction(async (tx) => {
    const updated = await tx.user.update({
      where: { id, deletedAt: null },
      data: { name, email: normalizeEmail(email) },
      select: userSelect,
    });

    if (password) {
      const account = await tx.account.findFirst({
        where: { userId: id, providerId: CREDENTIAL_PROVIDER_ID },
        select: { id: true },
      });

      if (!account) {
        throw httpError(404, "Credential account not found");
      }

      await tx.account.update({
        where: { id: account.id },
        data: { password: await hashPassword(password) },
      });
    }

    return updated;
  });
}

/**
 * Soft-deletes an agent: the row is kept with `deletedAt` set, and all of its
 * sessions are removed in the same transaction so any logged-in session dies
 * immediately. Admins can never be deleted; a missing/already-deleted id is 404.
 */
export async function deleteUser(id: string) {
  const user = await prisma.user.findUnique({
    where: { id },
    select: { role: true, deletedAt: true },
  });

  if (!user || user.deletedAt) {
    throw httpError(404, "User not found");
  }

  if (user.role === Role.admin) {
    throw httpError(403, "Admins cannot be deleted");
  }

  return prisma.$transaction(async (tx) => {
    const deleted = await tx.user.update({
      where: { id, deletedAt: null },
      data: { deletedAt: new Date() },
      select: userSelect,
    });

    await tx.session.deleteMany({ where: { userId: id } });

    return deleted;
  });
}
