// models/CopyPosition.ts
// What a copy subscription currently holds in one coin.
import mongoose from "mongoose";

const copyPositionSchema = new mongoose.Schema(
  {
    subscriptionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "CopySubscription",
      required: true,
      index: true,
    },
    coin: { type: String, required: true },
    tokenAmount: { type: Number, default: 0 },
    costLamports: { type: Number, default: 0 },
  },
  { timestamps: true }
);

copyPositionSchema.index({ subscriptionId: 1, coin: 1 }, { unique: true });

const CopyPosition =
  mongoose.models.CopyPosition || mongoose.model("CopyPosition", copyPositionSchema);

export default CopyPosition;
