import express from "express";
import prisma from "../db.js";
import { requireAuth } from "../middleware/auth.js";

const router = express.Router();

const parseMultiplier = value => {
  if (!value) return 1;
  const num = parseFloat(String(value).replace("x", ""));
  return Number.isFinite(num) ? num : 1;
};

router.get("/", requireAuth, async (req, res) => {
  const category = req.query.category;
  const txs = await prisma.transaction.findMany({
    where: {
      userId: req.user.sub,
      ...(category && category !== "All" ? { category } : {})
    },
    orderBy: { date: "desc" }
  });
  return res.json(txs);
});

router.post("/", requireAuth, async (req, res) => {
  const { merchant, category, amount, date, cardId, source = "manual" } = req.body || {};
  if (!merchant || !category || !amount || !date) {
    return res.status(400).json({ error: "Missing required fields." });
  }

  let pointsEarned = 0;
  let card = null;
  if (cardId) {
    card = await prisma.card.findFirst({ where: { id: cardId, userId: req.user.sub } });
    if (card) {
      let categories = {};
      try { categories = card.categories ? JSON.parse(card.categories) : {}; } catch {}
      const mult = parseMultiplier(categories?.[category] || categories?.Other || "1x");
      pointsEarned = Math.floor(Number(amount) * mult);
    }
  }

  const tx = await prisma.transaction.create({
    data: {
      userId: req.user.sub,
      merchant,
      category,
      amount: Number(amount),
      date: new Date(date),
      cardId: card ? card.id : null,
      pointsEarned,
      source
    }
  });

  if (card) {
    await prisma.card.update({
      where: { id: card.id },
      data: {
        spent: card.spent + Number(amount),
        points: card.points + pointsEarned
      }
    });
  }

  return res.json(tx);
});

router.delete("/:id", requireAuth, async (req, res) => {
  const tx = await prisma.transaction.findFirst({ where: { id: req.params.id, userId: req.user.sub } });
  if (!tx) return res.status(404).json({ error: "Transaction not found." });

  if (tx.cardId) {
    const card = await prisma.card.findUnique({ where: { id: tx.cardId } });
    if (card) {
      await prisma.card.update({
        where: { id: card.id },
        data: {
          spent: Math.max(0, card.spent - tx.amount),
          points: Math.max(0, card.points - tx.pointsEarned)
        }
      });
    }
  }

  await prisma.transaction.delete({ where: { id: tx.id } });
  return res.json({ ok: true });
});

export default router;
