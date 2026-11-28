// services/signalQuality.ts
// Decides whether a leader's call is worth copying. Exits are never filtered -
// getting out is risk management - but entries are scored on the trader's record,
// their conviction (size versus their own average) and the coin's momentum.
import TraderTrade from "../models/TraderTrade";
import type { LeaderTradeInput } from "./traderAnalytics";

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

export interface SignalQuality {
  quality: number;
  reason: string;
}

export const evaluateSignalQuality = async (
  trader: any,
  trade: LeaderTradeInput & { price: number }
): Promise<SignalQuality> => {
  if (trade.side === "sell") {
    return {
      quality: Math.round(clamp(trader.score, 0, 100)),
      reason: "Exit signal - mirroring the leader's sell",
    };
  }

  const averageSize =
    trader.trades > 0 ? trader.volumeLamports / trader.trades : trade.lamportAmount;
  const conviction =
    averageSize > 0 ? clamp(trade.lamportAmount / averageSize, 0.4, 1.6) : 1;

  const previousBuys = await TraderTrade.find({
    traderWallet: trade.wallet,
    coin: trade.coin,
    side: "buy",
  })
    .sort({ tradedAt: -1 })
    .skip(1)
    .limit(5)
    .select("price")
    .lean();

  const averagePrice =
    previousBuys.length > 0
      ? previousBuys.reduce((sum, item: any) => sum + item.price, 0) /
        previousBuys.length
      : 0;

  const momentum =
    averagePrice > 0 ? clamp((trade.price - averagePrice) / averagePrice, -0.5, 0.5) : 0;

  const convictionComponent = ((conviction - 0.4) / 1.2) * 100;
  const momentumComponent = (momentum + 0.5) * 100;

  const quality = Math.round(
    clamp(
      0.6 * trader.score + 0.25 * convictionComponent + 0.15 * momentumComponent,
      0,
      100
    )
  );

  const parts = [
    `Trader score ${Math.round(trader.score)}`,
    `${conviction.toFixed(2)}x their average size`,
  ];
  if (averagePrice > 0) {
    const change = Math.round(momentum * 100);
    parts.push(change >= 0 ? `price +${change}% since their last buys` : `price ${change}% since their last buys`);
  }

  return { quality, reason: parts.join(" - ") };
};
