// routes/copyTrade.ts
// Copy-trading API: the trader database, the signal feed, the user's paper
// wallet, their copies, and the audit trail of what the engine did.
import express from "express";
import { PublicKey } from "@solana/web3.js";
import Trader from "../models/Trader";
import TraderTrade from "../models/TraderTrade";
import Signal from "../models/Signal";
import CopyWallet from "../models/CopyWallet";
import CopySubscription from "../models/CopySubscription";
import CopyOrder from "../models/CopyOrder";
import { processLeaderTrade } from "../services/copyTrade";
import { scanPlatformTrades } from "../services/traderDiscovery";

const LAMPORTS_PER_SOL = 1_000_000_000;
const MAX_PAPER_DEPOSIT_SOL = 100_000;

const router = express.Router();

const sol = (lamports: number) =>
  Number(((lamports ?? 0) / LAMPORTS_PER_SOL).toFixed(6));
const round2 = (value: number) => Math.round((value ?? 0) * 100) / 100;
const isSolanaWallet = (value: unknown): value is string => {
  if (typeof value !== "string" || value.length < 32) return false;
  try {
    new PublicKey(value);
    return true;
  } catch {
    return false;
  }
};

const shapeTrader = (trader: any) => ({
  wallet: trader.wallet,
  score: trader.score ?? 0,
  winRate: round2(trader.winRate),
  roi: round2(trader.roi),
  trades: trader.trades ?? 0,
  buys: trader.buys ?? 0,
  sells: trader.sells ?? 0,
  volumeSol: sol(trader.volumeLamports),
  pnlSol: sol(trader.realizedPnlLamports),
  activeDays: trader.activeDays ?? 1,
  firstTradeAt: trader.firstTradeAt ?? null,
  lastTradeAt: trader.lastTradeAt ?? null,
});

const shapeSignal = (signal: any) => ({
  _id: signal._id,
  traderWallet: signal.traderWallet,
  coin: signal.coin,
  side: signal.side,
  quality: signal.quality,
  reason: signal.reason,
  amountSol: sol(signal.lamportAmount),
  price: signal.price,
  createdAt: signal.createdAt,
});

const shapeOrder = (order: any) => ({
  _id: order._id,
  coin: order.coin,
  traderWallet: order.traderWallet,
  side: order.side,
  status: order.status,
  amountSol: sol(order.lamportAmount),
  price: order.price,
  quality: order.quality,
  reason: order.reason,
  mode: order.mode,
  createdAt: order.createdAt,
});

// @route   GET /copytrade/traders/export.csv
// @desc    The spotted-trader database as a CSV download
router.get("/traders/export.csv", async (_req, res) => {
  try {
    const traders = await Trader.find({ trades: { $gt: 0 } })
      .sort({ score: -1 })
      .lean();

    const header =
      "wallet,score,win_rate_pct,roi_pct,trades,buys,sells,volume_sol,pnl_sol,active_days,last_trade_at";
    const rows = traders.map((trader: any) => {
      const shaped = shapeTrader(trader);
      return [
        shaped.wallet,
        shaped.score,
        shaped.winRate,
        shaped.roi,
        shaped.trades,
        shaped.buys,
        shaped.sells,
        shaped.volumeSol,
        shaped.pnlSol,
        shaped.activeDays,
        shaped.lastTradeAt ? new Date(shaped.lastTradeAt).toISOString() : "",
      ].join(",");
    });

    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", 'attachment; filename="top-traders.csv"');
    return res.send([header, ...rows].join("\n"));
  } catch (error: any) {
    return res.status(500).json({ error: error?.message ?? "Export failed" });
  }
});

// @route   GET /copytrade/traders
// @desc    Leaderboard of the most profitable / most active traders
router.get("/traders", async (req, res) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 25, 100);
    const minTrades = Math.max(Number(req.query.minTrades) || 1, 1);
    const sortBy = String(req.query.sort ?? "score");

    const sorts: Record<string, any> = {
      score: { score: -1, lastTradeAt: -1 },
      pnl: { realizedPnlLamports: -1 },
      volume: { volumeLamports: -1 },
      trades: { trades: -1 },
      recent: { lastTradeAt: -1 },
    };

    const traders = await Trader.find({ trades: { $gte: minTrades } })
      .sort(sorts[sortBy] ?? sorts.score)
      .limit(limit)
      .lean();

    return res.status(200).send(traders.map(shapeTrader));
  } catch (error: any) {
    return res.status(500).json({ error: error?.message ?? "Could not load traders" });
  }
});

