// models/Trader.ts
// Rolling performance profile for a wallet that trades on this platform.
import mongoose from "mongoose";

const traderSchema = new mongoose.Schema(
  {
    wallet: { type: String, required: true, unique: true, index: true },
    trades: { type: Number, default: 0 },
    buys: { type: Number, default: 0 },
    sells: { type: Number, default: 0 },
    volumeLamports: { type: Number, default: 0 },
    realizedPnlLamports: { type: Number, default: 0 },
    wins: { type: Number, default: 0 },
    losses: { type: Number, default: 0 },
    winRate: { type: Number, default: 0 },
    roi: { type: Number, default: 0 },
    score: { type: Number, default: 0, index: true },
    activeDays: { type: Number, default: 1 },
    firstTradeAt: { type: Date },
    lastTradeAt: { type: Date, index: true },
  },
  { timestamps: true }
);

const Trader = mongoose.models.Trader || mongoose.model("Trader", traderSchema);

export default Trader;
