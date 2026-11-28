// services/copyEngine.ts
// Fans a scored signal out to everyone following that trader. Each follower gets
// their own sizing, quality gate and sell preference, and every decision (taken
// or refused) is stored as a CopyOrder so the user can audit it.
import CopyOrder from "../models/CopyOrder";
import CopyPosition from "../models/CopyPosition";
import CopySubscription from "../models/CopySubscription";
import CopyWallet from "../models/CopyWallet";

export interface CopyContext {
  traderWallet: string;
  coin: string;
  side: "buy" | "sell";
  price: number;
  quality: number;
  fractionSold: number;
  signalId?: any;
}

const copyForSubscription = async (subscription: any, context: CopyContext) => {
  const base = {
    subscriptionId: subscription._id,
    signalId: context.signalId,
    userWallet: subscription.userWallet,
    traderWallet: context.traderWallet,
    coin: context.coin,
    side: context.side,
    price: context.price,
    quality: context.quality,
  };

  const skip = async (reason: string) => {
    subscription.skipped += 1;
    await subscription.save();
    return CopyOrder.create({
      ...base,
      status: "skipped",
      lamportAmount: 0,
      tokenAmount: 0,
      reason,
    });
  };

  if (context.side === "sell" && !subscription.copySells) {
    return skip("Sell copying is turned off for this copy");
  }
  if (context.side === "buy" && context.quality < subscription.minQuality) {
    return skip(
      `Signal quality ${context.quality} is below your ${subscription.minQuality} threshold`
    );
  }

  const wallet = await CopyWallet.findOne({ userWallet: subscription.userWallet });
  if (!wallet) return skip("No copy wallet yet - deposit first");

  if (wallet.mode !== "paper") {
    return CopyOrder.create({
      ...base,
      status: "rejected",
      lamportAmount: 0,
      tokenAmount: 0,
      mode: wallet.mode,
      reason: "Live trading is not enabled on this deployment",
    });
  }

  if (context.side === "buy") {
    const convictionSized = Math.floor(
      subscription.allocationLamports * (context.quality / 100)
    );
    const lamportAmount = Math.min(
      subscription.maxPerTradeLamports,
      convictionSized,
      wallet.balanceLamports
    );
    if (lamportAmount <= 0) return skip("Copy wallet balance is too low");

    const tokenAmount = lamportAmount / context.price;

    wallet.balanceLamports -= lamportAmount;
    await wallet.save();

    await CopyPosition.findOneAndUpdate(
      { subscriptionId: subscription._id, coin: context.coin },
      { $inc: { tokenAmount, costLamports: lamportAmount } },
      { upsert: true }
    );

    subscription.copiedBuys += 1;
    await subscription.save();

    return CopyOrder.create({
      ...base,
      status: "filled",
      lamportAmount,
      tokenAmount,
      reason: "Mirrored leader buy",
    });
  }

  const position = await CopyPosition.findOne({
    subscriptionId: subscription._id,
    coin: context.coin,
  });
  if (!position || position.tokenAmount <= 0) {
    return skip("Nothing held in this coin to sell");
  }

  const fraction = Math.min(1, Math.max(0, context.fractionSold || 1));
  const soldTokens = position.tokenAmount * fraction;
  const costBasis = position.costLamports * fraction;
  const proceeds = soldTokens * context.price;

  position.tokenAmount -= soldTokens;
  position.costLamports = Math.max(0, position.costLamports - costBasis);

  if (position.tokenAmount <= 1e-9) {
    await CopyPosition.deleteOne({ _id: position._id });
  } else {
    await position.save();
  }

  wallet.balanceLamports += proceeds;
  await wallet.save();

  subscription.realizedPnlLamports += proceeds - costBasis;
  subscription.copiedSells += 1;
  await subscription.save();

  return CopyOrder.create({
    ...base,
    status: "filled",
    lamportAmount: proceeds,
    tokenAmount: soldTokens,
    reason: `Mirrored ${Math.round(fraction * 100)}% of the leader's exit`,
  });
};

export const copyTradeForFollowers = async (context: CopyContext) => {
  const subscriptions = await CopySubscription.find({
    traderWallet: context.traderWallet,
    status: "active",
  });

  const orders = [];
  for (const subscription of subscriptions) {
    orders.push(await copyForSubscription(subscription, context));
  }
  return orders;
};
