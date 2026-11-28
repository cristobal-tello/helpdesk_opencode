import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { prisma } from "./db";
import { Role } from "./generated/prisma/client";

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  emailAndPassword: { enabled: true, disableSignUp: true },
  session: {
    expiresIn: 60 * 60 * 8,
    updateAge: 60 * 15,
  },
  databaseHooks: {
    session: {
      create: {
        // Soft-deleted users keep their credential account, so block any new
        // session for them. Their existing sessions are deleted by deleteUser().
        before: async (session) => {
          const user = await prisma.user.findUnique({
            where: { id: String(session.userId) },
            select: { deletedAt: true },
          });

          return user?.deletedAt ? false : undefined;
        },
      },
    },
  },
  trustedOrigins: process.env.TRUSTED_ORIGINS?.split(",") ?? [],
  advanced: {
    cookiePrefix: "helpdesk",
    defaultCookieAttributes: {
      secure: process.env.NODE_ENV === "production",
      httpOnly: true,
      sameSite: "lax",
    },
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: true,
        defaultValue: Role.agent,
        input: false,
      },
    },
  },
});
