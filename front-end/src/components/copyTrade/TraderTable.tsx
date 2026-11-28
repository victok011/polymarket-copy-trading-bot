"use client";
import { formatSol, scoreColor, shortWallet, timeAgo } from "@/utils/copyTrade";
import type { TraderRow } from "@/utils/copyTrade";

interface TraderTableProps {
  traders: TraderRow[];
  loading: boolean;
  scanning: boolean;
  onCopy: (trader: TraderRow) => void;
  onScan: () => void;
}

const Stat = ({ label, value }: { label: string; value: string }) => (
  <div>
    <p className="text-[10px] font-semibold uppercase tracking-widest text-white/35">
      {label}
    </p>
    <p className="text-sm font-semibold text-white">{value}</p>
  </div>
);

export default function TraderTable({
  traders,
  loading,
  scanning,
  onCopy,
  onScan,
}: TraderTableProps) {
  return (
    <section className="rounded-xl border border-white/10 bg-[#0D1524]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
        <div>
          <h2 className="text-sm font-bold uppercase tracking-widest text-white">
            Top traders
          </h2>
          <p className="text-xs text-white/40">
            Ranked by profitability, win rate and activity
          </p>
        </div>
        <button
          onClick={onScan}
          disabled={scanning}
          className="rounded-lg border border-[#64ffda]/40 px-3 py-1.5 text-xs font-semibold text-[#64ffda] transition-colors hover:bg-[#64ffda]/10 disabled:opacity-40"
        >
          {scanning ? "Scanning..." : "Scan now"}
        </button>
      </div>

      <div className="flex flex-col gap-3 p-3">
        {loading && (
          <p className="px-2 py-6 text-center text-sm text-white/40">
            Loading traders...
          </p>
        )}

        {!loading && traders.length === 0 && (
          <p className="px-2 py-6 text-center text-sm text-white/40">
            No traders spotted yet. The bot fills this from the platform&apos;s trade
            ledger — hit Scan now.
          </p>
        )}

        {traders.map((trader, index) => (
          <article
            key={trader.wallet}
            className="rounded-xl border border-white/5 bg-[#0b192f] p-4 transition-colors hover:border-[#64ffda]/30"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/5 text-xs font-bold text-white/50">
                  {index + 1}
                </span>
                <div>
                  <p className="font-mono text-sm text-white">
                    {shortWallet(trader.wallet)}
                  </p>
                  <p className="text-xs text-white/40">
                    Last trade {timeAgo(trader.lastTradeAt)} · {trader.activeDays}d
                    active
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`rounded-md border px-2 py-1 text-xs font-bold ${scoreColor(
                    trader.score
                  )}`}
                >
                  Score {trader.score}
                </span>
                <button
                  onClick={() => onCopy(trader)}
                  className="rounded-lg bg-[#64ffda] px-3 py-1.5 text-xs font-bold text-[#0b192f] transition-opacity hover:opacity-90"
                >
                  Copy
                </button>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 xs:grid-cols-3 md:grid-cols-6">
              <Stat label="Win rate" value={`${trader.winRate}%`} />
              <Stat label="ROI" value={`${trader.roi}%`} />
              <Stat
                label="Realized PnL"
                value={formatSol(trader.pnlSol)}
              />
              <Stat label="Trades" value={String(trader.trades)} />
              <Stat label="Volume" value={formatSol(trader.volumeSol)} />
              <Stat
                label="Buys / Sells"
                value={`${trader.buys} / ${trader.sells}`}
              />
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
