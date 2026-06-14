import Link from "next/link";
import type { ReactNode } from "react";
import { AppSignOutButton } from "@/components/workspace/AppSignOutButton";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-50 border-b border-white/8 bg-brand-ink/80 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-6">
          <Link href="/workspace" className="group flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-brand-gold/25 bg-brand-gold/10 font-display text-sm font-semibold text-brand-gold">
              W
            </span>
            <span className="font-display text-[15px] tracking-tight text-brand-text transition-colors group-hover:text-brand-gold">
              What&apos;s My Offer
            </span>
          </Link>

          <nav className="flex items-center gap-1 sm:gap-2">
            <Link
              href="/workspace"
              className="rounded-full px-3 py-1.5 text-xs font-medium text-brand-muted transition-colors hover:bg-white/5 hover:text-brand-text"
            >
              Workspaces
            </Link>
            <Link
              href="/settings"
              className="rounded-full px-3 py-1.5 text-xs font-medium text-brand-muted transition-colors hover:bg-white/5 hover:text-brand-text"
            >
              Settings
            </Link>
            <Link
              href="/privacy"
              className="rounded-full px-3 py-1.5 text-xs font-medium text-brand-muted transition-colors hover:bg-white/5 hover:text-brand-text"
            >
              Privacy
            </Link>
            <AppSignOutButton />
          </nav>
        </div>
      </header>
      <main>{children}</main>
    </div>
  );
}
