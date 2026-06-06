import Link from "next/link";

const links = [
  { href: "/", label: "Home" },
  { href: "/guides", label: "Guides" },
  { href: "/compare", label: "Compare Cities" },
  { href: "/login?next=/workspace", label: "Sign in" },
];

const legalLinks = [
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
];

export function ContentFooter() {
  return (
    <footer className="border-t border-white/8 py-10 bg-[#050507]">
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <div className="flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="font-display text-lg tracking-tight text-brand-text">What&apos;s My Offer</p>
            <p className="mt-1 text-[11px] text-white/35">
              Adjusted offer comparison for US professionals
            </p>
          </div>

          <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="text-[11px] text-white/42 transition-colors hover:text-white/70"
              >
                {l.label}
              </Link>
            ))}
            {legalLinks.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="text-[11px] text-white/42 transition-colors hover:text-white/70"
              >
                {l.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="mt-8 border-t border-white/6 pt-6 text-[10px] text-white/25">
          <p>© {new Date().getFullYear()} What&apos;s My Offer. All rights reserved. Not financial advice. Modeled estimates only.</p>
        </div>
      </div>
    </footer>
  );
}
