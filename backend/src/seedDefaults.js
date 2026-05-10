import prisma from "./db.js";

const CARD_COLORS = [
  ["#0a0a0f", "#1a1a2e"],
  ["#0d1b2a", "#1b4332"],
  ["#1a0a2e", "#2d1b69"],
  ["#2a0a0a", "#6b1a1a"],
  ["#0a1628", "#1e3a5f"],
  ["#1a1200", "#4a3200"],
  ["#0f0f0f", "#2a2a2a"],
  ["#0a2a1a", "#0d5c3a"]
];

const demoCards = [
  {
    name: "Sapphire Reserve",
    bank: "Chase",
    network: "Visa",
    last4: "4821",
    limit: 20000,
    spent: 6840,
    points: 124500,
    pointValue: 0.015,
    dueDate: new Date("2026-03-22"),
    colorA: CARD_COLORS[4][0],
    colorB: CARD_COLORS[4][1],
    categories: JSON.stringify({ Dining: "3x", Travel: "5x", Other: "1x" })
  },
  {
    name: "Gold Card",
    bank: "Amex",
    network: "Amex",
    last4: "9032",
    limit: 15000,
    spent: 3200,
    points: 89200,
    pointValue: 0.01,
    dueDate: new Date("2026-03-28"),
    colorA: CARD_COLORS[5][0],
    colorB: CARD_COLORS[5][1],
    categories: JSON.stringify({ Dining: "4x", Groceries: "4x", Other: "1x" })
  },
  {
    name: "Venture X",
    bank: "Capital One",
    network: "Visa",
    last4: "7741",
    limit: 25000,
    spent: 11200,
    points: 52000,
    pointValue: 0.01,
    dueDate: new Date("2026-03-15"),
    colorA: CARD_COLORS[2][0],
    colorB: CARD_COLORS[2][1],
    categories: JSON.stringify({ Travel: "10x", Other: "2x" })
  }
];

const demoLoyalty = [
  { name: "Delta SkyMiles", type: "Airline", miles: 87400, expiry: new Date("2027-06-30"), emoji: "✈️" },
  { name: "Marriott Bonvoy", type: "Hotel", miles: 143000, expiry: null, emoji: "🏨" },
  { name: "United MileagePlus", type: "Airline", miles: 24800, expiry: new Date("2026-04-15"), emoji: "🛫" }
];

const demoTxs = [
  { merchant: "Nobu Restaurant", category: "Dining", amount: 284.5, date: new Date("2026-02-26"), pointsEarned: 854, source: "manual" },
  { merchant: "Delta Airlines", category: "Travel", amount: 520, date: new Date("2026-02-25"), pointsEarned: 2600, source: "plaid" },
  { merchant: "Whole Foods", category: "Groceries", amount: 127.43, date: new Date("2026-02-24"), pointsEarned: 510, source: "plaid" },
  { merchant: "Shell Gas Station", category: "Gas", amount: 67.2, date: new Date("2026-02-23"), pointsEarned: 134, source: "plaid" },
  { merchant: "Amazon", category: "Shopping", amount: 14.99, date: new Date("2026-02-22"), pointsEarned: 30, source: "manual" },
  { merchant: "Netflix", category: "Streaming", amount: 22.99, date: new Date("2026-02-21"), pointsEarned: 23, source: "plaid" },
  { merchant: "Equinox Gym", category: "Health", amount: 195, date: new Date("2026-02-20"), pointsEarned: 195, source: "manual" },
  { merchant: "United Airlines", category: "Travel", amount: 389, date: new Date("2026-02-19"), pointsEarned: 1945, source: "plaid" }
];

const demoReminders = [
  { label: "Chase Sapphire Reserve", amount: 2840, dueDate: new Date("2026-03-22"), recurrence: "Monthly" },
  { label: "Amex Gold Annual Fee", amount: 250, dueDate: new Date("2026-03-28"), recurrence: "Annually" },
  { label: "Venture X Payment", amount: 1100, dueDate: new Date("2026-03-15"), recurrence: "Monthly" }
];

export async function ensureDefaultsForUser(userId) {
  const cardCount = await prisma.card.count({ where: { userId } });
  if (cardCount > 0) return;

  const cards = await Promise.all(
    demoCards.map(card => prisma.card.create({ data: { ...card, userId } }))
  );

  await Promise.all(
    demoLoyalty.map(program => prisma.loyaltyProgram.create({ data: { ...program, userId } }))
  );

  await Promise.all(
    demoReminders.map(reminder => prisma.reminder.create({ data: { ...reminder, userId } }))
  );

  const cardForTx = cards[0]?.id;
  await Promise.all(
    demoTxs.map(tx => prisma.transaction.create({
      data: {
        ...tx,
        userId,
        cardId: cardForTx
      }
    }))
  );
}
