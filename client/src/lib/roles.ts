/**
 * Roles, mirroring the `Role` enum in `server/prisma/schema.prisma`.
 *
 * The client can't import the generated Prisma client (it pulls in the native
 * query engine), so this module is the client-side source of truth. Never
 * compare against the `"admin"` / `"agent"` literals — import `Role` instead.
 * Keep the keys in sync with the Prisma enum (see AGENTS.md).
 */
export const Role = {
  admin: "admin",
  agent: "agent",
} as const;

export type Role = (typeof Role)[keyof typeof Role];

/**
 * Better Auth's client type doesn't know about the `role` additional field, so
 * narrow it here once rather than casting at every call site.
 */
export function isAdmin(user: unknown): boolean {
  return (user as { role?: Role } | null | undefined)?.role === Role.admin;
}
