export type SignalTone = "gold" | "teal" | "rose" | "slate";

export type PersonaPinKind = "current" | "offer" | "best";

export interface PersonaPin {
  label: string;
  location: string;
  value: string;
  kind: PersonaPinKind;
  nextStep?: string;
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

export interface PersonaPriority {
  label: string;
  value: number;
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
  focusDescription: string;
  priorities: PersonaPriority[];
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
    city: "Seattle, WA",
    offerCount: 3,
    adjustedValue: "$116,061",
    headlineSignal: "Epic Verona ($116.1k) chosen as best family fit",
    recommendation:
      "Epic in Verona, WI is recommended as your best fit ($116.1k adjusted) despite a lower adjusted value than Remote ($126.8k). Your priority weighting for top-tier family healthcare and Verona's school systems makes it the optimal choice. Negotiate base pay using your remote and NYC offers as leverage.",
    summary:
      "Four offers, one narrative: a $180k New York headline that collapses to $96.8k under progressive tax and Manhattan rent indexing, a $85.2k Seattle floor with a weak 401k match, and an Epic Verona offer that stands out for family fit despite trailing Remote's $126.8k peak.",
    pins: [
      { label: "Current job", location: "Seattle", value: "$85.2k", kind: "current", nextStep: "Leverage: Ask for a 401k match adjustment to match the market standard (6%)." },
      { label: "Offer A", location: "New York", value: "$96.8k", kind: "offer", nextStep: "Negotiate: Request a $25k signing bonus + housing stipend to offset the NYC tax/rent stack." },
      { label: "Offer B", location: "Remote", value: "$126.8k", kind: "offer", nextStep: "Hold: Excellent cash/WLB balance. Use as primary leverage to bump Verona's base." },
      { label: "Offer C", location: "Verona", value: "$116.1k", kind: "best", nextStep: "RECOMMENDED FIT (Family/Schools focus). Next step: Negotiate base to $185k using NYC/Remote numbers." },
    ],
    signals: [
      { label: "Verona Family Fit", tone: "gold" },
      { label: "NYC headline trap", tone: "rose" },
      { label: "Remote cash lead", tone: "teal" },
    ],
    stack: [
      { label: "Offer B", value: "$126,780", note: "+$41,542 vs Seattle floor — commute avoided, no rent penalty", weight: 100 },
      { label: "Offer C", value: "$116,061", note: "Epic Verona — top schools + 100% premium health coverage", weight: 88, highlight: true },
      { label: "Offer A", value: "$96,863", note: "$180k headline → $96.8k adjusted. State + city tax and rent erase the raise", weight: 62 },
      { label: "Current job", value: "$85,238", note: "Leverage baseline — 3% 401k match costs $4,230/yr vs market", weight: 48 },
    ],
    focusDescription: "Prioritizing family relocation stability, school districts, and high-coverage healthcare.",
    priorities: [
      { label: "Base Salary & Cash", value: 85 },
      { label: "Family & School Quality", value: 95 },
      { label: "Healthcare & Benefits", value: 90 },
      { label: "Work-Life Balance (WLB)", value: 60 },
    ],
  },
  {
    id: "priya",
    name: "Priya K.",
    title: "Product Manager",
    city: "Austin, TX",
    offerCount: 2,
    adjustedValue: "$120,145",
    headlineSignal: "SF $195k headline → $95k adjusted (−51%)",
    recommendation:
      "Do not anchor to the San Francisco number in negotiation — it's the steepest headline-to-adjusted drop in the set. Remote is the leverage play: +$16.9k in real annual value vs your Austin current job with zero relocation friction.",
    summary:
      "Austin is comfortable at $103.2k adjusted on a $158k package, but remote opens a $16.9k gap with a lower headline base. San Francisco's $195k headline is the cautionary tale — CA tax, rent indexing, and commute costs compress it to $95.2k, a 51% erosion.",
    pins: [
      { label: "Current job", location: "Austin", value: "$103.2k", kind: "current", nextStep: "Leverage: Request hybrid status (3 days remote) to recover commute time." },
      { label: "Offer A", location: "Remote", value: "$120.1k", kind: "best", nextStep: "RECOMMENDED FIT (WLB focus). Next step: Accept. Zero commute and low cost-of-living makes this the clear winner." },
      { label: "Offer B", location: "San Francisco", value: "$95.3k", kind: "offer", nextStep: "Decline: CA state tax and SF rent erase all headline value. Walking away is the safest move." },
    ],
    signals: [
      { label: "51% headline erosion", tone: "rose" },
      { label: "Remote +$16.9k", tone: "teal" },
      { label: "SF rent index crush", tone: "gold" },
    ],
    stack: [
      { label: "Offer A", value: "$120,145", note: "Best buying power — remote CoL boost + commute premium", weight: 100, highlight: true },
      { label: "Current job", value: "$103,226", note: "Stable Austin baseline, no remote flexibility premium", weight: 58 },
      { label: "Offer B", value: "$95,259", note: "$99.7k drop from SF headline — CA tax + SF rent penalty", weight: 38 },
    ],
    focusDescription: "Valuing time and remote flexibility. Heavy weighting on commute reduction and remote stipends.",
    priorities: [
      { label: "Remote Work Flexibility", value: 95 },
      { label: "Commute & Travel Time", value: 90 },
      { label: "Base Compensation", value: 60 },
      { label: "Work-Life Balance (WLB)", value: 85 },
    ],
  },
  {
    id: "jordan",
    name: "Jordan R.",
    title: "Finance Analyst",
    city: "New York, NY",
    offerCount: 4,
    adjustedValue: "$98,110",
    headlineSignal: "Chicago ($98.1k) chosen for growth runway",
    recommendation:
      "Offer A in Chicago is recommended as your best fit ($98.1k adjusted) due to top-tier career runway and company prestige, outperforming Offer C (Remote, $103.8k) which carries high startup stability risks. Negotiate base using your remote offer as leverage.",
    summary:
      "Several offers on paper. Chicago leads as our strategic choice ($98.1k adjusted) offering the strongest career runway and prestige, outranking a higher-paying but riskier remote startup offer.",
    pins: [
      { label: "Current job", location: "New York", value: "$71.5k", kind: "current", nextStep: "Leverage: Request a base salary review to align with market finance analyst rates." },
      { label: "Offer A", location: "Chicago", value: "$98.1k", kind: "best", nextStep: "RECOMMENDED FIT (Growth focus). Next step: Negotiate. Request $10k base bump or signing bonus to close the remote gap." },
      { label: "Offer B", location: "Boston", value: "$91.7k", kind: "offer", nextStep: "Hold: Competitive benefits but MA tax and rent limit the real upside vs Chicago." },
      { label: "Offer C", location: "Remote", value: "$103.8k", kind: "offer", nextStep: "Negotiate: Ask for equity upside or a documented progression plan before considering." },
      { label: "Offer D", location: "Washington, D.C.", value: "$81.5k", kind: "offer", nextStep: "Hold: DC progressive tax and congestion offset the policy-sector perks." },
    ],
    signals: [
      { label: "Chicago growth runway", tone: "gold" },
      { label: "NYC floor at $71.5k", tone: "rose" },
      { label: "Remote cash lead", tone: "teal" },
    ],
    stack: [
      { label: "Offer C", value: "$103,771", note: "Best purchasing power — remote CoL boost + zero commute penalty", weight: 100 },
      { label: "Offer A", value: "$98,110", note: "Chicago growth leader — IL tax savings + rent relief vs Manhattan", weight: 88, highlight: true },
      { label: "Offer B", value: "$91,728", note: "Boston benefits are strong, MA flat tax and housing drag limit upside", weight: 74 },
      { label: "Offer D", value: "$81,457", note: "Policy-sector upside, DC progressive tax and congestion limit value", weight: 52 },
      { label: "Current job", value: "$71,450", note: "Lowest adjusted value — NYC tax + rent compress take-home", weight: 40 },
    ],
    focusDescription: "Avoiding one-time signing bonus traps. Focuses on stable recurring base pay and career growth.",
    priorities: [
      { label: "Stable Recurring Base", value: 85 },
      { label: "Career Growth & Runway", value: 80 },
      { label: "Prestige & Brand", value: 70 },
      { label: "Work-Life Balance (WLB)", value: 50 },
    ],
  },
  {
    id: "sofia",
    name: "Sofia M.",
    title: "Marketing Director",
    city: "Nashville, TN",
    offerCount: 2,
    adjustedValue: "$112,451",
    headlineSignal: "Staying put wins — both moves cost $10k–$27k",
    recommendation:
      "The best offer is the one she already has. Chicago and LA look like career upgrades on title alone — relocation math, coastal tax stacks, and LA gridlock erase the premium. Nashville wins by $10.3k over Chicago and $27.2k over LA.",
    summary:
      "Nashville at $112.4k adjusted is the leader — low cost-of-living indexing and no relocation drag keep purchasing power high. Chicago's $165k headline becomes $102.0k after IL tax and move costs. LA's brand appeal fades: $27.2k less than staying put once CA tax and housing crush run.",
    pins: [
      { label: "Current job", location: "Nashville", value: "$112.5k", kind: "best", nextStep: "RECOMMENDED FIT (Family focus). Next step: Stay put. Negotiate a local base increase using the Chicago offer as leverage." },
      { label: "Offer A", location: "Chicago", value: "$102.1k", kind: "offer", nextStep: "Negotiate: Request a $15k relocation allowance and base bump to offset IL flat tax." },
      { label: "Offer B", location: "Los Angeles", value: "$85.2k", kind: "offer", nextStep: "Decline: LA housing cost and traffic commute drag render the brand upgrade highly dilutive." },
    ],
    signals: [
      { label: "Staying wins", tone: "teal" },
      { label: "LA −$27.2k vs Nashville", tone: "rose" },
      { label: "Negotiate in place", tone: "gold" },
    ],
    stack: [
      { label: "Current job", value: "$112,451", note: "Highest adjusted value — low CoL, no state tax, strong local purchasing power", weight: 100, highlight: true },
      { label: "Offer A", value: "$102,074", note: "−$10,377 vs staying — IL flat tax + relocation erode the upgrade", weight: 68 },
      { label: "Offer B", value: "$85,202", note: "−$27,249 vs staying — CA tax + LA housing + gridlock commute crush brand", weight: 44 },
    ],
    focusDescription: "Prioritizing family stability and local community. Strong aversion to relocation costs and disruptions.",
    priorities: [
      { label: "Family Stability & Community", value: 95 },
      { label: "Location Cost-of-Living", value: 90 },
      { label: "Work-Life Balance (WLB)", value: 80 },
      { label: "Prestige & Brand", value: 40 },
    ],
  },
  {
    id: "derek",
    name: "Derek W.",
    title: "Sales Manager",
    city: "Seattle, WA",
    offerCount: 3,
    adjustedValue: "$127,914",
    headlineSignal: "SF ($127.9k) chosen for sales territory growth",
    recommendation:
      "Offer A in San Francisco is recommended as your best fit ($127.9k adjusted) due to enterprise sales territory growth and uncapped OTE headroom, outperforming Offer C (Remote, $153.3k) where sales upside is limited. Negotiate base salary and signing bonus using Remote as leverage.",
    summary:
      "OTE-heavy packages are tough to weigh. SF's OTE headline adjusts to $127.9k, but is recommended as our best fit due to enterprise sales territory potential, outranking a higher remote baseline with lower commission headroom.",
    pins: [
      { label: "Current job", location: "Seattle", value: "$114.7k", kind: "current", nextStep: "Leverage: Ask for commission tier acceleration based on stable performance." },
      { label: "Offer A", location: "San Francisco", value: "$127.9k", kind: "best", nextStep: "RECOMMENDED FIT (Sales headroom focus). Next step: Negotiate. Ask for a $20k signing bonus + remote travel stipends." },
      { label: "Offer B", location: "Denver", value: "$116.7k", kind: "offer", nextStep: "Negotiate: Request a commission structure adjustment to match the SF OTE baseline." },
      { label: "Offer C", location: "Remote", value: "$153.3k", kind: "offer", nextStep: "Hold: Top cash, but lacks the enterprise territory ceiling of the SF headquarters." },
    ],
    signals: [
      { label: "SF Enterprise Lead", tone: "gold" },
      { label: "SF tax + rent: −$157k", tone: "rose" },
      { label: "Remote cash lead", tone: "teal" },
    ],
    stack: [
      { label: "Offer C", value: "$153,251", note: "Best buying power — remote CoL boost + zero commute penalty", weight: 100 },
      { label: "Offer A", value: "$127,914", note: "$285k OTE headline — SF tax and rent drag compress realized value", weight: 93, highlight: true },
      { label: "Offer B", value: "$116,748", note: "Denver lifestyle Contender, −$11.1k behind SF", weight: 62 },
      { label: "Current job", value: "$114,731", note: "Strong Seattle anchor — no state income tax + solid territory mix", weight: 78 },
    ],
    focusDescription: "Targeting high commission headroom and OTE upside. Prioritizes sales territory growth and quota headroom.",
    priorities: [
      { label: "OTE & Commission Upside", value: 90 },
      { label: "Sales Territory & Quota Room", value: 85 },
      { label: "Career Growth & Runway", value: 75 },
      { label: "Remote Work Stipend", value: 60 },
    ],
  },
  {
    id: "zoe",
    name: "Zoe K.",
    title: "Investment Banking Analyst",
    city: "Atlanta, GA",
    offerCount: 3,
    adjustedValue: "$94,990",
    headlineSignal: "Seattle ($95k) chosen for boutique IB prestige",
    recommendation:
      "Offer B in Seattle is recommended as your best fit ($95k adjusted) due to boutique IB brand prestige and invaluable in-person analyst mentorship, outperforming Remote ($96.2k) which lacks early career runway. Negotiate relocation assistance to offset Seattle housing costs.",
    summary:
      "Zoe's Atlanta IB intern baseline of $55.2k is her floor. We recommend Seattle's $145k boutique IB offer ($95k adjusted) for brand runway and mentorship, outranking a slightly higher remote corporate finance role.",
    pins: [
      { label: "Current job", location: "Atlanta", value: "$55.3k", kind: "current", nextStep: "Hold: Intern baseline. Use the FT analyst conversion offer to secure full benefits." },
      { label: "Offer A", location: "Atlanta", value: "$76.3k", kind: "offer", nextStep: "Negotiate: Request a 6% 401k match and signing bonus to offset the hybrid commute drag." },
      { label: "Offer B", location: "Seattle", value: "$95.0k", kind: "best", nextStep: "RECOMMENDED FIT (Prestige focus). Next step: Negotiate. Ask for relocation assistance to offset Seattle housing costs." },
      { label: "Offer C", location: "Remote", value: "$96.2k", kind: "offer", nextStep: "Hold: Good cash but lacks the in-person analyst mentorship crucial for early career runway." },
    ],
    signals: [
      { label: "Seattle IB Brand prestige", tone: "gold" },
      { label: "Seattle housing cost", tone: "rose" },
      { label: "Remote cash lead", tone: "teal" },
    ],
    stack: [
      { label: "Offer C", value: "$96,150", note: "Best purchasing power — remote CoL boost + zero commute penalty", weight: 100 },
      { label: "Offer B", value: "$94,990", note: "$145k headline → $94.9k adjusted. Seattle housing penalty erodes boutique IB pay", weight: 88, highlight: true },
      { label: "Offer A", value: "$76,270", note: "+$20,990 vs intern baseline — full-time benefits + hybrid flexibility", weight: 62 },
      { label: "Current job", value: "$55,280", note: "Atlanta IB intern baseline — high commute cost + minimal student perks", weight: 48 },
    ],
    focusDescription: "Focused on brand prestige and career growth as a new grad. Prioritizes growth runway over early WLB.",
    priorities: [
      { label: "Prestige & Career Runway", value: 100 },
      { label: "Compensation & Bonus Room", value: 80 },
      { label: "Mentorship & Network", value: 90 },
      { label: "Work-Life Balance (WLB)", value: 20 },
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
      "Explain this offer in plain English. Break down base, bonus, equity, benefits, tax drag (modeled), cost of living, and any risk flags. Tell me which parts improve the real value and which parts hide the downside.",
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
    question: "How is adjusted value different from salary?",
    answer:
      "Adjusted value applies a modeled tax drag (the purchasing-power penalty of each metro's tax regime vs a low-tax baseline), your city's cost-of-living index, the dollar value of employer benefits (401k match, health premium, paid leave), and commute or remote flexibility. The result is a single number that lets you compare any offer to any other offer on equal terms. Note: the tax drag figure is not total income tax — it captures the location-specific delta.",
  },
  {
    question: "Is this a financial advisor or tax tool?",
    answer:
      "No. What's My Offer is a decision-clarity tool. The numbers we produce are modeled estimates based on publicly available data (Tax Foundation, C2ER, BLS). We are not a licensed financial advisor. For binding tax guidance, consult a CPA.",
  },
  {
    question: "Where does the tax and cost-of-living data come from?",
    answer:
      "Tax drag estimates are modeled from Tax Foundation 2026 progressive rate structures and publicly available state/local schedules. Cost-of-living figures reference C2ER COLI quarterly benchmarks. Benefits benchmarks are derived from BLS employer survey data. These are directional inputs for comparison, not binding tax advice.",
  },
  {
    question: "What counts as an 'offer'?",
    answer:
      "Any compensation package you're considering — your current role, a competing offer, an accepted letter, or a hypothetical scenario. Your current job is always the baseline; you add whatever else is in your decision window.",
  },
  {
    question: "Is my data stored or shared?",
    answer:
      "Yes — we store your offer inputs securely so we can run reports, keep your workspace persistent, and power negotiation tools. Your data is private to your account, never sold, and never used to train third-party models. You can delete individual offers or wipe all account data at any time from settings; when you finish your decision, we'll surface an obvious path to remove everything. See /privacy for details.",
  },
  {
    question: "When does the product launch?",
    answer:
      "Sign in at whatsmyoffer.com/login to access your workspace. Teaser reports are free; full decision reports unlock with a $15 Decision Pass (50% launch discount from $30).",
  },
];
