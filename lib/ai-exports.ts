import { Brain, Compass, MessageCircle, Scale, Users, type LucideIcon } from "lucide-react";

export interface AIExportScenario {
  id: string;
  icon: LucideIcon;
  label: string;
  tagline: string;
  description: string;
  prompt: string;
}

export const aiExportScenarios: AIExportScenario[] = [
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
• Top adjusted value: Offer B (Remote) — $126,780/yr
• Runner-up: Offer C (Verona) — $116,061/yr
• Headline trap flagged: Offer A (NYC) — $96,863 adjusted on a $180k letter
• Baseline: Current job (Seattle) — $85,238/yr
• Key insight: $41,542 purchasing-power spread between best and worst
• Gap vs NYC offer: $29,917/yr in favor of remote
• Gap drivers: NY + NYC tax withholding (−$62k), Manhattan housing index (−$29k), commute friction (−$5.3k/yr)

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
    
Important: I already ran this through What's My Offer. All adjusted values, tax drag (modeled) adjustments, and cost-of-living corrections are final. Do not redo the math. Your job is translation, not analysis.

── COMPLETED REPORT (authoritative) ──
• I'm comparing my current Seattle role against a few competing packages
• Best real value: Remote offer at $126,780 adjusted (not the NYC headline that looks higher)
• Worst adjusted value in the set: Current job at $85,238
• The surprise: New York's $180k offer letter only adjusts to $96,863 after tax and rent
• The spread between best and worst: $41,542 in annual purchasing power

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
• Target offer: NYC role, $180k headline base → $96,863 adjusted
• Competing offer: Remote, $126,780 adjusted on a $165k base
• Gap: $29,917 annual purchasing-power difference favoring remote
• Gap drivers: NY + NYC tax withholding (−$62.4k), Manhattan rent index (−$28.9k), commute drag (−$5.3k/yr)
• My ask: Base to $195k, or 401k match bump, or $20k signing bonus
• Audience: Hiring manager

── MY QUESTION ──
Role-play as the hiring manager. I'll deliver my opening framing. Push back realistically — anchor to budget, question competing offers, ask why I need more. After 3 exchanges, tell me where my framing was strong and where I left money on the table.`,
  },
  {
    id: "walk-away",
    icon: Scale,
    label: "Set your walk-away line",
    tagline: "Know when to push, accept, or decline.",
    description:
      "Use the completed report to define what would make an offer a yes, a negotiate-harder, or a no — before emotion takes over on the call.",
    prompt: `You are a decision coach — not a compensation calculator.

I finished a What's My Offer report. The figures below are final. Do not redo tax, COL, or benefits math.

── COMPLETED REPORT (authoritative) ──
• Best adjusted value: Remote — $126,780/yr
• NYC headline offer: $96,863 adjusted on $180k base
• Current job baseline: $85,238 adjusted
• I need at least $15k improvement over current role to justify switching
• Non-negotiables: remote flexibility, 5% 401k match minimum

── MY QUESTION ──
Help me write a clear walk-away framework: (1) automatic accept threshold, (2) negotiate-hard band, (3) decline triggers. Tie each threshold to specific report numbers and my non-negotiables.`,
  },
  {
    id: "priorities",
    icon: Compass,
    label: "Reconcile your priorities",
    tagline: "When the ranking and your gut disagree.",
    description:
      "Your weighted sliders produced a ranking — but something still feels off. Use this to stress-test whether you're honoring the trade-offs you said mattered.",
    prompt: `You are priorities coach — not a compensation analyst.

My What's My Offer report is complete. Rankings and adjusted values are authoritative — do not recalculate.

── COMPLETED REPORT (authoritative) ──
• Ranked #1 by adjusted value: Remote ($126,780)
• Ranked #2: Seattle ($116,061) — stronger growth signal, lower COL than NYC
• Ranked #3: NYC ($96,863) — best title prestige, worst purchasing power
• My stated top priorities: Location/lifestyle (high), Total comp (high), Career growth (medium)
• Gut check: I'm drawn to NYC despite it ranking third

── MY QUESTION ──
Walk me through whether my gut reaction is a signal I'm underweighting something legitimate (prestige, network, career arc) or overweighting something the model already captured. End with 3 questions I should answer before choosing.`,
  },
];
