import { TrendingUp, Eye, Scale, ShieldCheck } from "lucide-react";

const proofPoints = [
  {
    icon: Eye,
    color: "rose",
    headline: "The highest base salary usually isn't the best offer",
    body: "Once taxes, cost of living, and a weak 401k match enter the picture, a $180k New York offer can trail a $165k remote one by $36k+.",
  },
  {
    icon: TrendingUp,
    color: "teal",
    headline: "Remote work changes the math more than most roles",
    body: "No commute, lower state tax, and no COL penalty combine fast. Remote-eligible candidates are often undervaluing their position.",
  },
  {
    icon: Scale,
    color: "gold",
    headline: "Equity vesting schedules are rarely compared correctly",
    body: "Four-year cliffs, one-year vests, and variable RSU prices make equity comparison hard. Adjusted value forces an apples-to-apples read.",
  },
  {
    icon: ShieldCheck,
    color: "teal",
    headline: "Benefits dollar values are invisible until you calculate them",
    body: "A $0 premium health plan and a 6% 401k match are worth $15k+ per year. Most people only notice after they've already accepted.",
  },
];

const colorMap: Record<string, { border: string; icon: string }> = {
  gold: { border: "border-brand-gold/20", icon: "text-brand-gold" },
  teal: { border: "border-brand-teal/20", icon: "text-brand-teal" },
  rose: { border: "border-brand-rose/20", icon: "text-brand-rose" },
};

export function ProofSection() {
  return (
    <section id="why" className="border-t border-white/8 py-16 lg:py-20">
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs uppercase tracking-[0.34em] text-white/42">Why this exists</p>
          <h2 className="mt-3 font-display text-3xl tracking-tight text-brand-text sm:text-4xl">
            Your first read of an offer is almost always wrong.
          </h2>
          <p className="mt-4 text-base leading-7 text-white/60">
            Compensation is designed to look better than it is. Every factor below is deliberately
            left out of the headline number.
          </p>
        </div>

        <div className="mt-12 -mx-6 flex overflow-x-auto gap-4 px-6 pb-6 snap-x snap-mandatory scrollbar-none sm:mx-0 sm:px-0 sm:grid sm:grid-cols-2">
          {proofPoints.map((point) => {
            const { border, icon } = colorMap[point.color];
            const Icon = point.icon;
            return (
              <div
                key={point.headline}
                className={`surface-soft group w-[280px] shrink-0 snap-start sm:w-auto rounded-[24px] border-l-2 p-7 transition-all duration-300 hover:bg-white/[0.06] ${border}`}
              >
                <Icon className={`size-6 ${icon}`} />
                <h3 className="mt-4 font-display text-lg leading-snug tracking-tight text-brand-text">{point.headline}</h3>
                <p className="mt-2 text-sm leading-6 text-white/55">{point.body}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
