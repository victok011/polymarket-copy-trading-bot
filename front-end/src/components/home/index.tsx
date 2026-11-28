import Link from "next/link";

const steps = [
  {
    title: "Spot the winners",
    body: "Every trade on the platform is scored per wallet, so profitable and active traders rise to the top on their own.",
  },
  {
    title: "Pick who to follow",
    body: "Review each trader's win rate, ROI and history, then choose the ones you trust with a copy.",
  },
  {
    title: "Mirror the calls",
    body: "Buys and sells are copied with your own sizing and a quality gate, so weak calls are skipped.",
  },
];

export default function HomePage() {
  return (
    <section className="mx-auto flex w-full max-w-[1240px] flex-col gap-10 px-4 py-14">
      <div className="flex flex-col gap-5">
        <span className="w-fit rounded-full border border-[#64ffda]/40 bg-[#64ffda]/10 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-[#64ffda]">
          Copy trading bot
        </span>
        <h1 className="max-w-3xl text-4xl font-bold leading-tight text-white md:text-5xl">
          Copy the traders who actually make money.
        </h1>
        <p className="max-w-2xl text-base leading-relaxed text-white/70">
          The bot watches every wallet trading on the platform, ranks the profitable
          and active ones, and sends you a signal whenever they make a move. Follow a
          trader and their buys and sells are mirrored for you, filtered so only the
          good calls get copied.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/copy-trade"
            className="rounded-lg bg-[#64ffda] px-5 py-3 text-sm font-bold text-[#0b192f] transition-opacity hover:opacity-90"
          >
            See the top traders
          </Link>
          <span className="text-xs text-white/50">
            Paper trading mode — no real funds move yet.
          </span>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {steps.map((step, index) => (
          <div
            key={step.title}
            className="rounded-xl border border-white/10 bg-[#0D1524] p-5"
          >
            <span className="text-xs font-semibold text-[#2b7ee2]">
              0{index + 1}
            </span>
            <h2 className="mt-2 text-lg font-semibold text-white">{step.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-white/60">{step.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
