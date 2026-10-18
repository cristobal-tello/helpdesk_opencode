import { z } from "zod";

/**
 * Request body accepted by `POST /api/users` (and the "Add user" dialog).
 *
 * Lives in `core` so the client form and the server route validate the exact
 * same rules — see "Shared zod schemas (`core` package)" in AGENTS.md.
 */
export const createUserSchema = z.object({
  name: z.string().trim().min(3, "Name must be at least 3 characters"),
  email: z.email("Invalid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .refine((value) => value.trim().length > 0, "Password cannot be only spaces"),
});

/** Validated, normalized input for creating a user. */
export type CreateUserInput = z.infer<typeof createUserSchema>;
