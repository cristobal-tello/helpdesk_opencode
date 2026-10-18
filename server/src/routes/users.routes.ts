import { Router, Request, Response } from "express";
import { createUserSchema } from "core";
import { requireAdmin } from "../middleware/auth";
import { createUser, listUsers } from "../modules/users";

const router: Router = Router();

router.get("/", requireAdmin, async (_req: Request, res: Response) => {
  const users = await listUsers();

  res.json({ users });
});

router.post("/", requireAdmin, async (req: Request, res: Response) => {
  // Shared with the client "Add user" form — see AGENTS.md.
  const parsed = createUserSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message ?? "Invalid request body",
    });
    return;
  }

  const { name, email, password } = parsed.data;
  const user = await createUser({ name, email: email.toLowerCase(), password });

  res.status(201).json({ user });
});

export default router;
