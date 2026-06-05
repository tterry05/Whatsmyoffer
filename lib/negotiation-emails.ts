export type NegotiationAudience = "Hiring manager" | "HR / Recruiter" | "Startup founder";
export type NegotiationTone = "Direct & confident" | "Collegial" | "Grateful but firm";

export interface NegotiationLever {
  id: string;
  label: string;
  checked: boolean;
}

const leverAsks: Record<string, string> = {
  base: "a base adjustment to $175,000",
  "401k": "a 5% 401k match (currently 3%)",
  signing: "a $15,000 signing bonus to offset the first-year tax and relocation gap",
  remote: "formalized remote flexibility with a documented stipend",
  equity: "an equity refresh grant with a clear four-year vest schedule",
};

function formatAsks(levers: NegotiationLever[]) {
  const active = levers.filter((l) => l.checked).map((l) => leverAsks[l.id]).filter(Boolean);
  if (active.length === 0) return "flexibility on the overall package structure";
  if (active.length === 1) return active[0];
  if (active.length === 2) return `${active[0]} or ${active[1]}`;
  return `${active.slice(0, -1).join(", ")}, or ${active[active.length - 1]}`;
}

const greetings: Record<NegotiationAudience, string> = {
  "Hiring manager": "Hi Sarah,",
  "HR / Recruiter": "Hi Jordan,",
  "Startup founder": "Hi Alex,",
};

const closings: Record<NegotiationTone, string> = {
  "Direct & confident": "Looking forward to closing this out,\nMarcus",
  Collegial: "Appreciate your time on this — excited to keep the conversation going,\nMarcus",
  "Grateful but firm": "Thank you again for the opportunity. I want to make this work,\nMarcus",
};

const subjects: Record<NegotiationAudience, string> = {
  "Hiring manager": "Senior Software Engineer Offer · Compensation Discussion",
  "HR / Recruiter": "Re: Offer Package Review · Senior Software Engineer",
  "Startup founder": "Offer Terms · Before I Commit",
};

const recipients: Record<NegotiationAudience, string> = {
  "Hiring manager": "sarah.chen@company.com",
  "HR / Recruiter": "jordan.patel@talentco.com",
  "Startup founder": "alex@startup.io",
};

const bodies: Record<NegotiationAudience, Record<NegotiationTone, string>> = {
  "Hiring manager": {
    "Direct & confident": `I want to be direct: I'm excited about this team, but the adjusted value still leaves a meaningful gap after I run the full model.

The headline base of $165,000 is strong on paper. Once New York state tax, local cost of living, and the 401k match gap are applied, my adjusted value lands around $138,400 — versus a remote competing offer at $156,200 on a lower headline base. That's not a rounding error; it's a $17,800 annual purchasing-power gap.

I'm not using the competing offer as a threat — I want to be here. But I need us to close the gap with {asks}. Any of those would bring the adjusted values into alignment and let me sign with confidence.

Happy to walk through the breakdown together if that helps move this forward.`,
    Collegial: `Thank you again for the offer and for the time you've invested in this process — I've genuinely enjoyed getting to know the team.

I've been running my offers through an adjusted-value model that accounts for taxes, cost of living, and benefits economics. The headline numbers look close, but the real purchasing-power gap is wider than it appears: my adjusted value here is roughly $138,400, while a remote option clears $156,200.

I'd love to find a path forward. If there's room to discuss {asks}, I think we can get to a place that works for both sides.`,
    "Grateful but firm": `I appreciate everything you've shared about the role and the team — this is genuinely the opportunity I'm most excited about.

That said, after modeling taxes, cost of living, and the benefits gap, the adjusted value still trails where I need to be. The $165k headline compresses to about $138,400 in real annual value, and I have a competing option at $156,200 that I need to weigh honestly.

I'm not trying to create an auction — I want to join. But I'd need movement on {asks} before I can commit. I believe there's a version of this package that works for both of us.`,
  },
  "HR / Recruiter": {
    "Direct & confident": `Thanks for coordinating the process. I've completed a full adjusted-value comparison across my current role and active offers, and I need to discuss the package before moving forward.

The offer's headline base of $165,000 adjusts to approximately $138,400 once New York tax, housing cost, and the 401k match differential are factored in. A remote competing offer clears $156,200 — a $17,800 gap in real purchasing power.

I'm prepared to move quickly if we can address {asks}. Can we schedule a call this week to work through the numbers?`,
    Collegial: `Hope you're doing well. I wanted to follow up on the offer with some context from my side.

I've been comparing packages using adjusted value — a normalized figure that accounts for tax, cost of living, and benefits. On that basis, the current offer lands around $138,400 adjusted, while another option I'm weighing comes in at $156,200.

I remain very interested in this role. If there's flexibility on {asks}, I'd like to keep the process moving toward a signed offer.`,
    "Grateful but firm": `Thank you for making this process smooth and for keeping me updated throughout.

I've reviewed the package against my other active opportunities using adjusted value, and there's a gap I need to address before I can accept. The headline salary looks competitive, but after tax and cost-of-living adjustments, the real annual value is about $138,400 — roughly $17,800 below a remote option I'm also considering.

I'd appreciate exploring {asks} as a path to alignment. I'm motivated to close this if we can get there.`,
  },
  "Startup founder": {
    "Direct & confident": `I believe in what you're building — that's why I want to be straight with you about the numbers.

The offer's $165k base looks right for the market, but my adjusted value calculation — taxes, NYC cost of living, benefits gap — puts real purchasing power at $138,400. I have a remote option at $156,200 that I need to weigh honestly.

I'm not shopping this around. I want to join. But I need {asks} to make the economics work. If we can get there, I'm ready to sign this week.`,
    Collegial: `Really enjoyed our conversations about the product and where the team is headed — it's exactly the kind of work I want to be doing.

I ran the offer through a full adjusted-value model to make sure I'm making a clear-eyed decision. The headline comp is competitive, but once tax, housing, and benefits are normalized, the real annual value is closer to $138,400 — with a remote alternative at $156,200.

I'd love to make this work. Would you be open to discussing {asks}? I think we can find terms that reflect the value I'd bring early.`,
    "Grateful but firm": `Thank you for the offer and for sharing your vision for the company — it resonated with me immediately.

I want to be transparent: after running the full adjusted-value comparison, the package needs to move before I can commit. The headline base is strong, but New York tax and cost of living compress real value to about $138,400, while a remote option clears $156,200.

I'm not looking elsewhere — I want to be here. But I'd need movement on {asks}. Happy to walk through the math if that's useful.`,
  },
};

export function buildNegotiationEmail(
  audience: NegotiationAudience,
  tone: NegotiationTone,
  levers: NegotiationLever[],
) {
  const asks = formatAsks(levers);
  const body = bodies[audience][tone].replace("{asks}", asks);

  return {
    to: recipients[audience],
    subject: subjects[audience],
    body: `${greetings[audience]}\n\n${body}\n\n${closings[tone]}`,
  };
}

export const defaultLevers: NegotiationLever[] = [
  { id: "base", label: "Base salary", checked: true },
  { id: "401k", label: "401k match gap", checked: true },
  { id: "signing", label: "Signing bonus", checked: false },
  { id: "remote", label: "Remote flexibility", checked: true },
  { id: "equity", label: "Equity refresh", checked: false },
];
