// models/CopyOrder.ts
// Every decision the engine made for a follower, including the ones it refused,
// so the user can see why a call was or was not copied.
import mongoose from "mongoose";

const copyOrderSchema = new mongoose.Schema(
  {
    subscriptionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "CopySubscription",
      required: true,
      index: true,
    },
    signalId: { type: mongoose.Schema.Types.ObjectId, ref: "Signal" },
    userWallet: { type: String, required: true, index: true },
    traderWallet: { type: String, required: true },
    coin: { type: String, required: true },
    side: { type: String, enum: ["buy", "sell"], required: true },
    status: {
      type: String,
      enum: ["filled", "skipped", "rejected"],
      default: "filled",
      index: true,
    },
    lamportAmount: { type: Number, default: 0 },
    tokenAmount: { type: Number, default: 0 },
    price: { type: Number, default: 0 },
    quality: { type: Number, default: 0 },
    reason: { type: String, default: "" },
    mode: { type: String, enum: ["paper", "live"], default: "paper" },
    createdAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: false }
);

const CopyOrder =
  mongoose.models.CopyOrder || mongoose.model("CopyOrder", copyOrderSchema);

export default CopyOrder;
