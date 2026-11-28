// models/User.ts
import mongoose, { Types } from 'mongoose';

const PINATA_GATEWAY_URL = process.env.PINATA_GATEWAY_URL;
const defualtImg = process.env.DEFAULT_IMG_HASH

const userSchema = new mongoose.Schema({
  name: { type: String },
  // Wallet is the identity the copy-trading bot tracks trades by.
  wallet: { type: String, index: true },
  avatar: { type: String, default: defualtImg },
});

const User = mongoose.model('User', userSchema);

export default User;