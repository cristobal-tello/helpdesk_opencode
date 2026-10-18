import { Router, Request, Response } from "express";
import { requireAdmin } from "../../middleware/auth";
import { createUser, listUsers } from "./users.service";

const router: Router = Router();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.get("/", requireAdmin, async (_req: Request, res: Response) => {
  const users = await listUsers();

  res.json({ users });
});

router.post("/", requireAdmin, async (req: Request, res: Response) => {
  const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
  const email =
    typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const password = typeof req.body?.password === "string" ? req.body.password : "";

  if (name.length < 3) {
    res.status(400).json({ error: "Name must be at least 3 characters" });
    return;
  }

  if (!EMAIL_REGEX.test(email)) {
    res.status(400).json({ error: "A valid email address is required" });
    return;
  }

  if (password.length < 8) {
    res.status(400).json({ error: "Password must be at least 8 characters" });
    return;
  }

  if (password.trim().length === 0) {
    res.status(400).json({ error: "Password cannot be only spaces" });
    return;
  }

  const user = await createUser({ name, email, password });

  res.status(201).json({ user });
});

export default router;
