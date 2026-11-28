// models/Feedback.ts
import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema(
  {
    coinId: { type: mongoose.Schema.Types.ObjectId, ref: "Coin", index: true },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    content: { type: String, required: true },
    reply: { type: mongoose.Schema.Types.ObjectId, ref: "Message" },
    date: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

const Message = mongoose.model('Message', messageSchema);

export default Message;
