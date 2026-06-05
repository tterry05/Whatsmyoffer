export type SignalTone = "gold" | "teal" | "rose" | "slate";

export type PersonaPinKind = "current" | "offer" | "best";

export interface PersonaPin {
  label: string;
  location: string;
  value: string;
  kind: PersonaPinKind;
}

export interface PersonaRanking {
  label: string;
  value: string;
  note: string;
  weight: number;
  highlight?: boolean;
}

export interface PersonaSignal {
  label: string;
  tone: SignalTone;
}

export interface Persona {
  id: string;
  name: string;
  title: string;
  city: string;
  offerCount: number;
  adjustedValue: string;
  headlineSignal: string;
  recommendation: string;
  summary: string;
  pins: PersonaPin[];
  signals: PersonaSignal[];
  stack: PersonaRanking[];
}

export interface ProofPoint {
  value: string;
  label: string;
  description: string;
}

export interface StepItem {
  title: string;
  description: string;
}

export interface ReportRow {
  label: string;
  adjustedValue: string;
  callout: string;
  risk: string;
  tone: SignalTone;
}

export const audienceOptions = ["recruiter", "hiring_manager", "hr"] as const;
export type Audience = (typeof audienceOptions)[number];

export const toneOptions = ["professional", "assertive", "warm"] as const;
export type Tone = (typeof toneOptions)[number];

export const exportTabs = ["negotiate", "understand", "decide"] as const;
export type ExportTab = (typeof exportTabs)[number];

export interface FAQItem {
  question: string;
  answer: string;
}

