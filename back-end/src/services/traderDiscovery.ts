// services/traderDiscovery.ts
// Finds the traders worth copying: replays the platform's own trade ledger
// (CoinStatus.record, written by the swap listener) and feeds every wallet's
// trades through the analytics + copy pipeline.
//
// swapDirection 0 = buy, 1 = sell for this program. If a restored listener uses
// the opposite mapping, flip SELL_DIRECTION and re-run the scan.
import CoinStatus from "../models/CoinsStatus";
// Registered so CoinStatus.populate("record.holder") can resolve the ref.
import "../models/User";
import { processLeaderTrade } from "./copyTrade";

export const SELL_DIRECTION = 1;

interface LedgerEntry {
  wallet: string;
  coin: string;
  side: "buy" | "sell";
  tokenAmount: number;
  lamportAmount: number;
  tx: string;
  tradedAt: Date;
}

export const scanPlatformTrades = async ({ lookbackDays = 7 } = {}) => {
  const since = new Date(Date.now() - lookbackDays * 24 * 60 * 60 * 1000);

  const statuses = await CoinStatus.find({ "record.time": { $gte: since } }).populate(
    "record.holder"
  );

  const entries: LedgerEntry[] = [];

  for (const status of statuses) {
    for (const record of status.record as any[]) {
      if (!record || !record.time || record.time < since) continue;

      const holder = record.holder;
      const wallet: string =
        holder?.wallet || (holder?._id ? `user:${holder._id}` : "");
      if (!wallet) continue;

      entries.push({
        wallet,
        coin: String(status.coinId),
        side: record.swapDirection === SELL_DIRECTION ? "sell" : "buy",
        tokenAmount: Number(record.tokenAmount),
        lamportAmount: Number(record.lamportAmount),
        tx: String(record.tx),
        tradedAt: new Date(record.time),
      });
    }
  }

  entries.sort((a, b) => a.tradedAt.getTime() - b.tradedAt.getTime());

  let ingested = 0;
  for (const entry of entries) {
    const result = await processLeaderTrade(entry);
    if (!result.duplicate) ingested += 1;
  }

  return { scanned: entries.length, ingested };
};
