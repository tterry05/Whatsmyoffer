"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Brain, Copy, MessageCircle, Shield, Sparkles, Users } from "lucide-react";
import { cn } from "@/lib/utils";

const exports = [
  {
    id: "pressure-test",
    icon: Brain,
    label: "Pressure-test the call",
    tagline: "The math is settled. Question the decision.",
    description:
      "Use this when you've picked a leader but want a second brain on what the numbers can't capture — career timing, risk tolerance, or factors you might be underweighting.",
    prompt: `You are my thinking partner — not a compensation calculator.

I've already completed a full adjusted-value analysis in What's My Offer. The tax, cost-of-living, benefits, and purchasing-power math is done. Do not recalculate or second-guess those figures. Work only from this completed report.

── COMPLETED REPORT (authoritative) ──
• Top adjusted value: Offer B (Remote) — $178,200/yr
• Runner-up: Offer C (Seattle) — $151,000/yr
• Headline trap flagged: Offer A (NYC) — $142,000 adjusted on a $180k letter
• Baseline: Current job (Chicago) — $128,000/yr
• Key insight: $50,200 purchasing-power spread between best and worst
• Negotiation leverage: 401k match gap (−$5,800/yr), NYC tax stack, remote CoL premium

── MY QUESTION ──
I'm leaning toward Offer B. Pressure-test this decision: what non-financial factors might I be underweighting at this career stage? What would make you nervous about accepting? What would make you nervous about walking away?`,
  },
  {
    id: "explain",
    icon: Users,
    label: "Explain it to someone",
    tagline: "Translate the report for people who weren't in the spreadsheet.",
    description:
      "Export a briefing for a partner, mentor, or parent. Your AI translates the completed analysis into plain language — without redoing any of the work.",
    prompt: `You are helping me explain a completed job offer analysis to someone who wasn't in the weeds.

Important: I already ran this through What's My Offer. All adjusted values, tax impacts, and cost-of-living corrections are final. Do not redo the math. Your job is translation, not analysis.

── COMPLETED REPORT (authoritative) ──
• I have 3 new offers plus my current job in Chicago
• Best real value: Remote offer at $178,200 adjusted (not the NYC headline that looks higher)
• Worst adjusted value in the set: Current job at $128,000
• The surprise: New York's $180k offer letter only adjusts to $142k after tax and rent
• The spread between best and worst: $50,200 in annual purchasing power

── MY QUESTION ──
Help me explain this to my partner in 3–4 short paragraphs. No jargon. Focus on what changed once the real math ran, and why the remote offer wins even though NYC looked better on paper.`,
  },
  {
    id: "rehearse",
    icon: MessageCircle,
    label: "Rehearse the conversation",
    tagline: "Role-play the negotiation before you're on the call.",
    description:
      "Practice the conversation with an AI that already knows your numbers. Anticipate pushback, refine your framing, and walk in prepared — not starting from scratch.",
    prompt: `You are a negotiation rehearsal partner — not a compensation analyst.

I have a completed adjusted-value report from What's My Offer. The figures below are final. Do not recalculate taxes, COL, or benefits. Use them as ground truth for the role-play.

── COMPLETED REPORT (authoritative) ──
• Target offer: NYC role, $165k headline base → $138,400 adjusted
• Competing offer: Remote, $156,200 adjusted on lower headline base
• Gap driver: NY state + city tax (−$38k), 401k match gap (−$5,800/yr)
• My ask: Base to $175k, or 5% 401k match, or $15k signing bonus
• Audience: Hiring manager

── MY QUESTION ──
Role-play as the hiring manager. I'll deliver my opening framing. Push back realistically — anchor to budget, question competing offers, ask why I need more. After 3 exchanges, tell me where my framing was strong and where I left money on the table.`,
  },
];

const aiTools = [
  { name: "ChatGPT", href: "https://chat.openai.com", color: "text-[#74aa9c]" },
  { name: "Claude", href: "https://claude.ai", color: "text-[#da7756]" },
  { name: "Gemini", href: "https://gemini.google.com", color: "text-[#4285f4]" },
];

const roiPoints = [
  { stat: "$34k", label: "avg. spread our users find" },
  { stat: "$10", label: "one-time unlock" },
  { stat: "3,400×", label: "ROI if you recover even 1%" },
];

