import type { Guide } from "./guide-types";

type CityComparisonInput = {
  slug: string;
  title: string;
  metaTitle: string;
  metaDescription: string;
  keywords: string[];
  lastUpdated: string;
  tldr: string;
  cityAName: string;
  cityAState: string;
  cityBName: string;
  cityBState: string;
  colA: number;
  colB: number;
  income: number;
  taxA: number;
  taxB: number;
  colDragA: number;
  colDragB: number;
  adjustedA: number;
  adjustedB: number;
  narrative: string;
  cityAPros: string[];
  cityACons: string[];
  cityBPros: string[];
  cityBCons: string[];
  relatedSlugs: string[];
};

function fmt(n: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n);
}

function buildCityComparisonGuide(c: CityComparisonInput): Guide {
  const winner =
    c.adjustedA > c.adjustedB
      ? c.cityAName
      : c.adjustedB > c.adjustedA
        ? c.cityBName
        : null;
  const gap = Math.abs(c.adjustedA - c.adjustedB);

  return {
    slug: c.slug,
    title: c.title,
    metaTitle: c.metaTitle,
    metaDescription: c.metaDescription,
    keywords: c.keywords,
    lastUpdated: c.lastUpdated,
    tldr: c.tldr,
    relatedSlugs: c.relatedSlugs,
    sections: [
      {
        heading: "Same Salary, Different Life",
        id: "same-salary-different-life",
        content: `
          <p>Recruiters love to quote one number and call it done. But ${fmt(c.income)} in ${c.cityAName} and ${fmt(c.income)} in ${c.cityBName} are not the same offer. State taxes, rent, and everyday costs eat into your paycheck at different rates depending on where you land.</p>
          <p>This guide models both cities on equal footing using Adjusted Value — the purchasing power you actually keep after tax drag and cost-of-living penalties are applied.</p>
        `,
      },
      {
        heading: `Adjusted Value at ${fmt(c.income)}`,
        id: "adjusted-value-breakdown",
        content: `
          <p>Below is a side-by-side breakdown using modeled state taxes and regional cost-of-living indices (national average = 100).</p>
          <div class="overflow-x-auto my-6 border border-white/8 rounded-lg">
            <table class="w-full text-left border-collapse text-sm">
              <thead>
                <tr class="border-b border-white/8 bg-white/4">
                  <th class="p-3">Line Item</th>
                  <th class="p-3 text-brand-rose">${c.cityAName}, ${c.cityAState}</th>
                  <th class="p-3 text-brand-teal">${c.cityBName}, ${c.cityBState}</th>
                </tr>
              </thead>
              <tbody>
                <tr class="border-b border-white/4">
                  <td class="p-3 font-semibold">Gross Income</td>
                  <td class="p-3">${fmt(c.income)}</td>
                  <td class="p-3">${fmt(c.income)}</td>
                </tr>
                <tr class="border-b border-white/4 bg-white/1">
                  <td class="p-3 font-semibold">State Tax Drag (Modeled)</td>
                  <td class="p-3">-${fmt(c.taxA)}</td>
                  <td class="p-3">-${fmt(c.taxB)}</td>
                </tr>
                <tr class="border-b border-white/4">
                  <td class="p-3 font-semibold">Cost of Living Index</td>
                  <td class="p-3">${c.colA}</td>
                  <td class="p-3">${c.colB}</td>
                </tr>
                <tr class="border-b border-white/4 bg-white/1">
                  <td class="p-3 font-semibold">Local Purchasing Drag</td>
                  <td class="p-3">-${fmt(c.colDragA)}</td>
                  <td class="p-3">-${fmt(c.colDragB)}</td>
                </tr>
                <tr class="bg-brand-gold/10 font-bold">
                  <td class="p-3 text-brand-gold">Adjusted Value</td>
                  <td class="p-3 text-brand-rose">${fmt(c.adjustedA)}</td>
                  <td class="p-3 text-brand-teal">${fmt(c.adjustedB)}</td>
                </tr>
              </tbody>
            </table>
          </div>
          ${winner ? `<p>On this baseline, <strong>${winner}</strong> comes out ahead by roughly <strong>${fmt(gap)}</strong> in annual purchasing power.</p>` : ""}
        `,
      },
      {
        heading: "What the Gap Actually Means",
        id: "narrative-analysis",
        content: `<p>${c.narrative}</p>`,
      },
      {
        heading: "City Trade-offs Worth Weighing",
        id: "city-tradeoffs",
        content: `
          <div class="grid gap-6 md:grid-cols-2 my-4">
            <div class="border border-white/5 bg-[#0a0c10]/20 rounded-xl p-5">
              <h4 class="font-semibold text-brand-rose mb-3">${c.cityAName}</h4>
              <p class="text-xs uppercase font-bold text-brand-teal mb-2">Pros</p>
              <ul class="list-disc pl-4 space-y-1 text-sm text-brand-muted mb-4">${c.cityAPros.map((p) => `<li>${p}</li>`).join("")}</ul>
              <p class="text-xs uppercase font-bold text-brand-rose mb-2">Cons</p>
              <ul class="list-disc pl-4 space-y-1 text-sm text-brand-muted">${c.cityACons.map((p) => `<li>${p}</li>`).join("")}</ul>
            </div>
            <div class="border border-white/5 bg-[#0a0c10]/20 rounded-xl p-5">
              <h4 class="font-semibold text-brand-teal mb-3">${c.cityBName}</h4>
              <p class="text-xs uppercase font-bold text-brand-teal mb-2">Pros</p>
              <ul class="list-disc pl-4 space-y-1 text-sm text-brand-muted mb-4">${c.cityBPros.map((p) => `<li>${p}</li>`).join("")}</ul>
              <p class="text-xs uppercase font-bold text-brand-rose mb-2">Cons</p>
              <ul class="list-disc pl-4 space-y-1 text-sm text-brand-muted">${c.cityBCons.map((p) => `<li>${p}</li>`).join("")}</ul>
            </div>
          </div>
        `,
      },
    ],
    faqs: [
      {
        question: `Do I need a higher salary in ${c.cityAName} or ${c.cityBName}?`,
        answer: winner
          ? `For equivalent purchasing power on a ${fmt(c.income)} package, ${winner} is the more efficient choice in this model. If you prefer the other city, use the Adjusted Value gap (${fmt(gap)}) as your negotiation baseline.`
          : `At this income level the cities are roughly tied on purchasing power. Your decision should come down to career fit, commute, and lifestyle — not headline salary alone.`,
      },
      {
        question: "Are these tax numbers my exact withholding?",
        answer: "No. We model state and local tax drag as a comparative purchasing-power penalty, not a payroll calculation. Your actual withholding depends on filing status, deductions, and local rules. Use this for offer comparison, not tax filing.",
      },
      {
        question: "What if I work remotely from a third city?",
        answer: "Remote work changes the math entirely — you may owe taxes where you live, where you work, or both depending on state rules. Run your specific home address and employer location through a full Adjusted Value model before signing.",
      },
    ],
  };
}

