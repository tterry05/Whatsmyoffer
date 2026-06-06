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

export function LandingContent() {
  const [activePersonaId, setActivePersonaId] = useState(personas[0].id);

  return (
    <main className="relative">
      <Navbar />
      <HeroSection />
      <InteractivePersonaMap activePersonaId={activePersonaId} setActivePersonaId={setActivePersonaId} />
      <DataPointsSection />
      <ProofSection />
      <HowItWorksSection />
      <NegotiationSection />
      <AIExportSection />
      <ReportUnlockSection />
      <FAQSection />
      <CTASection />
      <Footer />
    </main>
  );
}