export const personas: Persona[] = [
  {
    id: "marcus",
    name: "Marcus T.",
    title: "Senior Software Engineer",
    city: "Chicago, IL",
    offerCount: 3,
    adjustedValue: "$178,200",
    headlineSignal: "$50,200 spread — remote clears NYC by $36k",
    recommendation:
      "Lead with the 401k match gap and the NYC tax stack. Remote wins on purchasing power; New York's $180k headline is a $38k illusion after state tax and rent indexing.",
    summary:
      "Four offers, one narrative: a $180k New York headline that collapses under progressive tax and Manhattan rent indexing, a $128k Chicago floor with a weak 401k match, and a remote option that clears $178k once commute friction flips to a flexibility premium.",
    pins: [
      { label: "Current job", location: "Chicago", value: "$128k", kind: "current" },
      { label: "Offer A", location: "New York", value: "$142k", kind: "offer" },
      { label: "Offer B", location: "Remote", value: "$178.2k", kind: "best" },
      { label: "Offer C", location: "Seattle", value: "$151k", kind: "offer" },
    ],
    signals: [
      { label: "$50k purchasing-power spread", tone: "gold" },
      { label: "NYC headline trap", tone: "rose" },
      { label: "Remote CoL premium", tone: "teal" },
    ],
    stack: [
      { label: "Offer B", value: "$178,200", note: "+$50,200 vs Chicago floor — commute avoided, no rent penalty", weight: 100, highlight: true },
      { label: "Offer C", value: "$151,000", note: "Big-tech brand, −$27k behind remote after WA tax + housing drag", weight: 72 },
      { label: "Offer A", value: "$142,000", note: "$180k headline → $142k adjusted. State + city tax erases the raise", weight: 62 },
      { label: "Current job", value: "$128,000", note: "Leverage baseline — 3% 401k match costs $5,800/yr vs market", weight: 48 },
    ],
  },
  {
    id: "priya",
    name: "Priya K.",
    title: "Product Manager",
    city: "Austin, TX",
    offerCount: 2,
    adjustedValue: "$178,400",
    headlineSignal: "SF $195k headline → $108k adjusted (−44%)",
    recommendation:
      "Do not anchor to the San Francisco number in negotiation — it's the steepest headline-to-adjusted drop in the demo set. Remote is the leverage play: +$46,400 in real annual value with zero relocation friction.",
    summary:
      "Austin is comfortable at $132k adjusted, but remote opens a $46k gap with no state income tax penalty and a documented flexibility stipend. San Francisco's $195k headline is the cautionary tale — progressive CA tax and Bay Area rent indexing compress it to $108k, a 44% erosion.",
    pins: [
      { label: "Current job", location: "Austin", value: "$132k", kind: "current" },
      { label: "Offer A", location: "Remote", value: "$178.4k", kind: "best" },
      { label: "Offer B", location: "San Francisco", value: "$108k", kind: "offer" },
    ],
    signals: [
      { label: "44% headline erosion", tone: "rose" },
      { label: "Remote +$46.4k", tone: "teal" },
      { label: "SF rent index crush", tone: "gold" },
    ],
    stack: [
      { label: "Offer A", value: "$178,400", note: "Best buying power — remote CoL boost + commute premium", weight: 100, highlight: true },
      { label: "Current job", value: "$132,000", note: "Stable Austin baseline, no remote flexibility premium", weight: 58 },
      { label: "Offer B", value: "$108,000", note: "$87k headline gap from remote — CA tax + SF rent penalty", weight: 38 },
    ],
  },
  {
    id: "jordan",
    name: "Jordan R.",
    title: "Finance Analyst",
    city: "New York, NY",
    offerCount: 4,
    adjustedValue: "$158,400",
    headlineSignal: "$53,400 swing — signing bonuses mask weak recurring base",
    recommendation:
      "Chicago is the clear winner at $158k adjusted. Two offers lean on one-time signing bonuses that don't repeat — flag those in negotiation and lead with the $53k gap between Chicago and your NYC floor.",
    summary:
      "Five offers on paper, one honest ranking: Chicago leads by $53k over the New York baseline. Boston and DC offer policy upside but can't close the tax-and-rent gap. Remote nearly matches Chicago — only $9k behind without the relocation cost.",
    pins: [
      { label: "Current job", location: "New York", value: "$105k", kind: "current" },
      { label: "Offer A", location: "Chicago", value: "$158.4k", kind: "best" },
      { label: "Offer B", location: "Boston", value: "$138k", kind: "offer" },
      { label: "Offer C", location: "Remote", value: "$149k", kind: "offer" },
      { label: "Offer D", location: "Washington, D.C.", value: "$118k", kind: "offer" },
    ],
    signals: [
      { label: "Bonus-heavy traps", tone: "gold" },
      { label: "$53k top spread", tone: "teal" },
      { label: "NYC floor at $105k", tone: "rose" },
    ],
    stack: [
      { label: "Offer A", value: "$158,400", note: "+$53,400 vs NYC — IL tax savings + rent relief vs Manhattan", weight: 100, highlight: true },
      { label: "Offer C", value: "$149,000", note: "Remote closes most of the gap — only $9k behind Chicago", weight: 88 },
      { label: "Offer B", value: "$138,000", note: "Boston benefits are strong, MA tax drag still costs $21k", weight: 74 },
      { label: "Offer D", value: "$118,000", note: "Policy-sector upside, DC congestion + tax stack limits value", weight: 52 },
      { label: "Current job", value: "$105,000", note: "Lowest adjusted value — NYC tax + rent compress take-home", weight: 40 },
    ],
  },
  {
    id: "sofia",
    name: "Sofia M.",
    title: "Marketing Director",
    city: "Nashville, TN",
    offerCount: 2,
    adjustedValue: "$168,100",
    headlineSignal: "Staying put wins — both moves cost $26k–$50k",
    recommendation:
      "The best offer is the one she already has. Chicago and LA both look like career upgrades on title alone — relocation math and coastal tax stacks erase the premium entirely. Use this as leverage to negotiate a raise in place.",
    summary:
      "Nashville at $168k adjusted is the leader — low cost-of-living indexing and no relocation drag keep purchasing power high. Chicago's $165k headline becomes $142k after IL tax and move costs. LA's brand appeal fades fast: $50k less than staying put once CA progressive tax and housing crush run.",
    pins: [
      { label: "Current job", location: "Nashville", value: "$168.1k", kind: "best" },
      { label: "Offer A", location: "Chicago", value: "$142k", kind: "offer" },
      { label: "Offer B", location: "Los Angeles", value: "$118k", kind: "offer" },
    ],
    signals: [
      { label: "Staying wins", tone: "teal" },
      { label: "LA −$50k vs Nashville", tone: "rose" },
      { label: "Negotiate in place", tone: "gold" },
    ],
    stack: [
      { label: "Current job", value: "$168,100", note: "Highest adjusted value — low CoL, strong local purchasing power", weight: 100, highlight: true },
      { label: "Offer A", value: "$142,000", note: "−$26,100 vs staying — IL tax + relocation erode the headline", weight: 68 },
      { label: "Offer B", value: "$118,000", note: "−$50,100 vs staying — CA tax + LA housing crush the brand premium", weight: 44 },
    ],
  },
  {
    id: "derek",
    name: "Derek W.",
    title: "Sales Manager",
    city: "Seattle, WA",
    offerCount: 3,
    adjustedValue: "$198,500",
    headlineSignal: "$285k OTE → $198k adjusted — commission opacity risk",
    recommendation:
      "SF leads on adjusted value, but remote is only $9,500 behind without the coastal tax-and-rent stack. Push for base clarity on OTE before signing — the $87k gap between headline and adjusted is the largest commission-related erosion in the set.",
    summary:
      "OTE-heavy packages are the hardest to compare. San Francisco's $285k OTE headline becomes $198k once progressive CA tax, SF rent indexing, and commission realization risk are modeled. Remote nearly matches at $189k with zero coastal penalty. Denver trades $42k in value for lifestyle simplicity.",
    pins: [
      { label: "Current job", location: "Seattle", value: "$172k", kind: "current" },
      { label: "Offer A", location: "San Francisco", value: "$198.5k", kind: "best" },
      { label: "Offer B", location: "Denver", value: "$156k", kind: "offer" },
      { label: "Offer C", location: "Remote", value: "$189k", kind: "offer" },
    ],
    signals: [
      { label: "OTE paper upside", tone: "gold" },
      { label: "SF tax + rent: −$87k", tone: "rose" },
      { label: "Remote −$9.5k from leader", tone: "teal" },
    ],
    stack: [
      { label: "Offer A", value: "$198,500", note: "$285k OTE headline — still leads after CA tax + rent drag", weight: 100, highlight: true },
      { label: "Offer C", value: "$189,000", note: "Only $9,500 behind SF — no coastal penalty, full flexibility", weight: 93 },
      { label: "Current job", value: "$172,000", note: "Strong Seattle anchor — WA tax + solid territory mix", weight: 78 },
      { label: "Offer B", value: "$156,000", note: "Denver lifestyle win, −$42k vs SF on adjusted value", weight: 62 },
    ],
  },
];

