import Link from "next/link";
import { Shield } from "lucide-react";
import { PRIVACY_POLICY_PATH, PRIVACY_TRUST_BULLETS } from "@/lib/copy/privacy";

export function PrivacyTrustStrip() {
  return (
    <div
      className="rounded-xl border border-brand-teal/20 bg-brand-teal/5 px-4 py-3"
      data-testid="privacy-trust-strip"
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-teal">
          <Shield className="size-3.5 shrink-0" aria-hidden />
          Your data
        </span>
        {PRIVACY_TRUST_BULLETS.map((bullet) => (
          <span key={bullet} className="text-xs text-brand-muted">
            · {bullet}
          </span>
        ))}
        <Link
          href={PRIVACY_POLICY_PATH}
          className="text-xs text-brand-teal underline-offset-2 hover:underline"
        >
          Privacy
        </Link>
      </div>
    </div>
  );
}
