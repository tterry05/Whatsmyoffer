export type MetricTone = "gold" | "teal" | "rose" | "slate";

export interface PinAdjustment {
  label: string;
  value: number;
  tone: MetricTone;
}

export interface PinProfile {
  summary: string;
  signals: string[];
  sourceNotes: string[];
  adjustments: PinAdjustment[];
}

const makeProfile = (
  summary: string,
  signals: string[],
  sourceNotes: string[],
  taxes: number,
  costOfLiving: number,
  benefits: number,
  flex: number,
): PinProfile => ({
  summary,
  signals,
  sourceNotes,
  adjustments: [
    { label: "Taxes", value: taxes, tone: "rose" },
    { label: "Cost of living", value: costOfLiving, tone: costOfLiving >= 0 ? "teal" : "rose" },
    { label: "Benefits", value: benefits, tone: "teal" },
    { label: "Flex / commute", value: flex, tone: flex >= 0 ? "teal" : "rose" },
  ],
});

export const mapPinProfiles: Record<string, Record<string, PinProfile>> = {
  marcus: {
    "Current job": makeProfile(
      "Chicago baseline holds at $128k adjusted — but a 3% 401k match against a 6% market rate quietly costs $5,800/yr, and IL progressive tax pulls another $22k from gross.",
      ["Below-market 401k", "IL tax drag", "Stable WLB"],
      [
        "401k match gap vs market: −$5,800/yr in foregone employer contribution",
        "IL state + local effective rate erodes $22k from headline gross",
        "Daily commute friction modeled at $1,040/yr in time + transit cost",
      ],
      -22000,
      3000,
      9000,
      1000,
    ),
    "Offer A": makeProfile(
      "$180k headline in New York compresses to $142k adjusted — the single largest tax-and-rent penalty in Marcus's set. State + city progressive rates and Manhattan rent indexing consume $50k of apparent upside.",
      ["NYC headline trap", "High rent pressure", "Strong title signal"],
      [
        "NY state + NYC local tax stack: −$38,400/yr on full comp package",
        "Manhattan rent index penalty vs Chicago baseline: −$12,200/yr",
        "Headline base ranks #1 on paper — adjusted value ranks #3",
      ],
      -38000,
      -12000,
      11000,
      500,
    ),
    "Offer B": makeProfile(
      "Remote clears the field at $178k adjusted — a $50,200 swing from Chicago driven by eliminated commute friction, zero rent-market penalty, and a documented remote stipend that converts to real purchasing power.",
      ["Commute avoided", "CoL premium", "Flex stipend"],
      [
        "No metro rent penalty — remote CoL index adds +$22,000 to adjusted value",
        "Commute elimination (45 min each way): +$6,200/yr in recovered time value",
        "Highest purchasing power in set — $36,200 ahead of NYC headline offer",
      ],
      -21000,
      22000,
      10000,
      6000,
    ),
    "Offer C": makeProfile(
      "Seattle carries big-tech brand equity, but WA tax drag and housing index pressure leave it $27,200 behind remote — brand premium doesn't close the economics gap.",
      ["Big-tech brand", "WA tax drag", "Housing pressure"],
      [
        "WA state tax on full comp: −$24,000/yr effective drag",
        "Seattle housing index vs national median: −$8,400/yr purchasing-power loss",
        "Strong benefits package (+$10k) insufficient to offset location penalty",
      ],
      -24000,
      4000,
      10000,
      1000,
    ),
  },
  priya: {
    "Current job": makeProfile(
      "Austin baseline at $132k adjusted is comfortable — TX has no state income tax, but the absence of remote flexibility premium and a flat growth trajectory cap long-term upside.",
      ["No state income tax", "Stable role", "Flat growth curve"],
      [
        "TX zero state income tax preserves take-home vs coastal markets",
        "No remote flexibility stipend — −$4,200/yr vs documented remote packages",
        "Comfortable baseline, but $46,400 behind top remote option",
      ],
      -17000,
      4000,
      9000,
      1500,
    ),
    "Offer A": makeProfile(
      "Remote jumps to $178k adjusted — a $46,400 swing from Austin driven by CoL premium indexing, eliminated commute, and a flexibility stipend that coastal offers never match.",
      ["Best buying power", "Commute avoided", "Growth ceiling"],
      [
        "Remote CoL boost vs Austin baseline: +$24,000/yr in purchasing-power gain",
        "Commute elimination premium: +$4,200/yr in recovered time + transit",
        "Clearest growth trajectory in set — fast-track path with equity refresh signal",
      ],
      -18000,
      24000,
      11000,
      3900,
    ),
    "Offer B": makeProfile(
      "$195k San Francisco headline collapses to $108k adjusted — a 44% erosion, the steepest headline-to-adjusted drop across all demo scenarios. Progressive CA tax and Bay Area rent indexing are the primary drivers.",
      ["44% headline erosion", "SF rent crush", "CA tax stack"],
      [
        "CA progressive tax on $195k gross: −$31,200/yr effective rate drag",
        "SF rent index vs national median: −$28,400/yr housing cost penalty",
        "Headline ranks highest in set — adjusted value ranks dead last",
      ],
      -31000,
      -28000,
      12000,
      800,
    ),
  },
  jordan: {
    "Current job": makeProfile(
      "New York baseline at $105k adjusted is the floor — Manhattan tax stack and rent indexing compress a seemingly stable finance role into the lowest purchasing power in the comparison set.",
      ["NYC floor", "Tax + rent crush", "Baseline leverage"],
      [
        "NY state + NYC local effective rate: −$27,000/yr on current comp",
        "Manhattan rent index penalty: −$14,000/yr vs national median",
        "Signing bonuses on competing offers don't repeat — recurring base matters more",
      ],
      -27000,
      -14000,
      8000,
      600,
    ),
    "Offer A": makeProfile(
      "Chicago leads at $158k adjusted — a $53,400 swing from the NYC floor. IL tax savings, rent relief, and a cleaner recurring base structure outperform bonus-heavy alternatives.",
      ["Cleanest recurring base", "IL tax savings", "Rent relief"],
      [
        "IL tax savings vs NYC baseline: +$9,200/yr in effective rate difference",
        "Chicago rent index relief vs Manhattan: +$11,400/yr in housing cost gain",
        "Recurring base beats one-time signing bonus — bonus doesn't compound yearly",
      ],
      -18000,
      11000,
      10000,
      1100,
    ),
    "Offer B": makeProfile(
      "Boston lands mid-pack at $138k — strong benefits (+$11k modeled) offset partially by MA progressive tax and tight rent market, leaving it $20k behind Chicago.",
      ["Strong benefits", "MA tax drag", "Stable market"],
      [
        "MA state tax on full comp package: −$21,000/yr effective drag",
        "Boston rent index vs Chicago: −$6,200/yr housing cost differential",
        "Benefits package above market for role level — +$11,000/yr modeled value",
      ],
      -21000,
      2000,
      11000,
      800,
    ),
    "Offer C": makeProfile(
      "Remote at $149k closes most of the gap to Chicago — only $9,400 behind the leader with zero relocation friction and a documented flexibility premium.",
      ["Commute avoided", "Flex premium", "Near-leader value"],
      [
        "Remote CoL boost: +$18,000/yr vs NYC baseline purchasing power",
        "Commute elimination: +$4,300/yr in time + transit recovery",
        "Only $9,400 behind Chicago — without relocation cost or lease break risk",
      ],
      -17500,
      18000,
      9500,
      4300,
    ),
    "Offer D": makeProfile(
      "DC at $118k offers policy-sector career upside, but federal district tax drag and congestion costs keep it near the bottom — only $13k above the NYC floor.",
      ["Policy upside", "DC tax drag", "Congestion costs"],
      [
        "DC effective tax rate on full comp: −$24,000/yr drag vs low-tax states",
        "Congestion + transit cost index: −$3,200/yr in commute friction",
        "Policy-sector brand signal positive — economics don't support the move",
      ],
      -24000,
      -2500,
      10000,
      500,
    ),
  },
  sofia: {
    "Current job": makeProfile(
      "Nashville at $168k adjusted is the leader — low cost-of-living indexing, no relocation drag, and strong local purchasing power make staying put the highest-value decision in the set.",
      ["Best adjusted value", "Low CoL advantage", "No move needed"],
      [
        "Nashville COL index vs national median: +$12,000/yr purchasing-power gain",
        "Zero relocation cost — no lease break, no moving premium, no tax residency shift",
        "Highest adjusted value in set — both competing offers trail by $26k–$50k",
      ],
      -14000,
      12000,
      11000,
      2600,
    ),
    "Offer A": makeProfile(
      "Chicago at $142k adjusted is $26,100 behind staying in Nashville — IL tax indexing and relocation friction erase the title upgrade entirely.",
      ["Title upgrade illusion", "IL tax hit", "Relocation drag"],
      [
        "IL state tax vs TN zero state income tax: −$19,000/yr effective drag",
        "Relocation premium (lease break + move): −$4,800 one-time, amortized over 12 months",
        "Growth curve signal flat — title bump doesn't compensate for value loss",
      ],
      -19000,
      3000,
      10000,
      900,
    ),
    "Offer B": makeProfile(
      "Los Angeles at $118k is $50,100 behind Nashville — the largest stay-vs-move delta in the demo. CA progressive tax and LA housing crush consume the entire brand premium.",
      ["LA brand illusion", "CA tax stack", "Housing crush"],
      [
        "CA progressive tax on marketing director comp: −$28,000/yr effective drag",
        "LA housing index vs Nashville: −$22,000/yr rent + ownership cost penalty",
        "Biggest value loss in set — brand prestige doesn't offset economics",
      ],
      -28000,
      -22000,
      11000,
      1200,
    ),
  },
  derek: {
    "Current job": makeProfile(
      "Seattle at $172k adjusted is a strong anchor — WA tax structure and solid territory mix keep purchasing power high, but SF's OTE upside creates a $26k gap that's hard to ignore.",
      ["Strong territory mix", "WA tax structure", "Solid benefits"],
      [
        "WA state tax on sales comp: −$20,500/yr effective drag on OTE realization",
        "Territory mix and quota attainment history support 85% commission realization",
        "Hard to beat without SF-level OTE upside — but SF carries $87k headline erosion",
      ],
      -20500,
      5000,
      12500,
      1900,
    ),
    "Offer A": makeProfile(
      "$285k OTE headline in San Francisco becomes $198k adjusted — still the leader, but $87k of apparent upside evaporates under CA progressive tax, SF rent indexing, and commission realization risk.",
      ["Highest OTE headline", "CA tax + rent stack", "Commission opacity"],
      [
        "CA progressive tax on $285k OTE: −$32,000/yr effective rate drag",
        "SF rent index penalty: −$20,000/yr housing cost vs national median",
        "OTE realization risk at 85% attainment: −$35,000/yr vs headline assumption",
      ],
      -32000,
      -20000,
      14000,
      900,
    ),
    "Offer B": makeProfile(
      "Denver at $156k trades $42k in adjusted value for lifestyle simplicity — lower housing pressure helps, but the OTE ceiling caps long-term upside vs coastal markets.",
      ["Lifestyle win", "Lower housing", "OTE ceiling"],
      [
        "Denver housing index relief vs SF: +$14,000/yr in cost savings",
        "Lower OTE ceiling vs SF offer: −$28,000/yr in commission upside cap",
        "Lifestyle and cost simplicity — but −$42,500 vs SF leader on adjusted value",
      ],
      -18500,
      14000,
      11000,
      1500,
    ),
    "Offer C": makeProfile(
      "Remote at $189k nearly matches SF at only $9,500 behind — full flexibility without the coastal tax-and-rent penalty that erodes $87k from the headline OTE.",
      ["Near-leader value", "No coastal penalty", "Full flexibility"],
      [
        "Remote CoL boost: +$19,000/yr vs Seattle baseline purchasing power",
        "Eliminated SF tax + rent stack: +$52,000/yr vs SF adjusted value gap",
        "Only $9,500 behind SF leader — with zero relocation risk and full WLB premium",
      ],
      -19000,
      19000,
      12000,
      4800,
    ),
  },
};