export const proofPoints: ProofPoint[] = [
  {
    value: "Baseline",
    label: "current job stays in the model",
    description:
      "The user enters their current job first so every new offer has a real baseline, not an imaginary one.",
  },
  {
    value: "5",
    label: "new offers can be compared at once",
    description:
      "The decision window stays visible across the entire set, which keeps the best option from hiding in a spreadsheet.",
  },
  {
    value: "40+",
    label: "data points shape each offer",
    description:
      "Taxes, location, benefits, growth, work structure, and risk signals all contribute to the adjusted value.",
  },
  {
    value: "1",
    label: "number to anchor the decision",
    description:
      "Adjusted Value collapses the complexity into a single purchasing-power figure the user can compare and negotiate from.",
  },
];

export const steps: StepItem[] = [
  {
    title: "Enter current job & new offers",
    description:
      "Upload the letter or paste the details. The app starts with the current job so every comparison has a real baseline.",
  },
  {
    title: "Weight the signals that matter",
    description:
      "Adjust the importance of compensation, benefits, work-life balance, growth, location, stability, and culture before the report runs.",
  },
  {
    title: "See the adjusted value and negotiate",
    description:
      "The report shows the true value, the hidden risk, and the exact leverage point to use in your next conversation.",
  },
];

export const reportRows: ReportRow[] = [
  {
    label: "Current Job (Baseline)",
    adjustedValue: "$141,000",
    callout: "Strong baseline, but the growth curve is flat.",
    risk: "Limited raise cadence",
    tone: "slate",
  },
  {
    label: "Offer A / Remote option",
    adjustedValue: "$162,400",
    callout: "Best purchasing power after taxes and location.",
    risk: "Lower in-office visibility",
    tone: "teal",
  },
  {
    label: "Offer B / High-brand office role",
    adjustedValue: "$145,200",
    callout: "Headline salary looks strong, but CoL compresses it fast.",
    risk: "High rent pressure",
    tone: "gold",
  },
];

