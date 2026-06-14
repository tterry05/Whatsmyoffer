import Link from "next/link";
import { WORKSPACE_LOGIN_HREF } from "@/lib/feature-flags/constants";

const footerNavLinks = [
  { href: "#hero", label: "Home" },
  { href: "#personamap", label: "Map" },
  { href: "#data", label: "How we calculate" },
  { href: "#negotiate", label: "Negotiation" },
  { href: "#export", label: "AI export" },
  { href: "#pricing", label: "Pricing" },
  { href: "#faq", label: "FAQ" },
] as const;

const legalLinks = [
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
];

export function Footer({
  entryHref = WORKSPACE_LOGIN_HREF,
  entryShortLabel = "Sign in",
}: {
  entryHref?: string;
  entryShortLabel?: string;
} = {}) {
  const links = [
    ...footerNavLinks,
    { href: entryHref, label: entryShortLabel },
  ];
  return (
    <footer className="border-t border-white/8 py-10">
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
