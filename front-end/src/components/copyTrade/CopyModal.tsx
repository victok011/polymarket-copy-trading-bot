"use client";
import { useState } from "react";
import { errorAlert, successAlert } from "@/components/others/ToastGroup";
import { shortWallet } from "@/utils/copyTrade";
import type { TraderRow } from "@/utils/copyTrade";

interface CopyModalProps {
  trader: TraderRow;
  onClose: () => void;
  onSubmit: (payload: {
    traderWallet: string;
    allocationSol: number;
    maxPerTradeSol: number;
    minQuality: number;
    copySells: boolean;
  }) => Promise<void>;
}

const QUALITY_OPTIONS = [
  { value: 0, label: "Copy every call" },
  { value: 40, label: "Skip the weakest calls" },
  { value: 55, label: "Balanced (recommended)" },
  { value: 70, label: "Only strong signals" },
  { value: 85, label: "Only the best signals" },
];

export default function CopyModal({ trader, onClose, onSubmit }: CopyModalProps) {
  const [allocation, setAllocation] = useState("1");
  const [maxPerTrade, setMaxPerTrade] = useState("0.2");
  const [minQuality, setMinQuality] = useState(55);
  const [copySells, setCopySells] = useState(true);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const allocationSol = Number(allocation);
    const maxPerTradeSol = Number(maxPerTrade);

    if (!Number.isFinite(allocationSol) || allocationSol <= 0) {
      errorAlert("Enter how much you want to allocate");
      return;
    }
    if (!Number.isFinite(maxPerTradeSol) || maxPerTradeSol <= 0) {
      errorAlert("Enter a max amount per trade");
      return;
    }
    if (maxPerTradeSol > allocationSol) {
      errorAlert("Max per trade cannot exceed your allocation");
      return;
    }

    setBusy(true);
    try {
      await onSubmit({
        traderWallet: trader.wallet,
        allocationSol,
        maxPerTradeSol,
        minQuality,
        copySells,
      });
      successAlert(`Now copying ${shortWallet(trader.wallet)}`);
      onClose();
    } catch (error: any) {
      errorAlert(error?.message ?? "Could not start copying");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-md rounded-xl border border-white/10 bg-[#0D1524] p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-white">Copy this trader</h2>
            <p className="font-mono text-xs text-white/50">{trader.wallet}</p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-white/50 hover:bg-white/5 hover:text-white"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 rounded-lg border border-white/5 bg-[#0b192f] p-3 text-center">
          <div>
            <p className="text-[10px] uppercase tracking-widest text-white/35">Score</p>
            <p className="text-lg font-bold text-[#64ffda]">{trader.score}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-widest text-white/35">Win rate</p>
            <p className="text-lg font-bold text-white">{trader.winRate}%</p>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-3">
          <div>
            <label className="text-xs font-semibold uppercase tracking-widest text-white/40">
              Allocation (SOL)
            </label>
            <input
              type="number"
              min="0"
              step="0.1"
              value={allocation}
              onChange={(event) => setAllocation(event.target.value)}
              className="mt-1 w-full rounded-lg border border-white/10 bg-[#0b192f] px-3 py-2 text-sm text-white outline-none focus:border-[#64ffda]/60"
            />
          </div>

          <div>
            <label className="text-xs font-semibold uppercase tracking-widest text-white/40">
              Max per trade (SOL)
            </label>
            <input
              type="number"
              min="0"
              step="0.05"
              value={maxPerTrade}
              onChange={(event) => setMaxPerTrade(event.target.value)}
              className="mt-1 w-full rounded-lg border border-white/10 bg-[#0b192f] px-3 py-2 text-sm text-white outline-none focus:border-[#64ffda]/60"
            />
          </div>

          <div>
            <label className="text-xs font-semibold uppercase tracking-widest text-white/40">
              Signal filter
            </label>
            <select
              value={minQuality}
              onChange={(event) => setMinQuality(Number(event.target.value))}
              className="mt-1 w-full rounded-lg border border-white/10 bg-[#0b192f] px-3 py-2 text-sm text-white outline-none focus:border-[#64ffda]/60"
            >
              {QUALITY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-white/40">
              Calls scoring below {minQuality} are logged but not copied.
            </p>
          </div>

          <label className="flex items-center gap-2 text-sm text-white/70">
            <input
              type="checkbox"
              checked={copySells}
              onChange={(event) => setCopySells(event.target.checked)}
              className="h-4 w-4 accent-[#64ffda]"
            />
            Also copy their sells
          </label>

          <p className="rounded-lg border border-[#64ffda]/20 bg-[#64ffda]/5 px-3 py-2 text-xs leading-relaxed text-[#64ffda]/90">
            Paper mode: copies are simulated against your copy balance so you can
            judge the strategy before any real funds are used.
          </p>

          <button
            onClick={submit}
            disabled={busy}
            className="mt-1 rounded-lg bg-[#64ffda] px-4 py-2.5 text-sm font-bold text-[#0b192f] transition-opacity hover:opacity-90 disabled:opacity-40"
          >
            {busy ? "Starting..." : "Start copying"}
          </button>
        </div>
      </div>
    </div>
  );
}
