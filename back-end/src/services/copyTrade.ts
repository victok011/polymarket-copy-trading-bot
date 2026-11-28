// services/copyTrade.ts
// The pipeline behind one leader trade: record it, score it, publish the signal,
// then let every follower's copy rules run.
import Signal from "../models/Signal";
import { applyLeaderTrade, LeaderTradeInput } from "./traderAnalytics";
import { evaluateSignalQuality } from "./signalQuality";
import { copyTradeForFollowers } from "./copyEngine";

export const processLeaderTrade = async (input: LeaderTradeInput) => {
  const applied = await applyLeaderTrade(input);
  if (!applied) return { duplicate: true as const };

  const { trader, price, fractionSold } = applied;
  const { quality, reason } = await evaluateSignalQuality(trader, {
    ...input,
    price,
  });

  const signal = await Signal.create({
    traderWallet: trader.wallet,
    coin: input.coin,
    side: input.side,
    tokenAmount: input.tokenAmount,
    lamportAmount: input.lamportAmount,
    price,
    quality,
    reason,
  });

  const orders = await copyTradeForFollowers({
    traderWallet: trader.wallet,
    coin: input.coin,
    side: input.side,
    price,
    quality,
    fractionSold,
    signalId: signal._id,
  });

  return { duplicate: false as const, trader, signal, orders };
};
