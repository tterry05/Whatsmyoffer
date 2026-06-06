import Link from "next/link";

import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Page not found",
  description: "The page you requested does not exist on What's My Offer.",
  path: "/404",
});

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <p className="text-xs uppercase tracking-[0.34em] text-white/42">404</p>
      <h1 className="mt-4 font-display text-4xl tracking-tight text-brand-text">
        Page not found
      </h1>
      <p className="mt-3 max-w-md text-sm leading-7 text-white/55">
        The page you are looking for does not exist or may have moved.
      </p>
      <Link
        href="/"
        className="mt-8 inline-flex items-center rounded-full border border-brand-gold/25 bg-brand-gold/10 px-6 py-2.5 text-sm font-semibold text-brand-gold transition-colors hover:bg-brand-gold/18"
      >
        Back to homepage
      </Link>
    </main>
  );
}
