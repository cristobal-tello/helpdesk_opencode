import { z } from "zod";

/**
 * Request body accepted by `POST /api/users` (and the "Add user" dialog).
 *
 * Lives in `core` so the client form and the server route validate the exact
 * same rules — see "Shared zod schemas (`core` package)" in AGENTS.md.
 */
const passwordSchema = () =>
  z
    .string()
    .min(8, "Password must be at least 8 characters")
    .refine((value) => value.trim().length > 0, "Password cannot be only spaces");

export const createUserSchema = z.object({
  name: z.string().trim().min(3, "Name must be at least 3 characters"),
  email: z.email("Invalid email address"),
  password: passwordSchema(),
});

/** Validated, normalized input for creating a user. */
export type CreateUserInput = z.infer<typeof createUserSchema>;

/**
 * Request body accepted by `PATCH /api/users/:id` (and the "Edit user" dialog).
 *
 * An empty or absent `password` means "keep the current one"; a non-empty value
 * must satisfy the same rules as on create. `role` is deliberately absent: it
 * can never be changed through this endpoint.
 */
export const updateUserSchema = z.object({
  name: z.string().trim().min(3, "Name must be at least 3 characters"),
  email: z.email("Invalid email address"),
  password: z.union([z.literal(""), passwordSchema()]).optional(),
});

/** Validated input for updating a user. */
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
