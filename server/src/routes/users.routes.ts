import { Router, Request, Response } from "express";
import {
  createUserSchema,
  updateUserSchema,
  type CreateUserInput,
  type UpdateUserInput,
} from "core";
import { requireAdmin } from "../middleware/auth";
import { validateBody, validatedBody } from "../middleware/validate-body";
import { createUser, deleteUser, listUsers, updateUser } from "../modules/users";

const router: Router = Router();

router.get("/", requireAdmin, async (_req: Request, res: Response) => {
  const users = await listUsers();

  res.json({ users });
});

router.post(
  "/",
  requireAdmin,
  validateBody(createUserSchema),
  async (req: Request, res: Response) => {
    // Schema comes from `core`, shared with the "Add user" form — see AGENTS.md.
    const { name, email, password } = validatedBody<CreateUserInput>(req);
    const user = await createUser({ name, email, password });

    res.status(201).json({ user });
  },
);

router.patch(
  "/:id",
  requireAdmin,
  validateBody(updateUserSchema),
  async (req: Request, res: Response) => {
    // Same validation middleware as create, with the update schema — see AGENTS.md.
    const { name, email, password } = validatedBody<UpdateUserInput>(req);
    const user = await updateUser(String(req.params.id), { name, email, password });

    res.json({ user });
  },
);

router.delete("/:id", requireAdmin, async (req: Request, res: Response) => {
  await deleteUser(String(req.params.id));

  res.json({ ok: true });
});

export default router;
