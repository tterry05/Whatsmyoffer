"use client";

import { useState } from "react";
import { personas } from "@/lib/data";

import dynamic from "next/dynamic";

import { Navbar } from "@/components/Navbar";
import { HeroSection } from "@/components/HeroSection";
import { DataPointsSection } from "@/components/DataPointsSection";
import { ProofSection } from "@/components/ProblemSection";
import { HowItWorksSection } from "@/components/HowItWorksSection";
import { ReportUnlockSection } from "@/components/ReportUnlockSection";
import { CTASection } from "@/components/CTASection";
import { Footer } from "@/components/Footer";
import { GuidesResourcesSection } from "@/components/GuidesResourcesSection";

const InteractivePersonaMap = dynamic(
  () => import("@/components/InteractivePersonaMap").then((mod) => mod.InteractivePersonaMap),
  { ssr: true }
);

const NegotiationSection = dynamic(
  () => import("@/components/NegotiationSection").then((mod) => mod.NegotiationSection),
  { ssr: true }
);

const AIExportSection = dynamic(
  () => import("@/components/AIExportSection").then((mod) => mod.AIExportSection),
  { ssr: true }
);

const FAQSection = dynamic(
  () => import("@/components/FAQSection").then((mod) => mod.FAQSection),
  { ssr: true }
);

export function LandingContent({
  entryHref,
  entryLabel,
  entryShortLabel,
}: {
  entryHref: string;
  entryLabel: string;
  entryShortLabel: string;
}) {
  const [activePersonaId, setActivePersonaId] = useState(personas[0].id);

  return (
    <main className="relative">
      <Navbar entryHref={entryHref} entryShortLabel={entryShortLabel} />
      <HeroSection entryHref={entryHref} entryLabel={entryLabel} />
      <InteractivePersonaMap activePersonaId={activePersonaId} setActivePersonaId={setActivePersonaId} />
      <DataPointsSection />
      <ProofSection />
      <HowItWorksSection />
      <NegotiationSection />
      <AIExportSection />
      <ReportUnlockSection entryHref={entryHref} entryLabel={entryLabel} />
      <FAQSection />
      <GuidesResourcesSection />
      <CTASection entryHref={entryHref} entryLabel={entryLabel} goLive={entryHref.startsWith("/login")} />
      <Footer entryHref={entryHref} entryShortLabel={entryShortLabel} />
    </main>
  );
}
