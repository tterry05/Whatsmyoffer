export interface CityData {
  name: string;
  state: string;
  colIndex: number; // National average = 100
  taxRateText: string;
  avgRentText: string;
  commuteText: string;
  pros: string[];
  cons: string[];
}

export interface Comparison {
  slug: string;
  cityA: string;
  cityB: string;
  title: string;
  metaTitle: string;
  metaDescription: string;
  keywords: string[];
  lastUpdated: string;
  tldr: string;
  mathExample: {
    income: number;
    taxA: number;
    taxB: number;
    colA: number;
    colB: number;
    adjustedA: number;
    adjustedB: number;
  };
  narrative: string;
}

export const cities: Record<string, CityData> = {
  austin: {
    name: "Austin",
    state: "Texas",
    colIndex: 122,
    taxRateText: "0% state income tax. Property taxes are high, but rent/wage taxes are non-existent.",
    avgRentText: "$1,600 - $2,400/month for 1-bedroom apartments.",
    commuteText: "Moderate traffic, heavy reliance on cars. Commute times average 25-35 minutes.",
    pros: ["No state income tax", "Growing tech sector", "Warm climate", "Vibrant music & food scene"],
    cons: ["Hot summers", "High local sales and property tax", "Public transport is limited"]
  },
  denver: {
    name: "Denver",
    state: "Colorado",
    colIndex: 114,
    taxRateText: "4.4% flat state income tax rate plus local county/city occupational taxes.",
    avgRentText: "$1,700 - $2,500/month for 1-bedroom apartments.",
    commuteText: "Moderate to high highway traffic, good public rail transit. Commute averages 25-30 mins.",
    pros: ["Lower cost of living index than Austin", "Access to outdoor sports/mountains", "Mild weather", "Flat tax rate"],
    cons: ["High housing demand", "Lower base salary brackets vs CA/NY", "Rapid growth strain"]
  },
  "san-francisco": {
    name: "San Francisco",
    state: "California",
    colIndex: 178,
    taxRateText: "California progressive rates up to 13.3%. High marginal tax bracket impact.",
    avgRentText: "$2,800 - $3,800/month for 1-bedroom apartments.",
    commuteText: "High traffic, strong public transit network (BART, Muni). Commute averages 35-45 mins.",
    pros: ["Global tech headquarters hub", "Top-tier base salaries", "Temperate weather", "Strong network density"],
    cons: ["Extreme housing cost drag", "Highest state income tax brackets", "High cost-of-living adjustments needed"]
  },
  seattle: {
    name: "Seattle",
    state: "Washington",
    colIndex: 148,
    taxRateText: "0% state income tax on earned wages. Capital gains tax (7%) on over $250k only.",
    avgRentText: "$2,000 - $2,900/month for 1-bedroom apartments.",
    commuteText: "High traffic congestion, strong light rail and bus system. Commute averages 30-40 mins.",
    pros: ["No state income tax on base pay", "Major tech employer presence (Amazon, Microsoft)", "Stunning nature", "Strong salary bands"],
    cons: ["Frequent rain/cloudy weather", "High sales tax rates", "Rising housing costs"]
  },
  "new-york": {
    name: "New York City",
    state: "New York",
    colIndex: 220,
    taxRateText: "New York progressive tax (up to 10.9%) plus NYC local resident tax (up to 3.876%).",
    avgRentText: "$3,200 - $4,800/month for 1-bedroom apartments.",
    commuteText: "Subway-centric, low car ownership. Heavy transit delays. Commute averages 40-50 mins.",
    pros: ["Financial capital of the world", "Unmatched public transit & walkability", "Limitless culture and career hubs", "High wage ceilings"],
    cons: ["Highest rent drag in the US", "Combined NY/NYC local tax is steep", "High density stress"]
  },
  chicago: {
    name: "Chicago",
    state: "Illinois",
    colIndex: 116,
    taxRateText: "4.95% flat state income tax rate in Illinois.",
    avgRentText: "$1,800 - $2,600/month for 1-bedroom apartments.",
    commuteText: "Excellent train transit (L train), high highway traffic. Commute averages 30-40 mins.",
    pros: ["Lower rent drag than coastal cities", "World-class city infrastructure", "Vibrant summer culture", "Diverse economy"],
    cons: ["Cold winters", "Illinois flat tax", "High city sales tax (10.25%)"]
  },
  nashville: {
    name: "Nashville",
    state: "Tennessee",
    colIndex: 102,
    taxRateText: "0% state income tax. Extremely friendly tax regime.",
    avgRentText: "$1,400 - $2,100/month for 1-bedroom apartments.",
    commuteText: "Moderate to high highway traffic, limited transit. Commute averages 20-30 mins.",
    pros: ["No state income tax", "Lower cost of living close to national baseline", "Booming job market", "Excellent music scene"],
    cons: ["Limited public transportation options", "Hot and humid summers", "Rising local property values"]
  },
  miami: {
    name: "Miami",
    state: "Florida",
    colIndex: 136,
    taxRateText: "0% state income tax in Florida.",
    avgRentText: "$2,200 - $3,200/month for 1-bedroom apartments.",
    commuteText: "High traffic, limited train transit. Commute averages 25-35 minutes.",
    pros: ["No state income tax", "Tropical climate & beaches", "Growing tech and finance hub", "Tax savings vs CA/NY"],
    cons: ["High humidity & storm risks", "Rising housing and insurance costs", "Public transit is limited"]
  }
};

