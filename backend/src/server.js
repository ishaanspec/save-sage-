import "dotenv/config";
import express from "express";
import cors from "cors";
import authRoutes from "./routes/auth.js";
import cardRoutes from "./routes/cards.js";
import loyaltyRoutes from "./routes/loyalty.js";
import transactionRoutes from "./routes/transactions.js";
import reminderRoutes from "./routes/reminders.js";
import statsRoutes from "./routes/stats.js";
import aiRoutes from "./routes/ai.js";
import syncRoutes from "./routes/sync.js";

const app = express();

app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: "1mb" }));

app.get("/health", (req, res) => res.json({ ok: true }));

app.use("/auth", authRoutes);
app.use("/cards", cardRoutes);
app.use("/loyalty", loyaltyRoutes);
app.use("/transactions", transactionRoutes);
app.use("/reminders", reminderRoutes);
app.use("/stats", statsRoutes);
app.use("/ai", aiRoutes);
app.use("/sync", syncRoutes);

const port = Number(process.env.PORT || 5174);
if (!process.env.JWT_SECRET) {
  console.warn("Missing JWT_SECRET in env; set one in backend/.env for production.");
}

app.listen(port, () => {
  console.log(`SaveSage API running on http://localhost:${port}`);
});
