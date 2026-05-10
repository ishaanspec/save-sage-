import express from "express";
import prisma from "../db.js";
import { requireAuth } from "../middleware/auth.js";

const router = express.Router();

router.get("/", requireAuth, async (req, res) => {
  const reminders = await prisma.reminder.findMany({
    where: { userId: req.user.sub },
    orderBy: { dueDate: "asc" }
  });
  return res.json(reminders);
});

router.post("/", requireAuth, async (req, res) => {
  const { label, amount, dueDate, recurrence = "Monthly" } = req.body || {};
  if (!label || !amount || !dueDate) return res.status(400).json({ error: "Missing required fields." });

  const reminder = await prisma.reminder.create({
    data: {
      userId: req.user.sub,
      label,
      amount: Number(amount),
      dueDate: new Date(dueDate),
      recurrence,
      done: false
    }
  });

  return res.json(reminder);
});

router.put("/:id", requireAuth, async (req, res) => {
  const { label, amount, dueDate, recurrence, done } = req.body || {};

  const updated = await prisma.reminder.updateMany({
    where: { id: req.params.id, userId: req.user.sub },
    data: {
      label,
      amount: amount !== undefined ? Number(amount) : undefined,
      dueDate: dueDate !== undefined ? new Date(dueDate) : undefined,
      recurrence,
      done
    }
  });

  if (!updated.count) return res.status(404).json({ error: "Reminder not found." });
  const reminder = await prisma.reminder.findUnique({ where: { id: req.params.id } });
  return res.json(reminder);
});

router.delete("/:id", requireAuth, async (req, res) => {
  const reminder = await prisma.reminder.findFirst({ where: { id: req.params.id, userId: req.user.sub } });
  if (!reminder) return res.status(404).json({ error: "Reminder not found." });

  await prisma.reminder.delete({ where: { id: reminder.id } });
  return res.json({ ok: true });
});

export default router;
