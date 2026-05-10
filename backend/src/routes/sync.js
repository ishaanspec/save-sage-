import express from "express";
import prisma from "../db.js";
import { requireAuth } from "../middleware/auth.js";

const router = express.Router();

router.post("/plaid", requireAuth, async (req, res) => {
  const cards = await prisma.card.findMany({ where: { userId: req.user.sub } });
  const card = cards[0];
  if (!card) return res.status(400).json({ error: "Add a card before syncing." });

  const today = new Date();
  const txs = [
    {
      merchant: "Eleven Madison Park",
      category: "Dining",
      amount: 380,
      date: today,
      pointsEarned: Math.floor(380 * 3),
      source: "plaid"
    },
    {
      merchant: "JetBlue Airways",
      category: "Travel",
      amount: 244,
      date: today,
      pointsEarned: Math.floor(244 * 5),
      source: "plaid"
    }
  ];

  const created = await Promise.all(
    txs.map(tx =>
      prisma.transaction.create({
        data: {
          ...tx,
          userId: req.user.sub,
          cardId: card.id
        }
      })
    )
  );

  await prisma.card.update({
    where: { id: card.id },
    data: {
      spent: card.spent + txs.reduce((s, t) => s + t.amount, 0),
      points: card.points + txs.reduce((s, t) => s + t.pointsEarned, 0)
    }
  });

  return res.json({ added: created.length, transactions: created });
});

export default router;