export const cityComparisonGuides: Guide[] = [
  buildCityComparisonGuide({
    slug: "austin-vs-denver-salary",
    title: "Austin vs. Denver Salary: Which Offer Keeps More?",
    metaTitle: "Austin vs Denver Salary Comparison | What's My Offer",
    metaDescription:
      "Compare job offers in Austin vs Denver. Analyze Texas's 0% state tax against Colorado's flat rate and see how cost-of-living indices shift your real take-home.",
    keywords: [
      "austin vs denver salary",
      "moving from austin to denver",
      "cost of living austin vs denver",
      "texas vs colorado taxes",
    ],
    lastUpdated: "2026-04-24",
    tldr: "Texas skips state income tax; Colorado charges a flat 4.4%. Denver's cost of living runs a bit lower than Austin's, so the cities end up closer than you'd expect — but Austin still edges out on packages above $120k.",
    cityAName: "Austin",
    cityAState: "Texas",
    cityBName: "Denver",
    cityBState: "Colorado",
    colA: 122,
    colB: 114,
    income: 150000,
    taxA: 0,
    taxB: 6600,
    colDragA: 27000,
    colDragB: 20200,
    adjustedA: 123000,
    adjustedB: 123200,
    narrative:
      "This is one of those matchups where the tax story and the housing story pull in opposite directions. Austin's 0% state income tax puts more cash in your pocket on day one. Denver's COL index sits eight points lower, which means groceries, utilities, and rent stretch a little further. For a $150k package the gap is thin — we're talking a few hundred dollars in Adjusted Value. If you're choosing between two otherwise equal roles, Austin wins on raw cash; Denver wins if you care about mountain access and slightly cheaper day-to-day living.",
    cityAPros: ["No state income tax", "Growing tech sector", "Warm climate"],
    cityACons: ["Hot summers", "High property taxes", "Limited public transit"],
    cityBPros: ["Lower COL index", "Outdoor access", "Flat 4.4% state tax"],
    cityBCons: ["State tax still applies", "Housing demand is high", "Smaller salary bands than coastal hubs"],
    relatedSlugs: ["cost-of-living-salary-adjustment", "compare-job-offers", "sf-vs-austin-salary"],
  }),
  buildCityComparisonGuide({
    slug: "sf-vs-seattle-col-adjusted-pay",
    title: "San Francisco vs. Seattle: Where Tech Pay Goes Further",
    metaTitle: "SF vs Seattle COL-adjusted Pay | What's My Offer",
    metaDescription:
      "Compare San Francisco and Seattle tech salaries. See how California's progressive tax and SF rent premiums stack up against Washington's 0% state tax.",
    keywords: [
      "sf vs seattle col-adjusted pay",
      "san francisco vs seattle salary",
      "california vs washington tax comparison",
    ],
    lastUpdated: "2026-05-01",
    tldr: "Seattle is the clear winner for tech compensation. Zero state income tax and a lower COL index mean a $200k Seattle offer matches roughly $254k in San Francisco purchasing power.",
    cityAName: "San Francisco",
    cityAState: "California",
    cityBName: "Seattle",
    cityBState: "Washington",
    colA: 178,
    colB: 148,
    income: 200000,
    taxA: 18600,
    taxB: 0,
    colDragA: 59300,
    colDragB: 37400,
    adjustedA: 122100,
    adjustedB: 162600,
    narrative:
      "If you're weighing Bay Area vs. Pacific Northwest offers, the math is brutal for San Francisco. California's progressive rates and SF's rental market take a huge bite. Seattle keeps your base pay intact with no state income tax and a meaningfully lower COL index. At $200k gross, you're looking at a $40,500 annual gap in Adjusted Value — that's real money you could put toward a down payment, investments, or just breathing room.",
    cityAPros: ["Top-tier base salaries", "Dense tech network", "Temperate weather"],
    cityACons: ["Extreme housing costs", "High state income tax", "Long commutes"],
    cityBPros: ["No state income tax on wages", "Major tech employers", "Lower rent than SF"],
    cityBCons: ["Rainy winters", "High sales tax", "Rising housing costs"],
    relatedSlugs: ["salary-vs-adjusted-value", "sf-vs-austin-salary", "remote-vs-office-offer-comparison"],
  }),
  buildCityComparisonGuide({
    slug: "sf-vs-austin-salary",
    title: "Leaving San Francisco for Austin: What Salary Do You Need?",
    metaTitle: "SF vs Austin Salary Relocation | What's My Offer",
    metaDescription:
      "Relocating from San Francisco to Austin? Calculate the equivalent salary needed to maintain your purchasing power after tax savings and rent differences.",
    keywords: [
      "sf vs austin salary",
      "relocate sf to austin equivalent",
      "moving ca to tx salary adjustment",
    ],
    lastUpdated: "2026-05-09",
    tldr: "You need about $138k in Austin to match $200k in San Francisco purchasing power. Texas's 0% state tax and Austin's lower COL index make the gap wider than most recruiters admit.",
    cityAName: "San Francisco",
    cityAState: "California",
    cityBName: "Austin",
    cityBState: "Texas",
    colA: 178,
    colB: 122,
    income: 200000,
    taxA: 18600,
    taxB: 0,
    colDragA: 59300,
    colDragB: 24200,
    adjustedA: 122100,
    adjustedB: 175800,
    narrative:
      "The SF-to-Austin move is the classic 'same job, different bank account' story. You drop out of California's top tax brackets and into Texas's zero-rate world. Rent alone can save you $2,000+ per month depending on neighborhood. If your employer lets you keep a coastal salary while working from Austin — or even transfers you at a modest adjustment — the financial upside is enormous. Just don't let a recruiter talk you into a 10% 'COL adjustment' when the real gap is closer to 30%.",
    cityAPros: ["Highest salary bands", "Career density", "World-class food and culture"],
    cityACons: ["Rent is crushing", "State tax up to 13.3%", "Competitive and expensive"],
    cityBPros: ["No state income tax", "Much lower housing", "Growing tech scene"],
    cityBCons: ["Hot summers", "Car-dependent", "Rising property taxes"],
    relatedSlugs: ["cost-of-living-salary-adjustment", "austin-vs-denver-salary", "nyc-vs-austin-salary"],
  }),
  buildCityComparisonGuide({
    slug: "nyc-vs-austin-salary",
    title: "New York City vs. Austin: The Purchasing Power Gap",
    metaTitle: "NYC vs Austin Salary Cost Comparison | What's My Offer",
    metaDescription:
      "Compare NYC and Austin job offers. Factor in NY/NYC resident taxes and Manhattan rent against Texas's 0% state income tax.",
    keywords: [
      "nyc vs austin salary",
      "moving from nyc to austin",
      "cost of living nyc vs austin",
    ],
    lastUpdated: "2026-05-16",
    tldr: "NYC stacks state and city income tax on top of the nation's highest COL index. A $150k Austin offer can beat a $215k NYC offer in real purchasing power.",
    cityAName: "New York City",
    cityAState: "New York",
    cityBName: "Austin",
    cityBState: "Texas",
    colA: 220,
    colB: 122,
    income: 180000,
    taxA: 17100,
    taxB: 0,
    colDragA: 64200,
    colDragB: 26400,
    adjustedA: 98700,
    adjustedB: 153600,
    narrative:
      "This isn't a close call. NYC residents pay progressive state tax plus a city surcharge that can push combined rates above 12%. Then rent eats what's left — a one-bedroom in Manhattan runs 2–3× what you'd pay in Austin for comparable space. On an $180k package, Adjusted Value in Austin lands around $153k versus under $99k in NYC. That's $54,900 a year in actual pocket cash. Culture and career density matter, but go in with open eyes about what the number on the offer letter buys you.",
    cityAPros: ["Financial capital", "Transit and walkability", "Highest wage ceilings"],
    cityACons: ["Highest rent in the US", "Double-layer income tax", "Density and cost stress"],
    cityBPros: ["No state income tax", "Lower COL index", "More space for your money"],
    cityBCons: ["Car-dependent", "Hot summers", "Smaller finance/consulting hub"],
    relatedSlugs: ["nyc-vs-miami-tax-comparison", "cost-of-living-salary-adjustment", "austin-vs-denver-salary"],
  }),
  buildCityComparisonGuide({
    slug: "nyc-vs-miami-tax-comparison",
    title: "New York City vs. Miami: Tax Savings and Trade-offs",
    metaTitle: "NYC vs Miami Tax Comparison | What's My Offer",
    metaDescription:
      "Compare NYC and Miami job offers. Model NY/NYC resident tax drag against Florida's 0% income tax and lower cost of living.",
    keywords: [
      "nyc vs miami tax comparison",
      "moving nyc to miami equivalent",
      "ny vs fl tax relocation",
    ],
    lastUpdated: "2026-05-21",
    tldr: "Moving from NYC to Miami wipes out combined state and city income tax. A $200k Miami offer matches roughly $276k in NYC purchasing power.",
    cityAName: "New York City",
    cityAState: "New York",
    cityBName: "Miami",
    cityBState: "Florida",
    colA: 220,
    colB: 136,
    income: 200000,
    taxA: 20100,
    taxB: 0,
    colDragA: 59300,
    colDragB: 34100,
    adjustedA: 120600,
    adjustedB: 165900,
    narrative:
      "The NYC-to-Miami pipeline picked up steam for a reason. Florida doesn't tax wage income, and Miami's COL index sits well below Manhattan's. You give up some career density and transit convenience, but you gain $45k+ in annual purchasing power on a $200k package. Insurance and humidity are real costs people underestimate — factor those in — but the tax and rent savings usually dominate.",
    cityAPros: ["Global finance hub", "Transit infrastructure", "Career network density"],
    cityACons: ["Combined NY/NYC tax", "Extreme rent", "High stress cost"],
    cityBPros: ["No state income tax", "Lower COL than NYC", "Growing finance and tech"],
    cityBCons: ["Hurricane insurance costs", "Limited transit", "Humid summers"],
    relatedSlugs: ["nyc-vs-austin-salary", "cost-of-living-salary-adjustment", "chicago-vs-nashville-relocation"],
  }),
  buildCityComparisonGuide({
    slug: "chicago-vs-nashville-relocation",
    title: "Chicago vs. Nashville: Midwest to Southeast Relocation Math",
    metaTitle: "Chicago vs Nashville Relocation | What's My Offer",
    metaDescription:
      "Compare Chicago and Nashville job offers. Illinois's 4.95% flat tax and Chicago rent vs Tennessee's 0% wage tax and lower COL index.",
    keywords: [
      "chicago vs nashville relocation",
      "moving chicago to nashville salary",
      "il vs tn tax comparison",
    ],
    lastUpdated: "2026-06-01",
    tldr: "Nashville saves you Illinois's 4.95% state tax and sits on a lower COL index. A $150k offer adjusts to about $112k in Nashville vs $102k in Chicago.",
    cityAName: "Chicago",
    cityAState: "Illinois",
    cityBName: "Nashville",
    cityBState: "Tennessee",
    colA: 116,
    colB: 102,
    income: 150000,
    taxA: 7425,
    taxB: 0,
    colDragA: 40475,
    colDragB: 37500,
    adjustedA: 102100,
    adjustedB: 112500,
    narrative:
      "Chicago and Nashville aren't usually compared head-to-head, but the relocation math is straightforward. Illinois takes a flat 4.95% off the top. Tennessee doesn't tax wages. Nashville's COL index is closer to the national average, while Chicago's urban core carries a premium. On $150k, Nashville wins by about $10k in Adjusted Value — not life-changing, but enough to matter when you're also weighing weather, industry fit, and whether you want L trains or honky-tonks.",
    cityAPros: ["Major city amenities", "Strong transit", "Diverse economy"],
    cityACons: ["Flat state tax", "Cold winters", "High city sales tax"],
    cityBPros: ["No wage income tax", "Near-national-average COL", "Booming job market"],
    cityBCons: ["Limited transit", "Hot humid summers", "Rising housing prices"],
    relatedSlugs: ["cost-of-living-salary-adjustment", "austin-vs-denver-salary", "nyc-vs-miami-tax-comparison"],
  }),
];
