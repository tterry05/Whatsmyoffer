import Link from "next/link";
import { Shield } from "lucide-react";

interface PrivacyNoticeProps {
  title: string;
  body: string;
  policyHref?: string;
  policyLabel?: string;
  className?: string;
}

export function PrivacyNotice({
  title,
  body,
  policyHref,
  policyLabel = "Privacy policy",
  className = "",
}: PrivacyNoticeProps) {
  return (
    <aside
      className={`rounded-xl border border-brand-teal/20 bg-brand-teal/5 p-3 text-sm ${className}`}
      data-testid="privacy-notice"
    >
      <div className="flex gap-2">
        <Shield className="mt-0.5 size-4 shrink-0 text-brand-teal" aria-hidden />
        <div className="space-y-1">
          <p className="font-medium text-brand-teal">{title}</p>
          <p className="text-brand-muted leading-6">{body}</p>
          {policyHref ? (
            <Link
              href={policyHref}
              className="inline-block text-xs text-brand-teal underline-offset-2 hover:underline"
            >
              {policyLabel}
            </Link>
          ) : null}
        </div>
      </div>
    </aside>
  );
}
