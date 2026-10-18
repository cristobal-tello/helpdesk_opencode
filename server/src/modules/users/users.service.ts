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

export function listUsers() {
  return prisma.user.findMany({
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
      data: { id, name, email, role: Role.agent },
      select: userSelect,
    });

    await tx.account.create({
      data: {
        id: crypto.randomUUID(),
        accountId: id,
        providerId: "credential",
        userId: id,
        password: await hashPassword(password),
      },
    });

    return created;
  });
}
