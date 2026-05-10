import express from "express";
import prisma from "../db.js";
import { requireAuth } from "../middleware/auth.js";

const router = express.Router();

router.get("/summary", requireAuth, async (req, res) => {
  const [cards, loyalty, txs, reminders] = await Promise.all([
    prisma.card.findMany({ where: { userId: req.user.sub } }),
    prisma.loyaltyProgram.findMany({ where: { userId: req.user.sub } }),
    prisma.transaction.findMany({ where: { userId: req.user.sub } }),
    prisma.reminder.findMany({ where: { userId: req.user.sub } })
  ]);

  const totalPoints = cards.reduce((s, c) => s + (c.points || 0), 0);
  const totalValue = cards.reduce((s, c) => s + (c.points || 0) * (c.pointValue || 0.01), 0);
  const totalMiles = loyalty.reduce((s, l) => s + (l.miles || 0), 0);

  const currentMonth = new Date().toISOString().slice(0, 7);
  const monthSpend = txs
    .filter(tx => tx.date.toISOString().startsWith(currentMonth))
    .reduce((s, tx) => s + Math.abs(tx.amount || 0), 0);

  const dueSoon = reminders.filter(r => {
    const days = Math.ceil((r.dueDate - new Date()) / 86400000);
    return !r.done && days >= 0 && days <= 14;
  });

  return res.json({
    totalPoints,
    totalValue,
    totalMiles,
    monthSpend,
    txCount: txs.length,
    cardCount: cards.length,
    loyaltyCount: loyalty.length,
    dueSoonCount: dueSoon.length
  });
});

export default router;