// @route   GET /copytrade/traders/:wallet
// @desc    One trader's profile and recent trades
router.get("/traders/:wallet", async (req, res) => {
  try {
    const trader = await Trader.findOne({ wallet: req.params.wallet }).lean();
    if (!trader) return res.status(404).json({ error: "Trader not found" });

    const trades = await TraderTrade.find({ traderWallet: req.params.wallet })
      .sort({ tradedAt: -1 })
      .limit(20)
      .lean();

    return res.status(200).send({
      ...shapeTrader(trader),
      recentTrades: trades.map((trade: any) => ({
        coin: trade.coin,
        side: trade.side,
        tokenAmount: trade.tokenAmount,
        amountSol: sol(trade.lamportAmount),
        price: trade.price,
        tradedAt: trade.tradedAt,
      })),
    });
  } catch (error: any) {
    return res.status(500).json({ error: error?.message ?? "Could not load trader" });
  }
});

// @route   GET /copytrade/signals
// @desc    Latest signals from the traders the bot is watching
router.get("/signals", async (req, res) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 15, 100);
    const minQuality = Number(req.query.minQuality) || 0;

    const signals = await Signal.find({ quality: { $gte: minQuality } })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    return res.status(200).send(signals.map(shapeSignal));
  } catch (error: any) {
    return res.status(500).json({ error: error?.message ?? "Could not load signals" });
  }
});

// @route   POST /copytrade/scan
// @desc    Run trader discovery over the platform's trade ledger now
router.post("/scan", async (req, res) => {
  try {
    const lookbackDays = Math.min(Number(req.body?.lookbackDays) || 7, 90);
    const result = await scanPlatformTrades({ lookbackDays });
    return res.status(200).send(result);
  } catch (error: any) {
    return res.status(500).json({ error: error?.message ?? "Scan failed" });
  }
});

// @route   POST /copytrade/ingest
// @desc    Hook for the swap listener: one leader trade in, signal + copies out
router.post("/ingest", async (req, res) => {
  try {
    const { wallet, coin, side, tokenAmount, lamportAmount, tx, tradedAt } =
      req.body ?? {};

    if (!wallet || !coin || !tx || !["buy", "sell"].includes(side)) {
      return res.status(400).json({ error: "wallet, coin, side and tx are required" });
    }

    const result = await processLeaderTrade({
      wallet,
      coin,
      side,
      tokenAmount: Number(tokenAmount),
      lamportAmount: Number(lamportAmount),
      tx,
      tradedAt: tradedAt ? new Date(tradedAt) : undefined,
    });

    if (result.duplicate) {
      return res.status(200).send({ duplicate: true });
    }

    return res.status(201).send({
      duplicate: false,
      signal: shapeSignal(result.signal),
      copiedOrders: result.orders.length,
    });
  } catch (error: any) {
    return res.status(500).json({ error: error?.message ?? "Ingest failed" });
  }
});

// @route   GET /copytrade/wallet/:userWallet
// @desc    The user's copy-trading balance
router.get("/wallet/:userWallet", async (req, res) => {
  try {
    const wallet: any = await CopyWallet.findOne({
      userWallet: req.params.userWallet,
    }).lean();
    return res.status(200).send({
      userWallet: req.params.userWallet,
      balanceSol: sol(wallet?.balanceLamports ?? 0),
      depositedSol: sol(wallet?.depositedLamports ?? 0),
      mode: wallet?.mode ?? "paper",
    });
  } catch (error: any) {
    return res.status(500).json({ error: error?.message ?? "Could not load wallet" });
  }
});

// @route   POST /copytrade/wallet/deposit
// @desc    Fund the paper copy wallet
router.post("/wallet/deposit", async (req, res) => {
  try {
    const { userWallet, amountSol } = req.body ?? {};
    const amount = Number(amountSol);

    if (!isSolanaWallet(userWallet)) {
      return res.status(400).json({ error: "A valid Solana wallet address is required" });
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({ error: "Deposit amount must be greater than 0" });
    }
    if (amount > MAX_PAPER_DEPOSIT_SOL) {
      return res.status(400).json({ error: `Paper deposits are capped at ${MAX_PAPER_DEPOSIT_SOL} SOL` });
    }

    const lamports = Math.round(amount * LAMPORTS_PER_SOL);
    const wallet: any = await CopyWallet.findOneAndUpdate(
      { userWallet },
      { $inc: { balanceLamports: lamports, depositedLamports: lamports } },
      { new: true, upsert: true }
    );

    return res.status(200).send({
      userWallet,
      balanceSol: sol(wallet.balanceLamports),
      depositedSol: sol(wallet.depositedLamports),
      mode: wallet.mode,
    });
  } catch (error: any) {
    return res.status(500).json({ error: error?.message ?? "Deposit failed" });
  }
});

