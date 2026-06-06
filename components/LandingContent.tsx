"use client";

import { useState } from "react";
import { personas } from "@/lib/data";

import { Navbar } from "@/components/Navbar";
import { InteractivePersonaMap } from "@/components/InteractivePersonaMap";
import { HeroSection } from "@/components/HeroSection";
import { DataPointsSection } from "@/components/DataPointsSection";
import { ProofSection } from "@/components/ProblemSection";
import { HowItWorksSection } from "@/components/HowItWorksSection";
import { NegotiationSection } from "@/components/NegotiationSection";
import { AIExportSection } from "@/components/AIExportSection";
import { ReportUnlockSection } from "@/components/ReportUnlockSection";
import { FAQSection } from "@/components/FAQSection";
import { CTASection } from "@/components/CTASection";
import { Footer } from "@/components/Footer";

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
