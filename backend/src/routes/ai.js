import express from "express";
import prisma from "../db.js";
import { requireAuth } from "../middleware/auth.js";

const router = express.Router();

const parseMultiplier = value => {
  if (!value) return 1;
  const num = parseFloat(String(value).replace("x", ""));
  return Number.isFinite(num) ? num : 1;
};

const bestCardForCategory = (cards, category) => {
  let best = null;
  let bestMult = 0;
  cards.forEach(card => {
    let categories = {};
    try { categories = card.categories ? JSON.parse(card.categories) : {}; } catch {}
    const mult = parseMultiplier(categories?.[category] || categories?.Other || "1x");
    if (mult > bestMult) {
      best = card;
      bestMult = mult;
    }
  });
  return { card: best, mult: bestMult };
};

router.post("/optimize", requireAuth, async (req, res) => {
  const cards = await prisma.card.findMany({ where: { userId: req.user.sub } });
  const loyalty = await prisma.loyaltyProgram.findMany({ where: { userId: req.user.sub } });

  const bestDining = bestCardForCategory(cards, "Dining");
  const bestTravel = bestCardForCategory(cards, "Travel");
  const topLoyalty = loyalty.sort((a, b) => b.miles - a.miles)[0];
  const priorityCard = cards.sort((a, b) => b.points - a.points)[0];

  const lines = [
    `1) Dining: ${bestDining.card ? bestDining.card.name + " (" + bestDining.mult + "x)" : "Add a dining-focused card."}`,
    `2) Travel: ${bestTravel.card ? bestTravel.card.name + " (" + bestTravel.mult + "x)" : "Add a travel-focused card."}`,
    `3) Best transfer: ${topLoyalty ? topLoyalty.name + " has " + topLoyalty.miles.toLocaleString() + " miles." : "No loyalty programs yet."}`,
    `4) Priority card: ${priorityCard ? priorityCard.name + " has your highest point balance." : "Add a primary card."}`
  ];

  return res.json({ result: lines.join("\n") });
});

router.post("/chat", requireAuth, async (req, res) => {
  const { message } = req.body || {};
  const cards = await prisma.card.findMany({ where: { userId: req.user.sub } });

  if (!message) return res.json({ reply: "Ask me about card strategy, categories, or transfers." });

  const lower = message.toLowerCase();
  if (lower.includes("dining")) {
    const best = bestCardForCategory(cards, "Dining");
    return res.json({ reply: best.card ? `Use ${best.card.name} for dining at ${best.mult}x.` : "Add a dining rewards card to maximize dining." });
  }
  if (lower.includes("travel")) {
    const best = bestCardForCategory(cards, "Travel");
    return res.json({ reply: best.card ? `Use ${best.card.name} for travel at ${best.mult}x.` : "Add a travel rewards card to maximize travel." });
  }

  const top = cards.sort((a, b) => b.points - a.points)[0];
  return res.json({ reply: top ? `Your highest balance is on ${top.name}. Consider using it for everyday spend to stack points.` : "Add your first card to get personalized advice." });
});

router.post("/calc-tip", requireAuth, async (req, res) => {
  const { amount, category, bestCardName, multiplier } = req.body || {};
  if (!bestCardName) return res.json({ tip: "Add a card to unlock calculator tips." });
  const tip = `For a $${Number(amount).toFixed(2)} ${category} purchase, ${bestCardName} at ${multiplier}x is the best fit. Consider batching similar purchases to maximize your monthly rewards.`;
  return res.json({ tip });
});

export default router;
