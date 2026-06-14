"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

interface ReportGenerationPollerProps {
  reportRunId: string;
  status: string;
}

export function ReportGenerationPoller({ reportRunId, status }: ReportGenerationPollerProps) {
  const router = useRouter();
  const isActive = status === "queued" || status === "running";

  useEffect(() => {
    if (!isActive) return;

    const interval = window.setInterval(() => {
      router.refresh();
    }, 4000);

    return () => window.clearInterval(interval);
  }, [isActive, reportRunId, router]);

  if (!isActive) return null;

  return (
    <p className="mt-3 text-sm text-brand-teal">
      Report {status === "queued" ? "queued" : "running"} — enrichment and narrative in progress…
    </p>
  );
}
