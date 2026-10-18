import type { NextFunction, Request, Response } from "express";

/** Prisma unique-constraint violation code (e.g. a duplicate user email). */
const UNIQUE_VIOLATION = "P2002";

type ErrorLike = {
  code?: unknown;
  status?: unknown;
  statusCode?: unknown;
  message?: unknown;
};

function asErrorLike(err: unknown): ErrorLike {
  return typeof err === "object" && err !== null ? (err as ErrorLike) : {};
}

function getStatus({ status, statusCode }: ErrorLike): number {
  const candidate = typeof status === "number" ? status : statusCode;
  return typeof candidate === "number" && candidate >= 400 && candidate <= 599
    ? candidate
    : 500;
}

/**
 * Central error handler — must be mounted last in `server/src/index.ts`.
 *
 * Express 5 forwards rejected promises from async handlers and middleware here,
 * so route handlers don't need try/catch: throw (or let a promise reject) and
 * map the error to a response once, in this one place. Without this handler,
 * failures fall through to Express's default handler, which replies with a 500
 * HTML page instead of the JSON `{ error }` shape the client reads.
 */
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  const error = asErrorLike(err);

  if (error.code === UNIQUE_VIOLATION) {
    res.status(409).json({ error: "A user with this email already exists" });
    return;
  }

  const status = getStatus(error);

  if (status >= 500) {
    console.error("Unhandled error", err);
  }

  // Client errors (e.g. a malformed JSON body) carry a safe, useful message.
  const message =
    status < 500 && typeof error.message === "string"
      ? error.message
      : "Internal server error";

  res.status(status).json({ error: message });
}
