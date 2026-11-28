// models/TraderPosition.ts
// Open position of a tracked trader, used for average-cost PnL and to know what
// fraction of their holding a sell represents (so copies can mirror the exit).
import mongoose from "mongoose";

const traderPositionSchema = new mongoose.Schema(
  {
    wallet: { type: String, required: true, index: true },
    coin: { type: String, required: true, index: true },
    tokenAmount: { type: Number, default: 0 },
    costLamports: { type: Number, default: 0 },
    openedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

traderPositionSchema.index({ wallet: 1, coin: 1 }, { unique: true });

const TraderPosition =
  mongoose.models.TraderPosition ||
  mongoose.model("TraderPosition", traderPositionSchema);

export default TraderPosition;
