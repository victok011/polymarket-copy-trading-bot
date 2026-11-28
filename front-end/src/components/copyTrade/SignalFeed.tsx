"use client";
import { formatSol, scoreColor, shortWallet, timeAgo } from "@/utils/copyTrade";
import type { SignalRow } from "@/utils/copyTrade";

interface SignalFeedProps {
  signals: SignalRow[];
  loading: boolean;
}

export default function SignalFeed({ signals, loading }: SignalFeedProps) {
  return (
    <section className="rounded-xl border border-white/10 bg-[#0D1524]">
      <div className="border-b border-white/10 px-4 py-3">
        <h2 className="text-sm font-bold uppercase tracking-widest text-white">
          Signals
        </h2>
        <p className="text-xs text-white/40">
          Every move from a trader in the database, scored 0-100
        </p>
      </div>

      <div className="flex max-h-[520px] flex-col divide-y divide-white/5 overflow-y-auto">
        {loading && (
          <p className="px-4 py-6 text-center text-sm text-white/40">
            Loading signals...
          </p>
        )}

        {!loading && signals.length === 0 && (
          <p className="px-4 py-6 text-center text-sm text-white/40">
            No signals yet. They appear as soon as a tracked trader trades.
          </p>
        )}

        {signals.map((signal) => (
          <div key={signal._id} className="px-4 py-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                    signal.side === "buy"
                      ? "bg-[#64ffda]/15 text-[#64ffda]"
                      : "bg-rose-400/15 text-rose-300"
                  }`}
                >
                  {signal.side}
                </span>
                <span className="font-mono text-xs text-white/70">
                  {shortWallet(signal.traderWallet)}
                </span>
              </div>
              <span
                className={`rounded border px-1.5 py-0.5 text-[10px] font-bold ${scoreColor(
                  signal.quality
                )}`}
              >
                Q{signal.quality}
              </span>
            </div>
            <p className="mt-1 text-sm font-semibold text-white">
              {formatSol(signal.amountSol)}
              <span className="ml-2 font-mono text-[10px] font-normal text-white/30">
                {shortWallet(signal.coin)}
              </span>
            </p>
            <p className="mt-1 text-xs leading-relaxed text-white/45">
              {signal.reason}
            </p>
            <p className="mt-1 text-[10px] uppercase tracking-widest text-white/25">
              {timeAgo(signal.createdAt)}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
