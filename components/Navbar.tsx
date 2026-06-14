import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function Navbar({
  entryHref,
  entryShortLabel,
}: {
  entryHref: string;
  entryShortLabel: string;
}) {
  return (
    <header className="sticky top-0 z-50 border-b border-white/8 bg-[#050507]/80 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-6 lg:px-8">
        <Link href="#hero" className="group flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-brand-gold/25 bg-brand-gold/10 font-display text-sm font-semibold text-brand-gold">
            W
          </span>
          <span className="font-display text-[15px] tracking-tight text-brand-text transition-colors group-hover:text-brand-gold">
            What&apos;s My Offer
          </span>
        </Link>

        <Link
          href={entryHref}
          className="inline-flex items-center gap-1.5 rounded-full border border-brand-gold/25 bg-brand-gold/10 px-4 py-1.5 text-[11px] font-semibold text-brand-gold transition-all hover:bg-brand-gold/18"
        >
          {entryShortLabel}
          <ArrowRight className="size-3" />
        </Link>
      </div>
    </header>
  );
}
