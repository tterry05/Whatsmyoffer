import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { WaitlistForm } from "@/components/waitlist/WaitlistForm";
import { WORKSPACE_LOGIN_HREF } from "@/lib/feature-flags/constants";
import { isGoLiveEnabled } from "@/lib/feature-flags/read";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  ...pageMetadata({
    title: "Join the waitlist | What's My Offer",
    description:
      "Get early access to What's My Offer — compare job offers with adjusted value, tax, cost of living, and benefits in one number.",
    path: "/early-access",
  }),
  robots: { index: false, follow: true },
};

export default async function EarlyAccessPage() {
  if (await isGoLiveEnabled()) {
    redirect(WORKSPACE_LOGIN_HREF);
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-50 border-b border-white/8 bg-[#050507]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-6">
          <Link href="/" className="group flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-brand-gold/25 bg-brand-gold/10 font-display text-sm font-semibold text-brand-gold">
              W
            </span>
            <span className="font-display text-[15px] tracking-tight text-brand-text transition-colors group-hover:text-brand-gold">
              What&apos;s My Offer
            </span>
          </Link>
        </div>
      </header>

      <main className="mx-auto flex min-h-[calc(100vh-3.5rem)] max-w-3xl flex-col justify-center px-6 py-16">
        <div className="surface rounded-[32px] p-8 sm:p-12">
          <p className="text-xs uppercase tracking-[0.34em] text-brand-gold/70">Early access</p>
          <h1 className="mt-4 font-display text-3xl tracking-tight text-brand-text sm:text-4xl">
            We&apos;re putting the finishing touches on the workspace.
          </h1>
          <p className="mt-4 text-base leading-7 text-white/60">
            Marketing pages and guides are live while we finish launch. Join the waitlist and
            we&apos;ll email you when sign-in and workspaces open.
          </p>

          <div className="mt-8">
            <WaitlistForm />
          </div>
        </div>

        <p className="mt-8 text-center text-sm text-brand-muted">
          <Link href="/" className="text-brand-gold hover:underline">
            Back to homepage
          </Link>
        </p>
      </main>
    </div>
  );
}
