import express from "express";
import prisma from "../db.js";
import { requireAuth } from "../middleware/auth.js";

const router = express.Router();
const parseCategories = value => {
  try {
    return value ? JSON.parse(value) : {};
  } catch {
    return {};
  }
};

router.get("/", requireAuth, async (req, res) => {
  const cards = await prisma.card.findMany({
    where: { userId: req.user.sub },
    orderBy: { createdAt: "desc" }
  });
  return res.json(cards.map(card => ({ ...card, categories: parseCategories(card.categories) })));
});

router.post("/", requireAuth, async (req, res) => {
  const {
    name,
    bank,
    network,
    last4,
    limit,
    spent = 0,
    points = 0,
    pointValue = 0.01,
    dueDate,
    colorA = "#0a1628",
    colorB = "#1e3a5f",
    categories = { Other: "1x" }
  } = req.body || {};

  if (!name || !bank || !network || !last4 || !limit) {
    return res.status(400).json({ error: "Missing required fields." });
  }

  const card = await prisma.card.create({
    data: {
      userId: req.user.sub,
      name,
      bank,
      network,
      last4,
      limit: Number(limit),
      spent: Number(spent),
      points: Number(points),
      pointValue: Number(pointValue),
      dueDate: dueDate ? new Date(dueDate) : null,
      colorA,
      colorB,
      categories: JSON.stringify(categories)
    }
  });

  return res.json({ ...card, categories: parseCategories(card.categories) });
});

router.put("/:id", requireAuth, async (req, res) => {
  const {
    name,
    bank,
    network,
    last4,
    limit,
    spent,
    points,
    pointValue,
    dueDate,
    colorA,
    colorB,
    categories
  } = req.body || {};

  const card = await prisma.card.updateMany({
    where: { id: req.params.id, userId: req.user.sub },
    data: {
      name,
      bank,
      network,
      last4,
      limit: limit !== undefined ? Number(limit) : undefined,
      spent: spent !== undefined ? Number(spent) : undefined,
      points: points !== undefined ? Number(points) : undefined,
      pointValue: pointValue !== undefined ? Number(pointValue) : undefined,
      dueDate: dueDate !== undefined ? (dueDate ? new Date(dueDate) : null) : undefined,
      colorA,
      colorB,
      categories: categories ? JSON.stringify(categories) : undefined
    }
  });

  if (!card.count) return res.status(404).json({ error: "Card not found." });
  const updated = await prisma.card.findUnique({ where: { id: req.params.id } });
  return res.json({ ...updated, categories: parseCategories(updated.categories) });
});

router.delete("/:id", requireAuth, async (req, res) => {
  const card = await prisma.card.findFirst({ where: { id: req.params.id, userId: req.user.sub } });
  if (!card) return res.status(404).json({ error: "Card not found." });

  await prisma.transaction.deleteMany({ where: { cardId: card.id } });
  await prisma.card.delete({ where: { id: card.id } });
  return res.json({ ok: true });
});

export default router;