export function AIExportSection() {
  const [activeExport, setActiveExport] = useState(exports[0].id);
  const current = exports.find((e) => e.id === activeExport) ?? exports[0];
  const Icon = current.icon;

  return (
    <section id="export" className="border-t border-white/8 py-16 lg:py-20">
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
          {/* Left — positioning + pricing */}
          <div>
            <p className="text-xs uppercase tracking-[0.34em] text-white/42">After the report</p>
            <h2 className="mt-3 font-display text-3xl tracking-tight text-brand-text sm:text-4xl">
              We do the math.
              <span className="mt-1 block text-brand-gold">Your AI handles the rest.</span>
            </h2>
            <p className="mt-4 text-base leading-7 text-white/60">
              Generic AI will happily re-run the same calculations we already perfected — and get half of them wrong.
              Our export gives your AI a <span className="text-brand-text">completed, authoritative report</span> and
              asks it to do what it&apos;s actually good at: thinking through the decision with you.
            </p>

            <div className="mt-6 space-y-3">
              {[
                "The hard work — taxes, COL, benefits, 40+ variables — is already done",
                "Exports assume the report is final. No redundant math, no hallucinated adjustments",
                "Your AI becomes a thinking partner, not a second-rate calculator",
              ].map((point) => (
                <div key={point} className="flex gap-2.5 text-sm leading-6 text-white/55">
                  <Shield className="mt-0.5 size-3.5 shrink-0 text-brand-teal" />
                  {point}
                </div>
              ))}
            </div>

            {/* Pricing / ROI card */}
            <div className="surface relative mt-8 overflow-hidden rounded-[28px] p-6">
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_100%_0%,rgba(217,175,77,0.08),transparent_50%)]" />
              <div className="relative">
                <p className="text-[10px] uppercase tracking-[0.28em] text-brand-gold">Full report unlock</p>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="font-display text-4xl tracking-tight text-brand-gold">$10</span>
                  <span className="text-sm text-white/45">one-time</span>
                </div>
                <p className="mt-3 text-sm leading-6 text-white/60">
                  See the complete report — every signal, risk flag, hidden value callout, and narrative summary —
                  plus the full negotiation module with audience-specific drafts.
                </p>

                <div className="mt-5 grid grid-cols-3 gap-3 border-t border-white/8 pt-5">
                  {roiPoints.map((point) => (
                    <div key={point.label}>
                      <p className="font-display text-lg tracking-tight text-brand-teal">{point.stat}</p>
                      <p className="mt-0.5 text-[9px] leading-3.5 text-white/40">{point.label}</p>
                    </div>
                  ))}
                </div>

                <p className="mt-4 text-[11px] italic leading-5 text-white/40">
                  Users routinely find $10k–$50k in value they would have left on the table.
                  $10 to see the full picture is not a subscription — it&apos;s a rounding error on one negotiation.
                </p>

                <Link
                  href="#waitlist"
                  className="mt-5 inline-flex items-center gap-2 rounded-full bg-brand-gold px-5 py-2.5 text-sm font-semibold text-brand-ink transition-all hover:bg-brand-gold-soft"
                >
                  Get early access
                  <ArrowRight className="size-4" />
                </Link>
              </div>
            </div>
          </div>

          {/* Right — export picker + preview */}
          <div>
            <div className="flex flex-col gap-2.5">
              {exports.map((item) => {
                const isActive = item.id === activeExport;
                const TabIcon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveExport(item.id)}
                    aria-pressed={isActive}
                    className={cn(
                      "rounded-[20px] border p-4 text-left transition-all duration-200",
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
                        <p className="font-semibold text-sm text-brand-text">{item.label}</p>
                        <p className="mt-0.5 text-[11px] text-brand-gold/80">{item.tagline}</p>
                        <p className="mt-1.5 text-xs leading-5 text-white/50">{item.description}</p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="surface mt-4 flex flex-col overflow-hidden rounded-[24px]">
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
                className="h-72 w-full resize-none bg-transparent p-5 font-mono text-[10px] leading-5 text-white/55 focus:outline-none"
              />
              <div className="border-t border-brand-teal/15 bg-brand-teal/5 px-5 py-4">
                <div className="flex items-center gap-2">
                  <Sparkles className="size-3.5 text-brand-teal" />
                  <p className="text-[10px] uppercase tracking-[0.2em] text-brand-teal/80">Paste into any AI</p>
                </div>
                <p className="mt-1 text-[10px] text-white/40">
                  The prompt tells the AI the analysis is done — so it thinks with you, not instead of us.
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
      </div>
    </section>
  );
}