// @route   GET /copytrade/subscriptions/:userWallet
// @desc    The traders this user is copying
router.get("/subscriptions/:userWallet", async (req, res) => {
  try {
    const subscriptions = await CopySubscription.find({
      userWallet: req.params.userWallet,
      status: "active",
    })
      .sort({ createdAt: -1 })
      .lean();

    const wallets = subscriptions.map((item: any) => item.traderWallet);
    const traders = await Trader.find({ wallet: { $in: wallets } }).lean();
    const traderByWallet = new Map(traders.map((trader: any) => [trader.wallet, trader]));

    return res.status(200).send(
      subscriptions.map((subscription: any) => ({
        _id: subscription._id,
        traderWallet: subscription.traderWallet,
        trader: traderByWallet.has(subscription.traderWallet)
          ? shapeTrader(traderByWallet.get(subscription.traderWallet))
          : null,
        allocationSol: sol(subscription.allocationLamports),
        maxPerTradeSol: sol(subscription.maxPerTradeLamports),
        minQuality: subscription.minQuality,
        copySells: subscription.copySells,
        realizedPnlSol: sol(subscription.realizedPnlLamports),
        copiedBuys: subscription.copiedBuys,
        copiedSells: subscription.copiedSells,
        skipped: subscription.skipped,
        createdAt: subscription.createdAt,
      }))
    );
  } catch (error: any) {
    return res.status(500).json({ error: error?.message ?? "Could not load copies" });
  }
});

// @route   POST /copytrade/subscribe
// @desc    Start copying a trader with the user's own sizing and quality rules
router.post("/subscribe", async (req, res) => {
  try {
    const { userWallet, traderWallet, allocationSol, maxPerTradeSol, minQuality, copySells } =
      req.body ?? {};

    if (!isSolanaWallet(userWallet)) {
      return res.status(400).json({ error: "A valid Solana wallet address is required" });
    }
    if (!traderWallet || userWallet === traderWallet) {
      return res.status(400).json({ error: "Choose a trader other than yourself" });
    }

    const trader = await Trader.findOne({ wallet: traderWallet }).lean();
    if (!trader) {
      return res.status(404).json({ error: "That trader is not in the database yet" });
    }

    const allocation = Number(allocationSol);
    const maxPerTrade = Number(maxPerTradeSol);
    const parsedQuality = Number(minQuality);
    const quality = Number.isFinite(parsedQuality)
      ? Math.min(100, Math.max(0, parsedQuality))
      : 55;

    if (!Number.isFinite(allocation) || allocation <= 0) {
      return res.status(400).json({ error: "Allocation must be greater than 0" });
    }
    if (!Number.isFinite(maxPerTrade) || maxPerTrade <= 0) {
      return res.status(400).json({ error: "Max per trade must be greater than 0" });
    }
    if (maxPerTrade > allocation) {
      return res.status(400).json({ error: "Max per trade cannot exceed the allocation" });
    }

    const subscription = await CopySubscription.findOneAndUpdate(
      { userWallet, traderWallet },
      {
        $set: {
          allocationLamports: Math.round(allocation * LAMPORTS_PER_SOL),
          maxPerTradeLamports: Math.round(maxPerTrade * LAMPORTS_PER_SOL),
          minQuality: quality,
          copySells: copySells !== false,
          status: "active",
        },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    return res.status(201).send({ _id: subscription._id });
  } catch (error: any) {
    return res.status(500).json({ error: error?.message ?? "Could not start copying" });
  }
});

// @route   DELETE /copytrade/subscribe/:id
// @desc    Stop copying a trader
router.delete("/subscribe/:id", async (req, res) => {
  try {
    const subscription = await CopySubscription.findByIdAndUpdate(
      req.params.id,
      { $set: { status: "stopped" } },
      { new: true }
    );
    if (!subscription) return res.status(404).json({ error: "Copy not found" });
    return res.status(200).send({ stopped: true });
  } catch (error: any) {
    return res.status(500).json({ error: error?.message ?? "Could not stop copying" });
  }
});

// @route   GET /copytrade/orders/:userWallet
// @desc    Audit trail: what the engine filled, skipped and why
router.get("/orders/:userWallet", async (req, res) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 25, 100);
    const orders = await CopyOrder.find({ userWallet: req.params.userWallet })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    return res.status(200).send(orders.map(shapeOrder));
  } catch (error: any) {
    return res.status(500).json({ error: error?.message ?? "Could not load orders" });
  }
});

export default router;
