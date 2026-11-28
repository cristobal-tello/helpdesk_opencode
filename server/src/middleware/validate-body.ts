import type { NextFunction, Request, Response } from "express";

type ValidationIssue = { message?: string };

/** Structural subset of a zod schema — keeps this middleware zod-agnostic. */
type BodySchema<T> = {
  safeParse(value: unknown):
    | { success: true; data: T }
    | { success: false; error: { issues?: ValidationIssue[] } };
};

/**
 * Validates `req.body` with a schema from `core` before the route handler runs.
 * On success the parsed (and stripped/normalized) body replaces `req.body`, so
 * handlers only deal with validated data. On failure every endpoint returns the
 * same JSON `{ error }` shape using the first zod message.
 */
export function validateBody<T>(schema: BodySchema<T>) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const parsed = schema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues?.[0]?.message ?? "Invalid request body",
      });
      return;
    }

    req.body = parsed.data;
    next();
  };
}

/** Reads the body validated by `validateBody<T>` in a route handler. */
export function validatedBody<T>(req: Request): T {
  return req.body as T;
}
