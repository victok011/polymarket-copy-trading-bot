// models/CopyWallet.ts
// The user's copy-trading balance. `paper` wallets are simulated and are the
// only mode this deployment can settle; `live` requires a signer and is
// rejected by the copy engine until one is configured.
import mongoose from "mongoose";

const copyWalletSchema = new mongoose.Schema(
  {
    userWallet: { type: String, required: true, unique: true, index: true },
    balanceLamports: { type: Number, default: 0 },
    depositedLamports: { type: Number, default: 0 },
    mode: { type: String, enum: ["paper", "live"], default: "paper" },
  },
  { timestamps: true }
);

const CopyWallet =
  mongoose.models.CopyWallet || mongoose.model("CopyWallet", copyWalletSchema);

export default CopyWallet;
