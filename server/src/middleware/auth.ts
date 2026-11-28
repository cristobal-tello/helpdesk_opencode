import type { Request, Response, NextFunction } from "express";
import { auth } from "../auth";
import { fromNodeHeaders } from "better-auth/node";
import { Role } from "../generated/prisma/client";

/** Loads the session or sends the shared 401 response. */
async function getSessionOrReject(req: Request, res: Response) {
  const session = await auth.api.getSession({
    headers: fromNodeHeaders(req.headers),
  });

  if (!session) {
    res.status(401).json({ error: "Unauthorized" });
    return null;
  }

  return session;
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const session = await getSessionOrReject(req, res);
  if (!session) return;

  req.session = session;
  next();
}

export async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const session = await getSessionOrReject(req, res);
  if (!session) return;

  if (session.user.role !== Role.admin) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  req.session = session;
  next();
}
