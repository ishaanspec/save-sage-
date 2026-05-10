import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import prisma from "../db.js";
import { ensureDefaultsForUser } from "../seedDefaults.js";
import { requireAuth } from "../middleware/auth.js";

const router = express.Router();

const signToken = user =>
  jwt.sign({ sub: user.id, email: user.email, name: user.name }, process.env.JWT_SECRET, {
    expiresIn: "7d"
  });

router.post("/signup", async (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !email || !password) {
    return res.status(400).json({ error: "Name, email, and password are required." });
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return res.status(409).json({ error: "Email already in use." });

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: { name, email, passwordHash }
  });

  await ensureDefaultsForUser(user.id);

  const token = signToken(user);
  return res.json({ token, user: { id: user.id, name: user.name, email: user.email, plan: user.plan } });
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required." });
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return res.status(401).json({ error: "Invalid credentials." });

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) return res.status(401).json({ error: "Invalid credentials." });

  await ensureDefaultsForUser(user.id);

  const token = signToken(user);
  return res.json({ token, user: { id: user.id, name: user.name, email: user.email, plan: user.plan } });
});

router.get("/me", requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user.sub } });
  if (!user) return res.status(404).json({ error: "User not found." });
  return res.json({ id: user.id, name: user.name, email: user.email, plan: user.plan });
});

export default router;
