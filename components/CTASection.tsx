import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  DECISION_PASS_PRICE_CENTS,
  DECISION_PASS_STANDARD_PRICE_CENTS,
  formatUsdFromCents,
} from "@/lib/billing/pricing";

export function CTASection({
  entryHref,
  entryLabel,
  goLive,
}: {
  entryHref: string;
  entryLabel: string;
  goLive: boolean;
}) {
  const launchPrice = formatUsdFromCents(DECISION_PASS_PRICE_CENTS);
  const standardPrice = formatUsdFromCents(DECISION_PASS_STANDARD_PRICE_CENTS);

  return (
    <section id="get-started" className="border-t border-white/8 py-20 lg:py-28">
      <div className="relative mx-auto max-w-2xl px-6 lg:px-8">
        <div className="pointer-events-none absolute inset-x-0 -top-32 flex justify-center">
          <div className="h-64 w-64 rounded-full bg-brand-gold/12 blur-3xl" />
        </div>

        <div className="surface relative overflow-hidden rounded-[32px] px-8 py-12 text-center sm:px-12">
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand-gold/25 to-transparent" />
          </div>

          <p className="text-xs uppercase tracking-[0.34em] text-brand-gold/70">
            Launch pricing · 50% off
          </p>
          <h2 className="mt-5 font-display text-3xl tracking-tight text-brand-text sm:text-4xl">
            Know your number before you sign.
          </h2>
          <p className="mt-4 text-base leading-7 text-white/60">
            {goLive
              ? `Sign in to compare offers, run teaser reports for free, and unlock full decision reports with a ${launchPrice} Decision Pass (${standardPrice} standard).`
              : "Join the waitlist to get early access when workspaces open. Explore guides and city comparisons in the meantime."}
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link
              href={entryHref}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-brand-gold px-7 py-3.5 text-sm font-semibold text-brand-ink transition-all hover:bg-brand-gold-soft"
            >
              {entryLabel}
              <ArrowRight className="size-4" />
            </Link>
            {goLive ? (
              <Link
                href={entryHref}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-white/12 bg-white/4 px-7 py-3.5 text-sm font-semibold text-brand-text transition-all hover:bg-white/8"
              >
                Create account
              </Link>
            ) : null}
          </div>

          <div className="mt-10 grid grid-cols-3 gap-4 border-t border-white/8 pt-8">
            {[
              { label: "Avg. adjusted spread", value: "$34k" },
              { label: "Variables per offer", value: "40+" },
              { label: "Priority dimensions", value: "7" },
            ].map((stat) => (
              <div key={stat.label}>
                <p className="font-display text-2xl tracking-tight text-brand-gold">{stat.value}</p>
                <p className="mt-1 text-[10px] uppercase tracking-[0.12em] text-white/42">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
