// models/CopySubscription.ts
// One user following one trader, with their own sizing and quality rules.
import mongoose from "mongoose";

const copySubscriptionSchema = new mongoose.Schema(
  {
    userWallet: { type: String, required: true, index: true },
    traderWallet: { type: String, required: true, index: true },
    allocationLamports: { type: Number, required: true },
    maxPerTradeLamports: { type: Number, required: true },
    minQuality: { type: Number, default: 55 },
    copySells: { type: Boolean, default: true },
    status: {
      type: String,
      enum: ["active", "stopped"],
      default: "active",
      index: true,
    },
    realizedPnlLamports: { type: Number, default: 0 },
    copiedBuys: { type: Number, default: 0 },
    copiedSells: { type: Number, default: 0 },
    skipped: { type: Number, default: 0 },
  },
  { timestamps: true }
);

copySubscriptionSchema.index({ userWallet: 1, traderWallet: 1 }, { unique: true });

const CopySubscription =
  mongoose.models.CopySubscription ||
  mongoose.model("CopySubscription", copySubscriptionSchema);

export default CopySubscription;
