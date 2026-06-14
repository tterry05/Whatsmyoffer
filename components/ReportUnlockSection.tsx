import Link from "next/link";
import { ArrowRight, Check, Sparkles } from "lucide-react";
import {
  DECISION_PASS_DURATION_DAYS,
  DECISION_PASS_PRICE_CENTS,
  DECISION_PASS_REPORT_LIMIT,
  DECISION_PASS_STANDARD_PRICE_CENTS,
  formatUsdFromCents,
} from "@/lib/billing/pricing";

const included = [
  "Full adjusted-value breakdown for every offer",
  "Signal summaries, risk flags, and hidden-value callouts",
  "Narrative report — why the leader wins and what you'd leave behind",
  "Negotiation module with audience-specific email drafts",
  "All AI export scenarios unlocked",
];

const launchPrice = formatUsdFromCents(DECISION_PASS_PRICE_CENTS);
const standardPrice = formatUsdFromCents(DECISION_PASS_STANDARD_PRICE_CENTS);

const roiPoints = [
  { stat: "$34k", label: "avg. spread users uncover" },
  { stat: launchPrice, label: "launch Decision Pass" },
  { stat: `${DECISION_PASS_DURATION_DAYS}d`, label: "access window" },
];

export function ReportUnlockSection({
  entryHref,
  entryLabel,
}: {
  entryHref: string;
  entryLabel: string;
}) {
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
                every risk flag, and the negotiation brief to act on it. Your Decision Pass includes{" "}
                {DECISION_PASS_REPORT_LIMIT} full report runs over {DECISION_PASS_DURATION_DAYS} days.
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
              <p className="text-[10px] uppercase tracking-[0.24em] text-brand-gold/80">50% launch discount</p>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="font-display text-5xl tracking-tight text-brand-gold">{launchPrice}</span>
                <span className="text-sm text-white/40 line-through">{standardPrice}</span>
              </div>
              <p className="mt-2 text-sm text-white/55">
                One-time Decision Pass · {DECISION_PASS_REPORT_LIMIT} full reports ·{" "}
                {DECISION_PASS_DURATION_DAYS}-day access window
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
                A Decision Pass costs less than most signing-bonus rounding errors.
              </p>

              <Link
                href={entryHref}
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand-gold px-6 py-3 text-sm font-semibold text-brand-ink transition-all hover:bg-brand-gold-soft"
              >
                <Sparkles className="size-4" />
                {entryLabel}
                <ArrowRight className="size-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
