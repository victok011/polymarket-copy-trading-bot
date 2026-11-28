// models/Signal.ts
// A scored "this top trader just moved" event. Signals are the notification feed
// and the input the copy engine filters on.
import mongoose from "mongoose";

const signalSchema = new mongoose.Schema(
  {
    traderWallet: { type: String, required: true, index: true },
    coin: { type: String, required: true, index: true },
    side: { type: String, enum: ["buy", "sell"], required: true },
    tokenAmount: { type: Number, required: true },
    lamportAmount: { type: Number, required: true },
    price: { type: Number, required: true },
    quality: { type: Number, default: 0, index: true },
    reason: { type: String, default: "" },
    createdAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: false }
);

const Signal = mongoose.models.Signal || mongoose.model("Signal", signalSchema);

export default Signal;
