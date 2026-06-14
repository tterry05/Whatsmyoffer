"use client";

import type { ReactNode } from "react";
import { WorkspaceOfferMap } from "@/components/workspace/WorkspaceOfferMap";

interface MapPinOffer {
  id: string;
  city: string;
  state: string;
  company: string;
  title: string;
  adjustedValue: number;
  rank: number;
  coordinates?: [number, number];
}

interface WorkspaceMapFirstLayoutProps {
  offers: MapPinOffer[];
  selectedOfferId: string | null;
  onPinClick: (id: string) => void;
  showExactValue?: boolean;
  sidebar: ReactNode;
  bottomPanel?: ReactNode;
  overlayPanel?: ReactNode;
}

export function WorkspaceMapFirstLayout({
  offers,
  selectedOfferId,
  onPinClick,
  showExactValue = false,
  sidebar,
  bottomPanel,
  overlayPanel,
}: WorkspaceMapFirstLayoutProps) {
  return (
    <div className="flex min-h-[calc(100vh-8rem)] flex-col gap-4">
      <div className="relative flex-1 overflow-hidden rounded-[24px] border border-white/[0.08] bg-[#050507] shadow-[0_0_80px_rgba(217,175,77,0.06)]">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_30%_20%,rgba(217,175,77,0.12),transparent_55%)]" />
        <div className="absolute inset-0">
          <WorkspaceOfferMap
            offers={offers}
            selectedOfferId={selectedOfferId}
            onPinClick={onPinClick}
            showExactValue={showExactValue}
          />
        </div>
        <aside className="absolute left-4 top-4 z-10 w-full max-w-sm rounded-2xl border border-white/[0.08] bg-[#0a0c10]/90 p-3 shadow-xl backdrop-blur-md">
          {sidebar}
        </aside>
        {overlayPanel ? (
          <div className="absolute bottom-4 right-4 z-10 w-full max-w-md">{overlayPanel}</div>
        ) : null}
      </div>
      {bottomPanel ? <div className="space-y-4">{bottomPanel}</div> : null}
    </div>
  );
}