export const negotiationCopy: Record<Audience, Record<Tone, string>> = {
  recruiter: {
    professional:
      "Thanks for sending the offer over. After comparing the total package against my current role and a competing option, I need the base closer to $200k to make the move work. If we can close that gap, I would be excited to move forward.",
    assertive:
      "I appreciate the offer, but the adjusted value still trails my current role. I need the base to move meaningfully before I can commit, and I want to be direct about that so we can see whether there's a fit.",
    warm:
      "Thank you again for the offer and for all the context you've shared. I like the team and the opportunity, but the numbers are a little short of where I need them to be. If there's room to improve the base, I'd love to keep the conversation going.",
  },
  hiring_manager: {
    professional:
      "I really enjoyed our conversations and I am excited about the team. The package is compelling, but the adjusted value still leaves a gap, and I would need more base salary to make this move make sense.",
    assertive:
      "I want to be transparent: the package needs to move on base before I can seriously consider it. If we can address that gap, I would be much closer to yes.",
    warm:
      "I appreciated meeting the team and learning more about the role. I am excited by the work, but the package is a bit below my target after I compare it with my current situation. If there is flexibility on base, I'd love to keep talking.",
  },
  hr: {
    professional:
      "Thanks for coordinating the offer process. I reviewed the package in the context of my current compensation and another active opportunity, and I would need a higher base to make the move work.",
    assertive:
      "The current package does not meet the adjusted value I need. If the company can improve the base, I'm happy to keep moving.",
    warm:
      "Thank you for making the process smooth. I am enthusiastic about the role, but the current package is a little short after I compare it to my current job. If there is flexibility, I would love to explore it.",
  },
};

export const negotiationLevers = [
  "Use the strongest competing offer as leverage, not the entire stack of details.",
  "Lead with adjusted value, then explain the gap in base, benefits, or location.",
  "Stay calm and factual: the goal is to close the gap, not to win an argument.",
];

export const aiExports: Record<
  ExportTab,
  { label: string; description: string; prompt: string; note: string }
> = {
  negotiate: {
    label: "Talk to your AI about negotiating",
    description: "Bring the adjusted value, the signal gaps, and the counteroffer target into one prompt.",
    prompt:
      "You are a compensation strategist. Compare my current job to my top offer using adjusted value, taxes, cost of living, benefits, and growth signals. Write a recruiter email that asks for a stronger base salary and keeps the tone professional.",
    note: "Best when you want a ready-to-send message and a clear ask.",
  },
  understand: {
    label: "Understand what the report means",
    description: "Use the prompt when you want a plain-English breakdown of why the adjusted value moved.",
    prompt:
      "Explain this offer in plain English. Break down base, bonus, equity, benefits, tax impact, cost of living, and any risk flags. Tell me which parts improve the real value and which parts hide the downside.",
    note: "Best for learning what actually changed the number.",
  },
  decide: {
    label: "Help me decide between offers",
    description: "Compare the top options side by side and have the model explain the trade-off clearly.",
    prompt:
      "I have multiple offers and one current job. Compare the adjusted values, the hidden value callouts, and the risk flags. Then tell me which offer I should accept and what I should negotiate before signing.",
    note: "Best for sorting through a final decision window.",
  },
};

export const faqItems: FAQItem[] = [
  {
    question: "What is Adjusted Value?",
    answer:
      "Adjusted Value is the single yearly number that reflects what an offer is actually worth after taxes, benefits, work structure, and cost of living are considered together.",
  },
  {
    question: "Is this only for US offers?",
    answer:
      "Yes. The product is tuned for the US market because tax, benefits, and cost-of-living rules vary enough that US-specific guidance matters.",
  },
  {
    question: "Why compare against your current job?",
    answer:
      "Because the best comparison starts with the job you already have. Treating it as your baseline keeps every new opportunity grounded in a real comparison.",
  },
  {
    question: "What does the AI export do?",
    answer:
      "It packages the offer details, the adjusted values, and the relevant trade-offs into a ready-to-paste prompt for another AI tool so the user can keep exploring the decision.",
  },
  {
    question: "How does the negotiation help?",
    answer:
      "It turns the best offer comparison into a clean email or talking points so the user can ask for a better package without rebuilding the case from scratch.",
  },
];
