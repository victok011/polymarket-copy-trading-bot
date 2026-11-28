// models/PendingUser.ts
import mongoose from 'mongoose';

const pendingUserSchema = new mongoose.Schema(
  {
    name: { type: String },
    wallet: { type: String, required: true, index: true },
    nonce: { type: String, required: true },
  },
  { timestamps: true }
);

const PendingUser = mongoose.model('PendingUser', pendingUserSchema);

export default PendingUser;
