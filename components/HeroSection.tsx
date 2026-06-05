import Link from "next/link";
import { ArrowRight, Sparkles, Monitor } from "lucide-react";

const heroPills = [
  "Desktop web app",
  "Current job baseline",
  "Up to 5 new offers",
  "US-only · v1",
];

export function HeroSection() {
  return (
    <section id="hero" className="relative overflow-hidden pb-16 pt-8 lg:pb-24 lg:pt-10">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-[10%] top-[5%] h-96 w-96 rounded-full bg-brand-gold/10 blur-3xl" />
        <div className="absolute right-[10%] top-[10%] h-96 w-96 rounded-full bg-brand-teal/8 blur-3xl" />
        <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-white/12 to-transparent" />
      </div>

      <div className="relative z-10 mx-auto flex max-w-5xl flex-col items-center px-6 text-center lg:px-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-brand-gold/25 bg-brand-gold/10 px-4 py-2 text-[11px] uppercase tracking-[0.34em] text-brand-gold">
          <Sparkles className="size-3.5" />
          Private beta
        </div>

        <h1 className="mt-8 max-w-4xl font-display text-5xl leading-[1.05] tracking-tight text-balance text-brand-text sm:text-6xl lg:text-7xl">
          You have an offer.
          <span className="mt-2 block text-brand-gold">Know what it&apos;s actually worth.</span>
        </h1>

        <p className="mt-6 max-w-2xl text-base leading-7 text-white/65 sm:text-lg">
          One adjusted number for your current job and up to five new offers — after taxes, cost of living,
          and benefits. See how far apart they really land.
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link
            href="#waitlist"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-brand-gold px-7 py-3.5 text-sm font-semibold text-brand-ink shadow-[0_4px_20px_rgba(217,175,77,0.18)] transition-all hover:-translate-y-0.5 hover:bg-brand-gold-soft"
          >
            Join early access
            <ArrowRight className="size-4" />
          </Link>
          <Link
            href="#personamap"
            className="inline-flex items-center justify-center gap-2 rounded-full border border-white/12 bg-white/4 px-7 py-3.5 text-sm font-semibold text-brand-text transition-all hover:bg-white/8"
          >
            Explore the map
          </Link>
        </div>

        <div className="mt-3 flex items-center gap-1.5 text-[11px] text-white/40 lg:hidden">
          <Monitor className="size-3.5 text-brand-teal" />
          Best experienced on desktop · the full workspace is desktop-only
        </div>

        <div className="mt-10 flex flex-wrap justify-center gap-2">
          {heroPills.map((pill) => (
            <span
              key={pill}
              className="rounded-full border border-white/8 bg-white/4 px-4 py-1.5 text-[10px] uppercase tracking-[0.18em] text-white/55"
            >
              {pill}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
