import Link from "next/link";
import type { ReactNode } from "react";

export const authInputClass =
  "w-full rounded-xl border border-white/10 bg-brand-surface-2 px-3 py-2.5 text-sm text-brand-text placeholder:text-brand-muted focus:border-brand-gold/40 focus:outline-none";

interface AuthPageShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  backHref?: string;
  backLabel?: string;
}

export function AuthPageShell({
  title,
  subtitle,
  children,
  backHref,
  backLabel = "Back to sign in",
}: AuthPageShellProps) {
  return (
    <div className="flex min-h-[calc(100vh-3.5rem)] flex-col items-center justify-center px-4 py-12 sm:px-6 lg:px-8">
      <div className="surface w-full max-w-md space-y-8 rounded-2xl p-8">
        <div>
          <Link href="/" className="mb-6 inline-flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-brand-gold/25 bg-brand-gold/10 font-display text-sm font-semibold text-brand-gold">
              W
            </span>
            <span className="font-display text-[15px] tracking-tight text-brand-text">
              What&apos;s My Offer
            </span>
          </Link>
          <h1 className="font-display text-3xl tracking-tight text-brand-text">{title}</h1>
          <p className="mt-2 text-sm text-brand-muted">{subtitle}</p>
        </div>
        {children}
        {backHref ? (
          <p className="text-center text-sm text-brand-muted">
            <Link href={backHref} className="text-brand-gold hover:underline">
              {backLabel}
            </Link>
          </p>
        ) : null}
      </div>
    </div>
  );
}
