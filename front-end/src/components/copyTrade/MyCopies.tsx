"use client";
import { formatSol, shortWallet, timeAgo } from "@/utils/copyTrade";
import type { OrderRow, SubscriptionRow } from "@/utils/copyTrade";

interface MyCopiesProps {
  subscriptions: SubscriptionRow[];
  orders: OrderRow[];
  hasWallet: boolean;
  onStop: (id: string) => Promise<void>;
}

const statusStyles: Record<string, string> = {
  filled: "bg-[#64ffda]/15 text-[#64ffda]",
  skipped: "bg-white/10 text-white/50",
  rejected: "bg-rose-400/15 text-rose-300",
};

export default function MyCopies({
  subscriptions,
  orders,
  hasWallet,
  onStop,
}: MyCopiesProps) {
  return (
    <section className="grid gap-4 lg:grid-cols-2">
      <div className="rounded-xl border border-white/10 bg-[#0D1524]">
        <div className="border-b border-white/10 px-4 py-3">
          <h2 className="text-sm font-bold uppercase tracking-widest text-white">
            My copies
          </h2>
          <p className="text-xs text-white/40">
            Traders you follow and what they have earned you
          </p>
        </div>

        <div className="flex flex-col gap-3 p-3">
          {!hasWallet && (
            <p className="px-2 py-6 text-center text-sm text-white/40">
              Add your wallet address above to see your copies.
            </p>
          )}

          {hasWallet && subscriptions.length === 0 && (
            <p className="px-2 py-6 text-center text-sm text-white/40">
              You are not copying anyone yet. Pick a trader from the leaderboard.
            </p>
          )}

          {subscriptions.map((subscription) => (
            <article
              key={subscription._id}
              className="rounded-xl border border-white/5 bg-[#0b192f] p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-sm text-white">
                    {shortWallet(subscription.traderWallet)}
                  </p>
                  <p className="text-xs text-white/40">
                    {subscription.trader
                      ? `Score ${subscription.trader.score} · win rate ${subscription.trader.winRate}%`
                      : "Trader no longer tracked"}
                  </p>
                </div>
                <button
                  onClick={() => onStop(subscription._id)}
                  className="rounded-lg border border-rose-400/30 px-3 py-1.5 text-xs font-semibold text-rose-300 transition-colors hover:bg-rose-400/10"
                >
                  Stop
                </button>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-3 xs:grid-cols-4">
                <div>
                  <p className="text-[10px] uppercase tracking-widest text-white/35">
                    PnL
                  </p>
                  <p
                    className={`text-sm font-bold ${
                      subscription.realizedPnlSol >= 0
                        ? "text-[#64ffda]"
                        : "text-rose-300"
                    }`}
                  >
                    {formatSol(subscription.realizedPnlSol)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-widest text-white/35">
                    Allocation
                  </p>
                  <p className="text-sm font-semibold text-white">
                    {formatSol(subscription.allocationSol)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-widest text-white/35">
                    Copied
                  </p>
                  <p className="text-sm font-semibold text-white">
                    {subscription.copiedBuys} buy / {subscription.copiedSells} sell
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-widest text-white/35">
                    Skipped
                  </p>
                  <p className="text-sm font-semibold text-white">
                    {subscription.skipped}
                  </p>
                </div>
              </div>

              <p className="mt-2 text-[10px] uppercase tracking-widest text-white/25">
                Max {formatSol(subscription.maxPerTradeSol)} per trade · quality ≥{" "}
                {subscription.minQuality} · sells{" "}
                {subscription.copySells ? "on" : "off"}
              </p>
            </article>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-[#0D1524]">
        <div className="border-b border-white/10 px-4 py-3">
          <h2 className="text-sm font-bold uppercase tracking-widest text-white">
            Copy activity
          </h2>
          <p className="text-xs text-white/40">
            What the bot filled, skipped and why
          </p>
        </div>

        <div className="flex max-h-[420px] flex-col divide-y divide-white/5 overflow-y-auto">
          {!hasWallet && (
            <p className="px-4 py-6 text-center text-sm text-white/40">
              Add your wallet address to see activity.
            </p>
          )}

          {hasWallet && orders.length === 0 && (
            <p className="px-4 py-6 text-center text-sm text-white/40">
              Nothing copied yet.
            </p>
          )}

          {orders.map((order) => (
            <div key={order._id} className="px-4 py-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                      order.side === "buy"
                        ? "bg-[#64ffda]/15 text-[#64ffda]"
                        : "bg-rose-400/15 text-rose-300"
                    }`}
                  >
                    {order.side}
                  </span>
                  <span className="font-mono text-xs text-white/60">
                    {shortWallet(order.coin)}
                  </span>
                </div>
                <span
                  className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                    statusStyles[order.status] ?? "bg-white/10 text-white/50"
                  }`}
                >
                  {order.status}
                </span>
              </div>
              <p className="mt-1 text-sm font-semibold text-white">
                {formatSol(order.amountSol)}
                <span className="ml-2 text-[10px] font-normal uppercase tracking-widest text-white/25">
                  {timeAgo(order.createdAt)}
                </span>
              </p>
              <p className="mt-1 text-xs text-white/45">{order.reason}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
