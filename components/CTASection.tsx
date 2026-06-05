import Link from "next/link";
import { ArrowRight, Lock } from "lucide-react";

export function CTASection() {
  return (
    <section id="waitlist" className="border-t border-white/8 py-20 lg:py-28">
      <div className="relative mx-auto max-w-2xl px-6 lg:px-8">
        <div className="pointer-events-none absolute inset-x-0 -top-32 flex justify-center">
          <div className="h-64 w-64 rounded-full bg-brand-gold/12 blur-3xl" />
        </div>

        <div className="surface relative overflow-hidden rounded-[32px] px-8 py-12 text-center sm:px-12">
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand-gold/25 to-transparent" />
          </div>

          <p className="text-xs uppercase tracking-[0.34em] text-brand-gold/70">Private beta · Limited seats</p>
          <h2 className="mt-5 font-display text-3xl tracking-tight text-brand-text sm:text-4xl">
            Know your number before you sign.
          </h2>
          <p className="mt-4 text-base leading-7 text-white/60">
            Join the waitlist. You&apos;ll be among the first to compare offers, export AI prompts,
            and negotiate from a position of actual clarity.
          </p>

          <form
            className="mt-8 flex flex-col gap-3 sm:flex-row"
            onSubmit={(e) => e.preventDefault()}
          >
            <input
              type="email"
              name="email"
              required
              autoComplete="email"
              placeholder="your@email.com"
              className="flex-1 rounded-full border border-white/12 bg-white/6 px-5 py-3.5 text-sm text-brand-text placeholder:text-white/35 focus:border-brand-gold/40 focus:bg-white/9 focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-brand-gold px-7 py-3.5 text-sm font-semibold text-brand-ink transition-all hover:-translate-y-0.5 hover:bg-brand-gold-soft"
            >
              Request access
              <ArrowRight className="size-4" />
            </button>
          </form>

          <p className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-white/35">
            <Lock className="size-3" />
            No spam. No sharing. Unsubscribe anytime.
          </p>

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
