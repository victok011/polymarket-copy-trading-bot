// services/traderAnalytics.ts
// Turns a raw leader trade into a performance profile: average-cost PnL,
// win rate, ROI and a 0-100 score used for ranking and signal quality.
import Trader from "../models/Trader";
import TraderTrade from "../models/TraderTrade";
import TraderPosition from "../models/TraderPosition";

export type TradeSide = "buy" | "sell";

export interface LeaderTradeInput {
  wallet: string;
  coin: string;
  side: TradeSide;
  tokenAmount: number;
  lamportAmount: number;
  tx: string;
  tradedAt?: Date;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const startOfDay = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

/**
 * Score = profitability (45%) + win rate (30%) + activity (15%) + sample size (10%).
 * ROI is the strongest signal: a trader who keeps their gains ranks above one who
 * merely trades a lot.
 */
const scoreTrader = (trader: any) => {
  const closed = trader.wins + trader.losses;
  trader.winRate = closed > 0 ? (trader.wins / closed) * 100 : 0;
  trader.roi =
    trader.volumeLamports > 0
      ? (trader.realizedPnlLamports / trader.volumeLamports) * 100
      : 0;

  const roiComponent = clamp(50 + trader.roi, 0, 100);
  const activityComponent = clamp((trader.trades / 40) * 100, 0, 100);
  const sampleComponent = clamp((closed / 8) * 100, 0, 100);

  trader.score = Math.round(
    0.45 * roiComponent +
      0.3 * trader.winRate +
      0.15 * activityComponent +
      0.1 * sampleComponent
  );
};

export interface AppliedTrade {
  trader: any;
  price: number;
  fractionSold: number;
  realizedPnlLamports: number;
  tradedAt: Date;
}

/**
 * Records a leader trade and updates their profile.
 * Returns null when the trade was already ingested or is not usable.
 */
export const applyLeaderTrade = async (
  input: LeaderTradeInput
): Promise<AppliedTrade | null> => {
  const tokenAmount = Number(input.tokenAmount);
  const lamportAmount = Number(input.lamportAmount);

  if (!input.wallet || !input.coin || !input.tx) return null;
  if (!Number.isFinite(tokenAmount) || !Number.isFinite(lamportAmount)) return null;
  if (tokenAmount <= 0 || lamportAmount <= 0) return null;

  const tradedAt = input.tradedAt ?? new Date();
  const price = lamportAmount / tokenAmount;

  try {
    await TraderTrade.create({
      traderWallet: input.wallet,
      coin: input.coin,
      side: input.side,
      tokenAmount,
      lamportAmount,
      price,
      tx: input.tx,
      tradedAt,
    });
  } catch (error: any) {
    if (error?.code === 11000) return null;
    throw error;
  }

  const trader = await Trader.findOneAndUpdate(
    { wallet: input.wallet },
    {
      $setOnInsert: { firstTradeAt: tradedAt },
      $inc: {
        trades: 1,
        buys: input.side === "buy" ? 1 : 0,
        sells: input.side === "sell" ? 1 : 0,
        volumeLamports: lamportAmount,
      },
      $max: { lastTradeAt: tradedAt },
    },
    { new: true, upsert: true }
  );

  let fractionSold = 1;
  let realizedPnlLamports = 0;

  if (input.side === "buy") {
    await TraderPosition.findOneAndUpdate(
      { wallet: input.wallet, coin: input.coin },
      {
        $inc: { tokenAmount, costLamports: lamportAmount },
        $setOnInsert: { openedAt: tradedAt },
      },
      { upsert: true }
    );
  } else {
    const position = await TraderPosition.findOne({
      wallet: input.wallet,
      coin: input.coin,
    });

    if (position && position.tokenAmount > 0) {
      const soldTokens = Math.min(tokenAmount, position.tokenAmount);
      const costBasis = (position.costLamports / position.tokenAmount) * soldTokens;

      realizedPnlLamports = lamportAmount - costBasis;
      fractionSold = soldTokens / position.tokenAmount;

      position.tokenAmount -= soldTokens;
      position.costLamports = Math.max(0, position.costLamports - costBasis);

      if (position.tokenAmount <= 1e-9) {
        await TraderPosition.deleteOne({ _id: position._id });
      } else {
        await position.save();
      }

      trader.wins += realizedPnlLamports > 0 ? 1 : 0;
      trader.losses += realizedPnlLamports < 0 ? 1 : 0;
      trader.realizedPnlLamports += realizedPnlLamports;
    }
  }

  const firstDay = startOfDay(trader.firstTradeAt ?? tradedAt);
  trader.activeDays = Math.max(
    1,
    Math.round((startOfDay(tradedAt) - firstDay) / 86_400_000) + 1
  );

  scoreTrader(trader);
  await trader.save();

  return { trader, price, fractionSold, realizedPnlLamports, tradedAt };
};
