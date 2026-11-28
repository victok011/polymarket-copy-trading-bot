// models/TraderTrade.ts
// Normalised leader trade events. The unique index makes ingestion idempotent,
// so the same on-chain trade can be replayed by a scan without double counting.
import mongoose from "mongoose";

const traderTradeSchema = new mongoose.Schema({
  traderWallet: { type: String, required: true, index: true },
  coin: { type: String, required: true, index: true },
  side: { type: String, enum: ["buy", "sell"], required: true },
  tokenAmount: { type: Number, required: true },
  lamportAmount: { type: Number, required: true },
  price: { type: Number, required: true },
  tx: { type: String, required: true },
  tradedAt: { type: Date, default: Date.now, index: true },
});

traderTradeSchema.index(
  { tx: 1, coin: 1, side: 1, traderWallet: 1 },
  { unique: true }
);

const TraderTrade =
  mongoose.models.TraderTrade || mongoose.model("TraderTrade", traderTradeSchema);

export default TraderTrade;
