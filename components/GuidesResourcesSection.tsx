import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";

import { guides } from "@/lib/content/guides";

export function GuidesResourcesSection() {
  return (
    <section id="guides" className="border-t border-white/8 py-16 lg:py-20">
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs uppercase tracking-[0.34em] text-white/42">Free resources</p>
          <h2 className="mt-3 font-display text-3xl tracking-tight text-brand-text sm:text-4xl">
            Expert guides we built for you
          </h2>
          <p className="mt-4 text-sm leading-7 text-white/55 sm:text-base">
            Decision-grade advice on comparing offers, negotiating with leverage, and understanding
            what your salary actually buys — no signup required.
          </p>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {guides.map((guide) => (
            <article
              key={guide.slug}
              className="group relative flex flex-col rounded-2xl border border-white/8 bg-white/2 p-5 transition-all duration-300 hover:border-brand-gold/25 hover:bg-white/4"
            >
              <div className="flex items-center gap-2 text-[11px] text-white/35">
                <BookOpen className="size-3.5 text-brand-gold/70" aria-hidden />
                <span>Guide</span>
              </div>

              <h3 className="mt-3 font-display text-base tracking-tight text-brand-text transition-colors group-hover:text-brand-gold">
                <Link href={`/guides/${guide.slug}`}>
                  <span className="absolute inset-0" />
                  {guide.title}
                </Link>
              </h3>

              <p className="mt-2 flex-1 text-xs leading-relaxed text-white/50 line-clamp-3">
                {guide.tldr}
              </p>

              <span className="mt-4 inline-flex items-center gap-1 text-[11px] font-semibold text-brand-gold">
                Read guide
                <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </article>
          ))}
        </div>

        <div className="mt-10 flex justify-center">
          <Link
            href="/guides"
            className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/4 px-6 py-2.5 text-sm font-semibold text-brand-text transition-all hover:border-brand-gold/30 hover:bg-white/8"
          >
            Browse all guides
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