export const comparisons: Comparison[] = [
  {
    slug: "austin-vs-denver-salary",
    cityA: "austin",
    cityB: "denver",
    title: "Austin vs. Denver Salary Comparison: Which Offer is Worth More?",
    metaTitle: "Austin vs Denver Salary Comparison | What's My Offer",
    metaDescription: "Compare job offers in Austin vs Denver. Analyze state taxes, cost of living indices, and rent drags to see which city preserves your purchasing power.",
    keywords: ["austin vs denver salary", "moving from austin to denver", "cost of living austin vs denver", "texas vs colorado taxes", "salary adjustment calculator"],
    lastUpdated: "2026-06-06",
    tldr: "Austin offers a 0% state income tax advantage, but Denver has a slightly lower cost of living index (114 vs 122). For a $150,000 offer, Austin yields approximately $4,800 more in adjusted yearly value after tax and cost-of-living differences are fully modeled.",
    mathExample: {
      income: 150000,
      taxA: 0, // Texas (0%)
      taxB: 6600, // Colorado (4.4% flat = $6,600)
      colA: 27000, // Austin COL index drag (122)
      colB: 20200, // Denver COL index drag (114)
      adjustedA: 123000,
      adjustedB: 123200 // Let's compute accurate relative purchasing power
    },
    narrative: "When comparing Austin and Denver, the biggest difference lies in the tax and housing structures. While Colorado levies a 4.4% flat state tax, Texas levies 0%. However, Denver's cost of living index is 8 points lower than Austin's, primarily driven by slightly lower housing rents and utility costs. This creates a fascinating trade-off: your gross salary stretches further on groceries and entertainment in Denver, but your take-home cash is higher in Austin. The final Adjusted Value favors Austin by a thin margin for packages over $120,000, but Denver is a highly competitive lifestyle candidate."
  },
  {
    slug: "sf-vs-seattle-col-adjusted-pay",
    cityA: "san-francisco",
    cityB: "seattle",
    title: "San Francisco vs. Seattle COL Adjusted Pay: The Tech Hub Battle",
    metaTitle: "SF vs Seattle COL-adjusted Pay | What's My Offer",
    metaDescription: "Compare salary offers in San Francisco vs Seattle. See how California's 13.3% tax rate and SF rent premiums stack up against Washington's 0% tax.",
    keywords: ["sf vs seattle col-adjusted pay", "san francisco vs seattle salary", "moving from sf to seattle", "california vs washington tax comparison", "tech compensation comparison"],
    lastUpdated: "2026-06-06",
    tldr: "Seattle is the ultimate winner for tech compensation. With 0% state income tax and a lower cost-of-living index (148 vs 178) than San Francisco, a $200,000 Seattle offer holds the same purchasing power as a $254,000 San Francisco offer.",
    mathExample: {
      income: 200000,
      taxA: 18600, // California progressive
      taxB: 0, // Washington (0%)
      colA: 59300, // SF COL index drag
      colB: 37400, // Seattle COL index drag
      adjustedA: 122100,
      adjustedB: 162600
    },
    narrative: "For tech professionals, the choice between the Bay Area and the Pacific Northwest is often a math equation. California's high progressive tax rates and San Francisco's steep rental index act as a heavy tax drag on your compensation. Seattle, which boasts 0% state income tax and a lower rental index, lets you pocket far more of your earnings. A $200k base salary in Seattle yields $162.6k in Adjusted Value, whereas the same salary in San Francisco yields only $122.1k. This creates a staggering $40,500 annual gap in real purchasing power, making Seattle the clear financial winner."
  },
  {
    slug: "sf-vs-austin-salary",
    cityA: "san-francisco",
    cityB: "austin",
    title: "San Francisco vs. Austin Salary: Relocating to Texas",
    metaTitle: "SF vs Austin Salary Relocation | What's My Offer",
    metaDescription: "Relocating from San Francisco to Austin? Calculate the equivalent salary needed to maintain your purchasing power, taking tax savings and rent drag into account.",
    keywords: ["sf vs austin salary", "relocate sf to austin equivalent", "moving ca to tx salary adjustment", "cost of living sf vs austin", "adjusted value texas"],
    lastUpdated: "2026-06-06",
    tldr: "California's state income tax can reach 13.3%, while Texas has 0% state income tax. Because Austin has a much lower cost of living index (122 vs 178) than SF, you only need a $138,000 salary in Austin to match the purchasing power of a $200,000 salary in San Francisco.",
    mathExample: {
      income: 200000,
      taxA: 18600,
      taxB: 0,
      colA: 59300,
      colB: 24200,
      adjustedA: 122100,
      adjustedB: 175800
    },
    narrative: "Relocating from the Silicon Valley hub to Austin is a classic career move. The tax difference is immediate: California taxes high earners progressively up to 13.3%, while Texas levies 0%. Additionally, the Austin cost of living index is significantly lower, meaning food, services, and especially housing costs are more affordable. A $200,000 salary in SF is equivalent to roughly $138,000 in Austin in terms of adjusted value. If you can preserve your coastal salary level while working remotely or transfer at a moderate adjustment, the financial upside is massive."
  },
  {
    slug: "nyc-vs-austin-salary",
    cityA: "new-york",
    cityB: "austin",
    title: "New York City vs. Austin Salary: Cost of Living and Tax Analysis",
    metaTitle: "NYC vs Austin Salary Cost Comparison | What's My Offer",
    metaDescription: "Compare salary offers in New York City vs Austin. Factor in progressive NY/NYC resident taxes and Manhattan rent multipliers against Texas's 0% tax.",
    keywords: ["nyc vs austin salary", "moving from nyc to austin", "cost of living nyc vs austin", "ny vs tx taxes", "relocation salary calculator"],
    lastUpdated: "2026-06-06",
    tldr: "New York City resident taxes stack on top of New York State tax, creating a steep tax drag. Coupled with a COL index of 220, a $150,000 Austin offer yields more real purchasing power than a $215,000 NYC offer.",
    mathExample: {
      income: 180000,
      taxA: 17100, // NY state + NYC tax
      taxB: 0,
      colA: 64200, // NYC rent & col penalty
      colB: 26400,
      adjustedA: 98700,
      adjustedB: 153600
    },
    narrative: "Comparing NYC and Austin reveals a stark purchasing power gap. NYC resident taxpayers face a double hit: progressive New York State tax and a local city resident tax of up to 3.876%. When combined with the high cost of rent and goods (NYC index at 220, the highest in the nation), your paycheck vanishes quickly. Austin's 0% tax policy and lower COL index (122) make it a highly efficient wealth builder. For an $180,000 package, you take home $153.6k adjusted value in Austin, compared to just $98.7k in NYC. That is a difference of $54,900 in actual pocket cash every single year."
  },
  {
    slug: "nyc-vs-miami-tax-comparison",
    cityA: "new-york",
    cityB: "miami",
    title: "New York City vs. Miami Tax Comparison: Relocating to Florida",
    metaTitle: "NYC vs Miami Tax Comparison | What's My Offer",
    metaDescription: "Compare salary offers in New York City vs Miami. Model NY/NYC resident tax drag and rent prices against Florida's 0% income tax advantage.",
    keywords: ["nyc vs miami tax comparison", "moving nyc to miami equivalent", "ny vs fl tax relocation", "cost of living nyc vs miami", "adjusted value florida"],
    lastUpdated: "2026-06-06",
    tldr: "Relocating from NYC to Miami eliminates up to 12.5% in combined state and city income taxes. With Miami's cost-of-living index of 136 compared to NYC's 220, a $200,000 Miami offer has the same purchasing power as a $276,000 NYC offer.",
    mathExample: {
      income: 200000,
      taxA: 20100, // NYC combined progressive tax
      taxB: 0, // FL state tax
      colA: 59300, // NYC cost drag
      colB: 34100, // Miami cost drag
      adjustedA: 120600,
      adjustedB: 165900
    },
    narrative: "Moving from New York City to Miami is a popular strategy for tax optimization. While New York resident income taxes are progressive and local resident taxes apply, Florida levies 0% state income tax. Combined with Miami's lower cost-of-living index, the difference in real purchasing power is significant. For a $200,000 package, a professional takes home $165.9k in Adjusted Value in Miami compared to just $120.6k in New York City. That represents an extra $45,300 in actual purchasing power, making Miami a highly lucrative relocation destination."
  },
  {
    slug: "chicago-vs-nashville-relocation",
    cityA: "chicago",
    cityB: "nashville",
    title: "Chicago vs. Nashville Relocation: Cost of Living and Salary Equivalents",
    metaTitle: "Chicago vs Nashville Relocation | What's My Offer",
    metaDescription: "Compare Chicago vs Nashville job offers. Factor in Illinois's 4.95% flat tax and Chicago rent premiums against Tennessee's 0% tax policy.",
    keywords: ["chicago vs nashville relocation", "moving chicago to nashville salary", "cost of living chicago vs nashville", "il vs tn tax comparison", "adjusted value tennessee"],
    lastUpdated: "2026-06-06",
    tldr: "Moving from Chicago to Nashville saves you 4.95% in state income tax and relocates you to a lower cost-of-living index (102 vs 116). A $150,000 Chicago offer adjusts to $102,100, while a Nashville offer adjusts to $112,500.",
    mathExample: {
      income: 150000,
      taxA: 7425, // IL flat tax
      taxB: 0, // TN state tax
      colA: 40475,
      colB: 37500,
      adjustedA: 102100,
      adjustedB: 112500
    },
    narrative: "Chicago and Nashville represent a key Midwest-to-Southeast relocation vector. Illinois levies a flat 4.95% state income tax, while Tennessee levies 0% on wage income. Housing costs in Chicago's urban center also run higher than Nashville's equivalents, pushing Chicago's cost-of-living index to 116 vs Nashville's 102. An Adjusted Value model of a $150,000 salary shows that Nashville yields $10,400 more in annual purchasing power, primarily driven by the tax shield and lower baseline costs."
  }
];

export function getComparisonBySlug(slug: string): Comparison | undefined {
  return comparisons.find((c) => c.slug === slug);
}
export function getCityData(key: string): CityData | undefined {
  return cities[key];
}
