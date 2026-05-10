import express from "express";
import prisma from "../db.js";
import { requireAuth } from "../middleware/auth.js";

const router = express.Router();

router.get("/", requireAuth, async (req, res) => {
  const programs = await prisma.loyaltyProgram.findMany({
    where: { userId: req.user.sub },
    orderBy: { createdAt: "desc" }
  });
  return res.json(programs);
});

router.post("/", requireAuth, async (req, res) => {
  const { name, type, miles, expiry, emoji = "✦" } = req.body || {};
  if (!name || !type) return res.status(400).json({ error: "Missing required fields." });

  const program = await prisma.loyaltyProgram.create({
    data: {
      userId: req.user.sub,
      name,
      type,
      miles: Number(miles || 0),
      expiry: expiry ? new Date(expiry) : null,
      emoji
    }
  });

  return res.json(program);
});

router.put("/:id", requireAuth, async (req, res) => {
  const { name, type, miles, expiry, emoji } = req.body || {};

  const updated = await prisma.loyaltyProgram.updateMany({
    where: { id: req.params.id, userId: req.user.sub },
    data: {
      name,
      type,
      miles: miles !== undefined ? Number(miles) : undefined,
      expiry: expiry !== undefined ? (expiry ? new Date(expiry) : null) : undefined,
      emoji
    }
  });

  if (!updated.count) return res.status(404).json({ error: "Program not found." });
  const program = await prisma.loyaltyProgram.findUnique({ where: { id: req.params.id } });
  return res.json(program);
});

router.delete("/:id", requireAuth, async (req, res) => {
  const program = await prisma.loyaltyProgram.findFirst({ where: { id: req.params.id, userId: req.user.sub } });
  if (!program) return res.status(404).json({ error: "Program not found." });

  await prisma.loyaltyProgram.delete({ where: { id: program.id } });
  return res.json({ ok: true });
});

export default router;
