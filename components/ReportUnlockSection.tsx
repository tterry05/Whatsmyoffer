import Link from "next/link";
import { ArrowRight, Check, Sparkles } from "lucide-react";

const included = [
  "Full adjusted-value breakdown for every offer",
  "Signal summaries, risk flags, and hidden-value callouts",
  "Narrative report — why the leader wins and what you'd leave behind",
  "Negotiation module with audience-specific email drafts",
  "All AI export scenarios unlocked",
];

const roiPoints = [
  { stat: "$34k", label: "avg. spread users uncover" },
  { stat: "$10", label: "per month" },
  { stat: "1 mo", label: "plenty of time to decide" },
];

export function ReportUnlockSection() {
  return (
    <section id="pricing" className="border-t border-white/8 py-20 lg:py-28">
      <div className="relative mx-auto max-w-5xl px-6 lg:px-8">
        <div className="pointer-events-none absolute inset-x-0 -top-24 flex justify-center">
          <div className="h-56 w-56 rounded-full bg-brand-gold/10 blur-3xl" />
        </div>

        <div className="surface relative overflow-hidden rounded-[36px] px-8 py-10 sm:px-12 sm:py-12">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_100%_0%,rgba(217,175,77,0.1),transparent_55%)]" />

          <div className="relative grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
            <div>
              <p className="text-[10px] uppercase tracking-[0.3em] text-brand-gold">Full report unlock</p>
              <h2 className="mt-3 font-display text-3xl tracking-tight text-brand-text sm:text-4xl">
                See the reasoning behind the ranking.
              </h2>
              <p className="mt-4 text-base leading-7 text-white/60">
                The teaser shows you who wins. The full report shows you <em>why</em> — every signal,
                every risk flag, and the negotiation brief to act on it. One month is enough time to
                run your decision; cancel when you&apos;re done.
              </p>

              <ul className="mt-6 space-y-2.5">
                {included.map((item) => (
                  <li key={item} className="flex gap-2.5 text-sm leading-6 text-white/65">
                    <Check className="mt-0.5 size-4 shrink-0 text-brand-teal" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-[28px] border border-brand-gold/20 bg-brand-gold/6 p-7">
              <div className="flex items-baseline gap-2">
                <span className="font-display text-5xl tracking-tight text-brand-gold">$10</span>
                <span className="text-sm text-white/50">/ month</span>
              </div>
              <p className="mt-2 text-sm text-white/55">
                Monthly access while you&apos;re in an active offer decision. Cancel anytime from settings.
              </p>

              <div className="mt-6 grid grid-cols-3 gap-3 border-t border-white/10 pt-6">
                {roiPoints.map((point) => (
                  <div key={point.label}>
                    <p className="font-display text-lg tracking-tight text-brand-teal">{point.stat}</p>
                    <p className="mt-0.5 text-[9px] leading-3.5 text-white/42">{point.label}</p>
                  </div>
                ))}
              </div>

              <p className="mt-5 text-[11px] italic leading-5 text-white/42">
                Users routinely find $10k–$50k in value they would have left on the table.
                A month of full access costs less than most signing-bonus rounding errors.
              </p>

              <Link
                href="#waitlist"
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand-gold px-6 py-3 text-sm font-semibold text-brand-ink transition-all hover:bg-brand-gold-soft"
              >
                <Sparkles className="size-4" />
                Join early access
                <ArrowRight className="size-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
