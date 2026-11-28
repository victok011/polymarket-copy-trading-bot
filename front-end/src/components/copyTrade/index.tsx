"use client";
import { useCallback, useEffect, useState } from "react";
import { errorAlert, successAlert } from "@/components/others/ToastGroup";
import {
  copyTradeApi,
  type OrderRow,
  type SignalRow,
  type SubscriptionRow,
  type TraderRow,
  type WalletInfo,
} from "@/utils/copyTrade";
import AccountBar from "./AccountBar";
import CopyModal from "./CopyModal";
import MyCopies from "./MyCopies";
import SignalFeed from "./SignalFeed";
import TraderTable from "./TraderTable";

const STORAGE_KEY = "copytrade.wallet";
const POLL_MS = 10_000;

export default function CopyTrading() {
  const [walletAddress, setWalletAddress] = useState("");
  const [traders, setTraders] = useState<TraderRow[]>([]);
  const [signals, setSignals] = useState<SignalRow[]>([]);
  const [wallet, setWallet] = useState<WalletInfo | null>(null);
  const [subscriptions, setSubscriptions] = useState<SubscriptionRow[]>([]);
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [selected, setSelected] = useState<TraderRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setWalletAddress(localStorage.getItem(STORAGE_KEY) ?? "");
  }, []);

  const loadPublic = useCallback(async () => {
    const [traderList, signalList] = await Promise.all([
      copyTradeApi.traders(25),
      copyTradeApi.signals(15),
    ]);
    setTraders(traderList);
    setSignals(signalList);
  }, []);

  const loadAccount = useCallback(async (address: string) => {
    if (!address) {
      setWallet(null);
      setSubscriptions([]);
      setOrders([]);
      return;
    }
    const [walletInfo, subs, recentOrders] = await Promise.all([
      copyTradeApi.wallet(address),
      copyTradeApi.subscriptions(address),
      copyTradeApi.orders(address),
    ]);
    setWallet(walletInfo);
    setSubscriptions(subs);
    setOrders(recentOrders);
  }, []);

  const refresh = useCallback(async () => {
    try {
      setError("");
      await Promise.all([loadPublic(), loadAccount(walletAddress)]);
    } catch (loadError: any) {
      setError(loadError?.message ?? "Could not reach the copy-trading service");
    } finally {
      setLoading(false);
    }
  }, [loadAccount, loadPublic, walletAddress]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Keep the feed live: new signals and mirrored orders arrive without a reload.
  useEffect(() => {
    const timer = setInterval(() => {
      loadPublic().catch(() => undefined);
      if (walletAddress) loadAccount(walletAddress).catch(() => undefined);
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [loadAccount, loadPublic, walletAddress]);

  const handleWalletChange = (value: string) => {
    setWalletAddress(value);
    localStorage.setItem(STORAGE_KEY, value);
  };

  const handleDeposit = async (amountSol: number) => {
    await copyTradeApi.deposit(walletAddress, amountSol);
    await loadAccount(walletAddress);
  };

  const handleScan = async () => {
    setScanning(true);
    try {
      const result = await copyTradeApi.scan();
      await loadPublic();
      successAlert(
        `Scanned ${result.scanned} trades, ${result.ingested} new ones recorded`
      );
    } catch (scanError: any) {
      errorAlert(scanError?.message ?? "Scan failed");
    } finally {
      setScanning(false);
    }
  };

  const handleCopy = (trader: TraderRow) => {
    if (!walletAddress) {
      errorAlert("Add your wallet address first");
      return;
    }
    setSelected(trader);
  };

  const handleSubscribe = async (payload: {
    traderWallet: string;
    allocationSol: number;
    maxPerTradeSol: number;
    minQuality: number;
    copySells: boolean;
  }) => {
    await copyTradeApi.subscribe({ ...payload, userWallet: walletAddress });
    await loadAccount(walletAddress);
  };

  const handleStop = async (id: string) => {
    try {
      await copyTradeApi.stop(id);
      await loadAccount(walletAddress);
      successAlert("Stopped copying that trader");
    } catch (stopError: any) {
      errorAlert(stopError?.message ?? "Could not stop copying");
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">Copy Trading</h1>
          <p className="text-sm text-white/50">
            The bot ranks profitable, active traders and mirrors the calls you choose.
          </p>
        </div>
        <span className="rounded-full border border-[#64ffda]/40 bg-[#64ffda]/10 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-[#64ffda]">
          Paper trading
        </span>
      </div>

      {error && (
        <p className="rounded-lg border border-rose-400/30 bg-rose-400/10 px-4 py-2 text-sm text-rose-200">
          {error}
        </p>
      )}

      <AccountBar
        walletAddress={walletAddress}
        onWalletChange={handleWalletChange}
        wallet={wallet}
        onDeposit={handleDeposit}
      />

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <TraderTable
          traders={traders}
          loading={loading}
          scanning={scanning}
          onCopy={handleCopy}
          onScan={handleScan}
        />
        <SignalFeed signals={signals} loading={loading} />
      </div>

      <MyCopies
        subscriptions={subscriptions}
        orders={orders}
        hasWallet={Boolean(walletAddress)}
        onStop={handleStop}
      />

      {selected && (
        <CopyModal
          trader={selected}
          onClose={() => setSelected(null)}
          onSubmit={handleSubscribe}
        />
      )}
    </div>
  );
}
