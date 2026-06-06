"use client";

import { useState } from "react";
import { Copy, Shield, Sparkles } from "lucide-react";
import { aiExportScenarios } from "@/lib/ai-exports";
import { cn } from "@/lib/utils";

const aiTools = [
  { name: "ChatGPT", href: "https://chat.openai.com", color: "text-[#74aa9c]" },
  { name: "Claude", href: "https://claude.ai", color: "text-[#da7756]" },
  { name: "Gemini", href: "https://gemini.google.com", color: "text-[#4285f4]" },
];

export function AIExportSection() {
  const [activeExport, setActiveExport] = useState(aiExportScenarios[0].id);
  const current = aiExportScenarios.find((e) => e.id === activeExport) ?? aiExportScenarios[0];
  const Icon = current.icon;

  return (
    <section id="export" className="border-t border-white/8 py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-xs uppercase tracking-[0.34em] text-white/42">After the report</p>
          <h2 className="mt-3 font-display text-3xl tracking-tight text-brand-text sm:text-5xl">
            We do the math.
            <span className="mt-1 block text-brand-gold">Bring the analysis to your favorite AI.</span>
          </h2>
          <p className="mt-4 text-base leading-7 text-white/60">
            AI models excel at strategy, but struggle with progressive tax and cost-of-living arithmetic.
            Avoid calculation errors by feeding them our completed, authoritative report. Pick a scenario,
            copy the export, and extend your knowledge.
          </p>
        </div>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {[
            "Taxes, COL, and benefits already done",
            "No redundant math in the prompt",
            "Works with any AI you already use",
          ].map((point) => (
            <div
              key={point}
              className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-[11px] text-white/55"
            >
              <Shield className="size-3.5 text-brand-teal" />
              {point}
            </div>
          ))}
        </div>

        <div className="mt-12 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-10">
          <div className="-mx-6 flex overflow-x-auto gap-2 px-6 pb-4 scrollbar-none snap-x snap-mandatory lg:mx-0 lg:px-0 lg:pb-0 lg:flex-col">
            {aiExportScenarios.map((item) => {
              const isActive = item.id === activeExport;
              const TabIcon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveExport(item.id)}
                  aria-pressed={isActive}
                  className={cn(
                    "w-[260px] shrink-0 snap-start lg:w-auto rounded-[20px] border p-4 text-left transition-all duration-200",
                    isActive
                      ? "border-brand-gold/30 bg-brand-gold/8"
                      : "border-white/10 bg-white/4 hover:bg-white/7",
                  )}
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={cn(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border",
                        isActive
                          ? "border-brand-gold/25 bg-brand-gold/10 text-brand-gold"
                          : "border-white/10 bg-white/5 text-white/50",
                      )}
                    >
                      <TabIcon className="size-4" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-brand-text">{item.label}</p>
                      <p className="mt-0.5 text-[11px] text-brand-gold/80">{item.tagline}</p>
                      <p className="mt-1.5 text-xs leading-5 text-white/50">{item.description}</p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="surface flex min-h-[520px] flex-col overflow-hidden rounded-[28px]">
            <div className="flex items-center justify-between border-b border-white/8 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Icon className="size-3.5 text-brand-teal" />
                <p className="text-xs font-medium text-white/55">Context export · {current.label}</p>
              </div>
              <button
                type="button"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] text-white/60 transition-all hover:bg-white/10"
                onClick={() => navigator.clipboard.writeText(current.prompt).catch(() => {})}
              >
                <Copy className="size-3.5" />
                Copy
              </button>
            </div>
            <textarea
              readOnly
              suppressHydrationWarning
              value={current.prompt}
              className="min-h-[380px] flex-1 w-full resize-none bg-transparent p-5 font-mono text-[10px] leading-5 text-white/55 focus:outline-none"
            />
            <div className="border-t border-brand-teal/15 bg-brand-teal/5 px-5 py-4">
              <div className="flex items-center gap-2">
                <Sparkles className="size-3.5 text-brand-teal" />
                <p className="text-[10px] uppercase tracking-[0.2em] text-brand-teal/80">Paste into any AI</p>
              </div>
              <p className="mt-1 text-[10px] text-white/40">
                Five scenarios — pressure-test, explain, rehearse, walk-away, and priorities.
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {aiTools.map((tool) => (
                  <a
                    key={tool.name}
                    href={tool.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(
                      "rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] font-medium transition-all hover:border-white/20 hover:bg-white/10",
                      tool.color,
                    )}
                  >
                    {tool.name} →
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
