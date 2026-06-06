export type MetricTone = "gold" | "teal" | "rose" | "slate";

export interface PinAdjustment {
  label: string;
  value: number;
  tone: MetricTone;
}

export interface PinProfile {
  grossPackage: number;
  summary: string;
  signals: string[];
  sourceNotes: string[];
  adjustments: PinAdjustment[];
}

/** adjusted = grossPackage + taxes + costOfLiving + benefits + flexCommute */
const makeProfile = (
  grossPackage: number,
  summary: string,
  signals: string[],
  sourceNotes: string[],
  taxes: number,
  costOfLiving: number,
  benefits: number,
  flexCommute: number,
): PinProfile => ({
  grossPackage,
  summary,
  signals,
  sourceNotes,
  adjustments: [
    { label: "Tax drag (modeled)", value: taxes, tone: "rose" },
    { label: "Cost of living", value: costOfLiving, tone: costOfLiving >= 0 ? "teal" : "rose" },
    { label: "Benefits value", value: benefits, tone: "teal" },
    { label: "Flex / commute", value: flexCommute, tone: flexCommute >= 0 ? "teal" : "rose" },
  ],
});

export const mapPinProfiles: Record<string, Record<string, PinProfile>> = {
  marcus: {
    "Current job": makeProfile(
      141_000,
      "Chicago baseline at $85.2k adjusted on a $141k gross package — total tax withholding, rent, a weak 3% 401k match, and daily commute friction quietly take away $55k in purchasing power.",
      ["Below-market 401k", "IL flat tax", "Stable WLB"],
      [
        "IL flat 4.95% state tax + progressive federal + FICA: $40,532 total tax burden",
        "Chicago housing and local living expenses: $14,820/yr cost",
        "Weak 3% 401k match (employer match $4,230) leaves value behind",
        "45-min daily office commute costs $8,650/yr in transit and time",
      ],
      -40_532,
      -14_820,
      8_240,
      -8_650,
    ),
    "Offer A": makeProfile(
      180_000,
      "$180k headline base in New York adjusts to $96.8k — NY state + NYC local progressive tax and Manhattan rent premium erase $83k of apparent upside.",
      ["NYC headline trap", "High rent pressure", "Strong title signal"],
      [
        "NY progressive (4–6.5%) + NYC local (3.1–3.9%) + federal + FICA: $62,437 total tax",
        "Manhattan rent index premium vs baseline: $28,940/yr cost",
        "Generous 6% 401k match adds $10,800 + health plan adds $2,760",
        "Subway commute and time cost: $5,320/yr total commute drag",
      ],
      -62_437,
      -28_940,
      13_560,
      -5_320,
    ),
    "Offer B": makeProfile(
      165_000,
      "Remote clears the field at $126.7k adjusted on a $165k base — no state income tax, eliminated commute, and a flexibility stipend convert to +$41k over Chicago baseline.",
      ["Commute avoided", "CoL premium", "Flex stipend"],
      [
        "Federal + FICA tax (no state or local income tax): $41,290 total tax",
        "Suburban Chicago cost-of-living/housing baseline: $11,200/yr cost",
        "Startup benefits (5% 401k match + health): $11,820/yr value",
        "Fully remote eliminates commute and adds +$1,200 office stipend: +$2,450/yr value",
      ],
      -41_290,
      -11_200,
      11_820,
      2_450,
    ),
    "Offer C": makeProfile(
      168_000,
      "Epic Verona at $116.1k adjusted on a $168k gross — Wisconsin tax and 5-day office commute are offset by Madison area rent relief and premium healthcare.",
      ["Epic Verona WI", "Wisconsin state tax", "Premium family health"],
      [
        "WI state tax + federal + FICA total withholding: $42,239",
        "Verona housing cost index vs Chicago baseline: -$18,740/yr cost",
        "Epic campus benefits (100% employer-paid family health): $12,880/yr value",
        "5-day office commute (Verona transit and time drag): $3,840/yr cost",
      ],
      -42_239,
      -18_740,
      12_880,
      -3_840,
    ),
  },
  priya: {
    "Current job": makeProfile(
      158_000,
      "Austin at $103.2k adjusted on a $158k package — zero state income tax helps, but no remote flexibility premium and a long commute keep it $16.9k behind remote.",
      ["No state income tax", "Stable role", "Flat growth curve"],
      [
        "TX has no state income tax — federal + FICA total tax: $39,074",
        "Austin housing and local living index: $13,420/yr cost",
        "Employer benefits (4% match + health): $9,180/yr value",
        "40-min drive commute, 5 days/week: $11,460/yr in car depreciation and time",
      ],
      -39_074,
      -13_420,
      9_180,
      -11_460,
    ),
    "Offer A": makeProfile(
      155_000,
      "Remote at $120.1k adjusted on a $155k base — lower headline than Austin, but CoL premium and commute savings flip the ranking entirely.",
      ["Best buying power", "Commute avoided", "Growth ceiling"],
      [
        "Federal + FICA tax (no state income tax assumed for remote): $38,125",
        "Remote CoL savings (staying in lower-cost area): $9,820/yr cost",
        "Standard benefits package (5% 401k match + health): $10,240/yr value",
        "Commute elimination: +$2,850/yr in time and transit recovery",
      ],
      -38_125,
      -9_820,
      10_240,
      2_850,
    ),
    "Offer B": makeProfile(
      195_000,
      "$195k San Francisco headline collapses to $95.2k adjusted — a 51% drop driven by CA progressive tax, SF rent, and commute costs.",
      ["51% headline erosion", "SF rent crush", "CA tax stack"],
      [
        "CA progressive state tax (up to 9.3%) + federal + FICA: $66,311 total tax",
        "SF housing and rent index vs national baseline: $36,840/yr cost",
        "Tech benefits (6% 401k match + premium health): $14,260/yr value",
        "4 days/week transit commute and time: $10,850/yr cost",
      ],
      -66_311,
      -36_840,
      14_260,
      -10_850,
    ),
  },
  jordan: {
    "Current job": makeProfile(
      138_000,
      "NYC finance role at $71.4k adjusted on $138k gross — Manhattan progressive tax and rent indexing compress take-home into the lowest purchasing power in the set.",
      ["NYC floor", "Tax + rent crush", "Baseline leverage"],
      [
        "NY state (4–6.5%) + NYC local (3.1–3.9%) + federal + FICA: $44,890 total tax",
        "Manhattan housing and living index vs baseline: $24,650/yr cost",
        "Standard employer benefits package: $7,840/yr value",
        "30-min subway commute, 5 days/week: $4,850/yr transit + time cost",
      ],
      -44_890,
      -24_650,
      7_840,
      -4_850,
    ),
    "Offer A": makeProfile(
      154_300,
      "Chicago leads at $98.1k adjusted — IL tax savings and rent relief vs Manhattan create a $26.6k swing from the NYC floor.",
      ["Cleanest recurring base", "IL tax savings", "Rent relief"],
      [
        "IL flat 4.95% state tax + federal + FICA: $45,400 total tax",
        "Chicago housing and living expenses: $14,620/yr cost",
        "Employer benefits package (5% match + health): $9,480/yr value",
        "30-min commute, 3 days/week: $5,650/yr transit + time cost",
      ],
      -45_400,
      -14_620,
      9_480,
      -5_650,
    ),
    "Offer B": makeProfile(
      145_200,
      "Boston at $91.7k adjusted on $145.2k gross — strong benefits offset partially by MA tax and tight rent, leaving it $6.3k behind Chicago.",
      ["Strong benefits", "MA tax drag", "Stable market"],
      [
        "MA flat 5% state tax + progressive federal + FICA: $42,062 total tax",
        "Boston housing cost penalty vs national baseline: $16,840/yr",
        "Generous employer benefits package (6% match + health): $10,250/yr value",
        "30-min driving commute, 3 days/week: $4,820/yr cost",
      ],
      -42_062,
      -16_840,
      10_250,
      -4_820,
    ),
    "Offer C": makeProfile(
      134_700,
      "Remote at $103.7k adjusted on a $134.7k base — closes most of the gap to Chicago without relocation friction.",
      ["Commute avoided", "Flex premium", "Near-leader value"],
      [
        "Federal + FICA tax (no state or local income tax assumed): $31,699",
        "Remote housing and living index (staying in lower-cost area): $10,500/yr cost",
        "Startup benefits package (4% match + health): $9,120/yr value",
        "Fully remote eliminates commute and adds home stipend: +$2,150/yr value",
      ],
      -31_699,
      -10_500,
      9_120,
      2_150,
    ),
    "Offer D": makeProfile(
      134_000,
      "DC at $81.5k adjusted on $134k gross — policy-sector upside doesn't overcome DC tax drag and transit congestion costs.",
      ["Policy upside", "DC tax drag", "Congestion costs"],
      [
        "DC progressive tax (up to 8.5%) + federal + FICA: $39,993 total tax",
        "DC housing and cost of living penalty: $15,240/yr",
        "Standard benefits package (5% match + health): $8,940/yr value",
        "45-min transit/car commute, 4 days/week: $6,250/yr in transit + time cost",
      ],
      -39_993,
      -15_240,
      8_940,
      -6_250,
    ),
  },
  sofia: {
    "Current job": makeProfile(
      156_500,
      "Nashville at $112.4k adjusted is the leader — low cost-of-living indexing, zero state tax, and no relocation drag keep staying put the highest-value decision.",
      ["Best adjusted value", "Low CoL advantage", "No move needed"],
      [
        "TN has no state income tax — federal + FICA total tax: $38,599",
        "Nashville housing and living index cost: $11,840/yr",
        "Local employer benefits package (5% match + health): $10,240/yr value",
        "20-min driving commute, 4 days/week: $3,850/yr in car depreciation and time",
      ],
      -38_599,
      -11_840,
      10_240,
      -3_850,
    ),
    "Offer A": makeProfile(
      165_000,
      "Chicago at $102k adjusted on a $165k headline — IL tax and relocation friction erase the title upgrade entirely.",
      ["Title upgrade illusion", "IL tax hit", "Relocation drag"],
      [
        "IL flat 4.95% state tax + federal + FICA: $49,316 total tax",
        "Chicago housing and living index cost: $15,620/yr",
        "Tech benefits package (6% match + health): $11,850/yr value",
        "45-min driving commute, 4 days/week + relocation drag: $9,840/yr cost",
      ],
      -49_316,
      -15_620,
      11_850,
      -9_840,
    ),
    "Offer B": makeProfile(
      172_000,
      "Los Angeles at $85.2k adjusted on a $172k headline — CA progressive tax, LA housing, and heavy gridlock commute crush the brand premium.",
      ["LA brand illusion", "CA tax stack", "Housing crush"],
      [
        "CA progressive tax (up to 9.3%) + federal + FICA: $57,788",
        "LA housing and rent premium vs Nashville: $26,840/yr cost",
        "Corporate benefits package (5% match + health): $12,480/yr value",
        "1-hour LA gridlock commute, 5 days/week: $14,650/yr in gas, car wear, and time value",
      ],
      -57_788,
      -26_840,
      12_480,
      -14_650,
    ),
  },
  derek: {
    "Current job": makeProfile(
      168_000,
      "Seattle at $114.7k adjusted on $168k realized OTE (85% of $198k target) — solid territory mix and no state tax keep purchasing power high.",
      ["Strong territory mix", "No state income tax", "Solid benefits"],
      [
        "WA has no state income tax — federal + FICA: $42,239 total tax",
        "Seattle housing and rent index cost: $17,840/yr",
        "Benefits package (6% match + premium health): $12,460/yr value",
        "30-min commute, 4 days/week: $5,650/yr in driving and time cost",
      ],
      -42_239,
      -17_840,
      12_460,
      -5_650,
    ),
    "Offer A": makeProfile(
      242_250,
      "SF at $127.9k adjusted on $242.2k realized OTE (85% of $285k target) — still the leader after CA tax, rent, and relocation drag.",
      ["Highest OTE headline", "CA tax + rent stack", "Commission risk"],
      [
        "CA progressive state tax (up to 9.3%) + federal + FICA: $83,106 total tax",
        "SF housing and rent index cost: $35,620/yr",
        "Tech benefits package (6% match + health): $15,840/yr value",
        "35-min commute, 4 days/week + relocation drag: $11,450/yr cost",
      ],
      -83_106,
      -35_620,
      15_840,
      -11_450,
    ),
    "Offer B": makeProfile(
      180_000,
      "Denver at $116.7k adjusted on $180k OTE — lifestyle simplicity contender, −$11.1k behind SF.",
      ["Lifestyle win", "Lower housing", "OTE ceiling"],
      [
        "CO flat 4.4% state tax + federal + FICA: $53,022 total tax",
        "Denver housing cost: $14,240/yr",
        "Standard benefits package (5% match + health): $11,860/yr value",
        "30-min driving commute, 3 days/week: $7,850/yr cost",
      ],
      -53_022,
      -14_240,
      11_860,
      -7_850,
    ),
    "Offer C": makeProfile(
      201_000,
      "Remote at $153.2k adjusted on $201k realized OTE — leads SF by $25.3k without coastal tax and rent penalty.",
      ["Near-leader value", "No coastal penalty", "Full flexibility"],
      [
        "Federal + FICA tax (no state or local income tax assumed): $51,149",
        "Remote housing index (lower-cost area): $11,620/yr cost",
        "Benefits package (5% match + health): $12,540/yr value",
        "Fully remote eliminates commute + stipend: +$2,480/yr value",
      ],
      -51_149,
      -11_620,
      12_540,
      2_480,
    ),
  },
  zoe: {
    "Current job": makeProfile(
      90_000,
      "Atlanta investment banking intern baseline at $55.3k adjusted on a $90k package — GA tax withholding, daily commute friction, and minimal student perks take away $34.7k in purchasing power.",
      ["IB intern baseline", "GA tax withholding", "Atlanta traffic commute"],
      [
        "GA state tax + federal and FICA total withholding: $22,720",
        "Atlanta housing and rent index vs national baseline: $10,840/yr cost",
        "Student/intern benefits package lacks 401k match and premium health options: $2,400/yr value",
        "5-day office commute (Atlanta traffic, gas, and travel time): $3,560/yr cost",
      ],
      -22_720,
      -10_840,
      2_400,
      -3_560,
    ),
    "Offer A": makeProfile(
      115_000,
      "Investment banking analyst conversion in Atlanta at $76.3k adjusted on a $115k base — solid full-time benefits and hybrid structure raise purchasing power, but it trails remote by $19.8k.",
      ["Full-time benefits", "Atlanta conversion", "Hybrid structure"],
      [
        "GA state tax + federal and FICA total withholding: $31,506",
        "Atlanta housing and rent index vs national baseline: $13,840/yr cost",
        "Full-time benefits package (6% 401k match + premium health) adds $8,780 in value",
        "Hybrid structure (3 days remote) reduces commute drag to $2,164/yr",
      ],
      -31_506,
      -13_840,
      8_780,
      -2_164,
    ),
    "Offer B": makeProfile(
      145_000,
      "Seattle boutique IB offer at $95k adjusted on a $145k headline — no state income tax helps, but Seattle housing pressure and relocation drag keep it $1.2k behind the remote leader.",
      ["Boutique IB brand", "No state income tax", "Housing pressure"],
      [
        "WA has no state income tax — federal + FICA total tax: $35,336",
        "Seattle housing index vs Atlanta baseline: $21,840/yr rent + ownership penalty",
        "Boutique IB benefits package (premium health + 401k match): $12,480/yr value",
        "Relocation costs and in-office commute drag: $5,314/yr modeled annual drag",
      ],
      -35_336,
      -21_840,
      12_480,
      -5_314,
    ),
    "Offer C": makeProfile(
      125_000,
      "Remote corporate finance analyst leads at $96.2k adjusted on a $125k base — zero commute, a flexibility stipend, and low-cost-of-living index combine to beat Seattle's higher headline base.",
      ["No commute drag", "CoL premium", "Flexibility stipend"],
      [
        "GA state tax + federal and FICA total withholding (remote home): $35,210",
        "Atlanta housing and rent index vs national baseline: $12,480/yr cost",
        "Startup benefits package (401k match + premium health): $14,240/yr value",
        "Fully remote eliminates commute and adds +$3k remote work stipend: +$4,600/yr value",
      ],
      -35_210,
      -12_480,
      14_240,
      4_600,
    ),
  },
};

/** Verify adjusted = gross + sum(adjustments). Used in dev only. */
export function getAdjustedValue(profile: PinProfile) {
  const delta = profile.adjustments.reduce((sum, row) => sum + row.value, 0);
  return profile.grossPackage + delta;
}
