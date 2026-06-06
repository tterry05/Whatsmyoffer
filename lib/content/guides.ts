export interface GuideSection {
  heading: string;
  id: string;
  content: string;
}

export interface FAQItem {
  question: string;
  answer: string;
}

export interface Guide {
  slug: string;
  title: string;
  metaTitle: string;
  metaDescription: string;
  keywords: string[];
  lastUpdated: string;
  tldr: string;
  sections: GuideSection[];
  faqs: FAQItem[];
  relatedSlugs: string[];
}

export const guides: Guide[] = [
  {
    slug: "compare-job-offers",
    title: "How to Compare Job Offers: The Adjusted Value Framework",
    metaTitle: "How to Compare Job Offers | What's My Offer",
    metaDescription: "Learn how to compare job offers beyond salary. Calculate adjusted value by factoring state taxes, cost of living, 401k match, and commute times.",
    keywords: [
      "how to compare job offers",
      "compare job offers",
      "job offer calculator",
      "adjusted value comparison",
      "total compensation analysis"
    ],
    lastUpdated: "2026-06-06",
    tldr: "Headline salaries are often a trap. To compare job offers accurately, you must look at Adjusted Value: your real purchasing power after progressives taxes, cost of living index adjustments, health premiums, 401k matches, and commute time value are calculated.",
    relatedSlugs: ["salary-vs-adjusted-value", "negotiate-salary-competing-offer", "cost-of-living-salary-adjustment"],
    sections: [
      {
        heading: "Why Headline Salaries are a Financial Trap",
        id: "headline-trap",
        content: `
          <p>When you receive a job offer, the first number you see is the headline salary. It is easy to anchor to this number, but it is rarely what you actually take home. Factoring in state income taxes, local cost of living, commute times, and company benefits often flips the ranking of competing offers.</p>
          <p>For example, a <strong>$180,000 offer in New York City</strong> and a <strong>$150,000 offer in Austin, Texas</strong> look different on paper. But when you apply the progressive tax regimes of New York State and City and factor in Manhattan housing costs, the Austin offer actually yields higher purchasing power. This is the <em>headline salary trap</em>.</p>
        `
      },
      {
        heading: "The WMO Adjusted Value Formula",
        id: "adjusted-value-formula",
        content: `
          <p>To compare offers on equal footing, we use the <strong>Adjusted Value</strong> framework. This methodology collapses all compensation, location, and lifestyle variables into one yearly figure representing real purchasing power:</p>
          <div class="my-6 p-5 border border-white/8 bg-white/2 rounded-xl">
            <code class="text-brand-gold font-mono block text-sm sm:text-base text-center">Adjusted Value = Gross Package + Tax Drag + Cost of Living Adjustment + Benefits Value + Flexibility Premium</code>
          </div>
          <p>Let's break down each component of this equation:</p>
          <ul class="list-disc pl-6 space-y-2 mt-4">
            <li><strong>Gross Package (TC):</strong> The sum of your base salary, target bonuses, and annualized equity value (using realistic vesting schedules).</li>
            <li><strong>Tax Drag (Modeled):</strong> The progressive tax penalty of your specific city and state relative to a baseline low-tax rate. This models state income tax, local earnings tax, and city tax rates.</li>
            <li><strong>Cost of Living (COL) Adjustment:</strong> The conversion of your post-tax income into normalized purchasing power using index markers (like housing, utilities, groceries, and transportation).</li>
            <li><strong>Benefits Value:</strong> The direct cash equivalent of your employer's 401k match, health premium coverage, HSA contributions, and paid time off (PTO).</li>
            <li><strong>Flexibility & Commute Premium:</strong> The recovery of time and travel expenses. Commutes have a real dollar cost (mileage, tolls, transit) and an opportunity cost (hours spent traveling valued at your hourly rate).</li>
          </ul>
        `
      },
      {
        heading: "Step-by-Step Offer Comparison Checklist",
        id: "step-by-step-checklist",
        content: `
          <p>Follow these steps to accurately compare multiple offers before making your decision:</p>
          <ol class="list-decimal pl-6 space-y-4 mt-4">
            <li>
              <strong>Normalize the Base vs. Variable Split:</strong> 
              Separate guaranteed base salary from performance-based bonuses or commission structures. If an offer has $130,000 base + $20,000 target bonus, analyze how often the bonus actually pays out at 100%.
            </li>
            <li>
              <strong>Model the True Tax Drag:</strong> 
              Move beyond federal taxes. Calculate state progressive taxes (e.g., California's top bracket of 13.3% vs. Texas's 0%) and city-specific income taxes (e.g., New York City's up to 3.876% or Philadelphia's wage tax).
            </li>
            <li>
              <strong>Adjust for Housing and Cost of Living:</strong> 
              Compare cost-of-living indices. A COL index of 140 means life is 40% more expensive than the national average. Adjust your post-tax income downward to see what it buys locally.
            </li>
            <li>
              <strong>Quantify Benefits and Matching:</strong> 
              Compute the exact value of the 401k match (e.g., 6% match on $150k is $9,000 of free cash). Also, compare health insurance premium differences; an employer paying 100% of family premiums saves you $6,000–$12,000 a year post-tax.
            </li>
            <li>
              <strong>Apply the Time-Value of Commute:</strong> 
              If Job A requires a 45-minute daily commute and Job B is remote, you are spending 180 hours a year in transit. If your hourly rate is $60, that commute costs you $10,800 of time annually, plus parking and fuel.
            </li>
          </ol>
        `
      },
      {
        heading: "Example Comparison: Austin vs. San Francisco",
        id: "worked-example",
        content: `
          <p>Let's look at a realistic comparison. Marcus has two offers in hand and wants to compare them against his current Dallas baseline:</p>
          <div class="overflow-x-auto my-6 border border-white/8 rounded-lg">
            <table class="w-full text-left border-collapse text-sm">
              <thead>
                <tr class="border-b border-white/8 bg-white/4">
                  <th class="p-3">Compensation Element</th>
                  <th class="p-3 text-brand-rose">SF Offer (In-Office)</th>
                  <th class="p-3 text-brand-teal">Austin Offer (Hybrid)</th>
                </tr>
              </thead>
              <tbody>
                <tr class="border-b border-white/4">
                  <td class="p-3 font-semibold">Headline Gross TC</td>
                  <td class="p-3 text-brand-rose">$195,000</td>
                  <td class="p-3 text-brand-teal">$165,000</td>
                </tr>
                <tr class="border-b border-white/4 bg-white/1">
                  <td class="p-3 font-semibold">State & Local Income Tax</td>
                  <td class="p-3">-$16,200 (CA Tax)</td>
                  <td class="p-3">$0 (TX Tax)</td>
                </tr>
                <tr class="border-b border-white/4">
                  <td class="p-3 font-semibold">Cost of Living (COL) Drag</td>
                  <td class="p-3">-$62,500 (178 Index)</td>
                  <td class="p-3">-$38,200 (122 Index)</td>
                </tr>
                <tr class="border-b border-white/4 bg-white/1">
                  <td class="p-3 font-semibold">401k Match (4% vs 6%)</td>
                  <td class="p-3">+$7,800</td>
                  <td class="p-3">+$9,900</td>
                </tr>
                <tr class="border-b border-white/4">
                  <td class="p-3 font-semibold">Commute Cost & Time Value</td>
                  <td class="p-3">-$11,200 (5 days/wk)</td>
                  <td class="p-3">-$4,200 (2 days/wk)</td>
                </tr>
                <tr class="bg-brand-gold/10 font-bold">
                  <td class="p-3 text-brand-gold">Adjusted Value</td>
                  <td class="p-3 text-brand-rose">$112,900</td>
                  <td class="p-3 text-brand-teal">$132,500</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p>Despite the San Francisco offer boasting a headline compensation that is $30,000 higher, the Austin offer yields <strong>$19,600 more in adjusted purchasing power</strong>. By recognizing this gap, Marcus can negotiate the SF offer with a clear baseline, or choose Austin with confidence.</p>
        `
      }
    ],
    faqs: [
      {
        question: "Why does progressive tax rate mapping matter so much?",
        answer: "Income taxes are progressive, meaning higher earnings are taxed at higher rates. Moving to states like California or New York pushes your marginal tax rate much higher. Calculating progressive tax drag on the specific offer amount is the only way to find your true take-home pay."
      },
      {
        question: "How do you calculate the value of remote work flexibility?",
        answer: "We count the commute costs (transit tickets, parking, fuel) and time. If you spend 1 hour commuting daily, that is 5 hours a week. Across 48 working weeks, that is 240 hours. Multiply those hours by your target hourly rate (e.g. $50/hr = $12,000 of personal time) to determine the flexibility premium."
      },
      {
        question: "Should I accept an offer with a lower headline salary?",
        answer: "If the Adjusted Value (net of local taxes, cost of living, commute, and benefits) is higher, yes. A lower headline salary in a low-tax, low-cost-of-living city can easily buy you a better standard of living than a high salary in an expensive metro."
      }
    ]
  },
  {
    slug: "salary-vs-adjusted-value",
    title: "Total Compensation vs. Adjusted Value: What is the Real Difference?",
    metaTitle: "Total Compensation vs Base Salary | What's My Offer",
    metaDescription: "Understand total compensation vs base salary. Learn why progressive taxes and cost of living compress gross pay, and how to calculate your adjusted value.",
    keywords: [
      "total compensation vs base salary",
      "salary vs adjusted value",
      "what is adjusted value",
      "job offer comparison",
      "take home pay calculator"
    ],
    lastUpdated: "2026-06-06",
    tldr: "Total Compensation (TC) aggregates all employer costs (base, bonus, equity), but fails to account for state income taxes, local rent multipliers, and lifestyle drag. Adjusted Value is what remains after modeling the geographical friction and benefits of where you live and work.",
    relatedSlugs: ["compare-job-offers", "remote-vs-office-offer-comparison", "cost-of-living-salary-adjustment"],
    sections: [
      {
        heading: "The Breakdown of Total Compensation (TC)",
        id: "tc-breakdown",
        content: `
          <p>In tech, finance, and consulting, employers pitch jobs using <strong>Total Compensation (TC)</strong>. This aggregate figure includes several distinct components:</p>
          <ul class="list-disc pl-6 space-y-2 mt-4">
            <li><strong>Base Salary:</strong> The guaranteed cash paid bi-weekly. This is your primary liquidity.</li>
            <li><strong>Annual Bonus:</strong> Variable cash tied to personal performance or company milestones. It is never guaranteed.</li>
            <li><strong>Equity / RSUs / Stock Options:</strong> Shares in the company that vest over time (typically a 4-year schedule with a 1-year cliff). Stock fluctuates in value and can be highly illiquid in pre-IPO startups.</li>
            <li><strong>Sign-on Bonus:</strong> A one-time cash payment paid upon starting. While helpful, it disappears in year two, making it a temporary anchor.</li>
          </ul>
          <p>While TC measures what the employer pays, it does not measure what you can spend. That is where Adjusted Value comes in.</p>
        `
      },
      {
        heading: "What is Adjusted Value?",
        id: "what-is-adjusted-value",
        content: `
          <p><strong>Adjusted Value</strong> is a proprietary metrics framework developed by What's My Offer to measure real purchasing power. It answers a simple question: <em>If I accept this job, what is the equivalent value of my take-home basket of goods in a baseline cost city?</em></p>
          <p>To compute Adjusted Value, we take your Total Compensation and run it through three filters:</p>
          <ol class="list-decimal pl-6 space-y-3 mt-4">
            <li><strong>The Tax Filter:</strong> Progressive modeling of state income taxes and municipal wage taxes. This removes the 'tax drag' unique to your physical work location.</li>
            <li><strong>The Cost of Living (COL) Filter:</strong> Normalizing the remaining cash against local rent indices, utility averages, transport overheads, and local services.</li>
            <li><strong>The Benefits & Lifestyle Filter:</strong> Adding the cash value of employer benefits (such as 401k match, health premium subsidies) and subtracting the expense and time drag of commutes.</li>
          </ol>
        `
      },
      {
        heading: "Why progressive taxes compress gross pay",
        id: "progressive-taxes",
        content: `
          <p>Many online salary calculators use flat estimates for taxes, which leads to major errors. Federal, state, and city income taxes are progressive. As your income increases, the tax rate on your next dollar rises.</p>
          <p>If you make $250,000 in California, your marginal state tax rate is 9.3%. In New York City, your combined state and city marginal tax rate exceeds 10%. If you relocate to Florida or Washington state, your state income tax rate on that next dollar is 0%.</p>
          <p>For high-income earners ($150,000–$300,000+), tax optimization is often the single fastest way to increase Adjusted Value without needing a promotion.</p>
        `
      },
      {
        heading: "Comparing the Metrics: TC vs. Adjusted Value",
        id: "metrics-comparison",
        content: `
          <p>Let's look at how a high-compensation offer changes when analyzed through the Adjusted Value lens:</p>
          <div class="overflow-x-auto my-6 border border-white/8 rounded-lg">
            <table class="w-full text-left border-collapse text-sm">
              <thead>
                <tr class="border-b border-white/8 bg-white/4">
                  <th class="p-3">Metric</th>
                  <th class="p-3">SF Tech Offer (In-Office)</th>
                  <th class="p-3">Denver Growth Offer (Hybrid)</th>
                </tr>
              </thead>
              <tbody>
                <tr class="border-b border-white/4">
                  <td class="p-3 font-semibold">Base Salary</td>
                  <td class="p-3">$170,000</td>
                  <td class="p-3">$145,000</td>
                </tr>
                <tr class="border-b border-white/4 bg-white/1">
                  <td class="p-3 font-semibold">Bonus & Equity</td>
                  <td class="p-3">+$40,000</td>
                  <td class="p-3">+$15,000</td>
                </tr>
                <tr class="border-b border-white/4 bg-brand-rose/10 font-semibold">
                  <td class="p-3 text-brand-rose">Total Compensation (TC)</td>
                  <td class="p-3 text-brand-rose">$210,000</td>
                  <td class="p-3 text-brand-rose">$160,000</td>
                </tr>
                <tr class="border-b border-white/4">
                  <td class="p-3 font-semibold">Taxes & local drag</td>
                  <td class="p-3">-$71,800</td>
                  <td class="p-3">-$46,100</td>
                </tr>
                <tr class="border-b border-white/4 bg-white/1">
                  <td class="p-3 font-semibold">Rent/COL Indexing</td>
                  <td class="p-3">-$39,200</td>
                  <td class="p-3">-$19,400</td>
                </tr>
                <tr class="border-b border-white/4">
                  <td class="p-3 font-semibold">Employer Benefits</td>
                  <td class="p-3">+$8,500</td>
                  <td class="p-3">+$11,200</td>
                </tr>
                <tr class="bg-brand-teal/10 font-bold">
                  <td class="p-3 text-brand-teal">Adjusted Value</td>
                  <td class="p-3 text-brand-teal">$107,500</td>
                  <td class="p-3 text-brand-teal">$105,700</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p>Even though the SF offer has a Total Compensation that is <strong>$50,000 higher</strong> than Denver, the actual difference in adjusted purchasing power is just <strong>$1,800</strong>. When you consider the extra stress of San Francisco housing search and a daily commute, these offers are functionally identical, allowing Denver to become a major contender.</p>
        `
      }
    ],
    faqs: [
      {
        question: "How do bonuses impact my Adjusted Value calculation?",
        answer: "We separate guaranteed base salary from bonuses. In the Adjusted Value model, variable bonuses are weighted based on history and company stability. A startup equity grant or variable bonus has a higher risk multiplier than a stable corporate bonus, reducing its adjusted value."
      },
      {
        question: "Does Adjusted Value represent my literal tax return?",
        answer: "No. Adjusted Value models tax drag as a comparative purchasing-power delta relative to a baseline state. It is an estimation used to compare offers, not a tax preparation tool. Always consult a CPA for filing advice."
      },
      {
        question: "Why should I use Adjusted Value instead of standard COL calculators?",
        answer: "Standard COL calculators multiply your entire gross salary by the index, which is incorrect because taxes don't scale with local prices, and your savings rate shouldn't be penalized by local rents. Adjusted Value applies the cost of living index only to your disposable post-tax income, maintaining mathematical accuracy."
      }
    ]
  },
  {
    slug: "negotiate-salary-competing-offer",
    title: "How to Negotiate Your Salary Using a Competing Offer",
    metaTitle: "Salary Negotiation Competing Offer | What's My Offer",
    metaDescription: "Master salary negotiation with a competing offer. Use adjusted value comparison to build leverage, counter-propose effectively, and draft winning scripts.",
    keywords: [
      "salary negotiation competing offer",
      "how to negotiate salary",
      "competing job offers",
      "counter offer script",
      "negotiation leverage"
    ],
    lastUpdated: "2026-06-06",
    tldr: "Negotiation is a game of leverage. The strongest lever you have is a competing job offer. By translating competing packages into their Adjusted Value equivalent, you can counter recruiters who claim their offer is 'competitive for the local market' and secure higher base salaries.",
    relatedSlugs: ["compare-job-offers", "salary-vs-adjusted-value", "remote-vs-office-offer-comparison"],
    sections: [
      {
        heading: "The Power of a Competing Offer",
        id: "leverage-overview",
        content: `
          <p>Recruiters represent the company's financial interests. When they extend an offer, it is often a mid-range package based on local market rates. However, when you have a competing offer, the dynamic shifts. You are no longer just an applicant; you are a validated talent in active demand.</p>
          <p>But simply stating, 'I have another offer for $160,000,' is not enough. A smart recruiter in a lower-cost market will counter with, 'Yes, but our local cost of living is 25% lower, so our $140,000 is actually equivalent.' To counter this, you need to use <strong>Adjusted Value math</strong>.</p>
        `
      },
      {
        heading: "Structuring the Negotiation Conversation",
        id: "negotiation-steps",
        content: `
          <p>To negotiate successfully with a competing offer, follow this structured process:</p>
          <ol class="list-decimal pl-6 space-y-4 mt-4">
            <li>
              <strong>Gather all offer details:</strong> 
              Ask for the complete package in writing. This includes base salary, target bonuses, equity vesting terms, 401k match percentages, and health premium coverage.
            </li>
            <li>
              <strong>Calculate Adjusted Values:</strong> 
              Run each package through the Adjusted Value framework to find the true purchasing power. Note which parts of the competing offers are superior (e.g. Job A has a better 401k match; Job B has zero commute).
            </li>
            <li>
              <strong>Establish your walk-away point:</strong> 
              Decide which offer is your preferred fit, and what the minimum adjustments needed are to accept it.
            </li>
            <li>
              <strong>Draft the counter-proposal:</strong> 
              Reach out to your preferred company. Highlight your enthusiasm for their team, present the competing offer as a factor you must weigh, and request specific changes to close the gap.
            </li>
          </ol>
        `
      },
      {
        heading: "Recruiter Email Script: Professional & Compelling",
        id: "email-script",
        content: `
          <p>Use this email template when counter-proposing to your preferred company using a competing offer as leverage:</p>
          <div class="my-6 p-5 border border-white/8 bg-white/2 rounded-xl font-mono text-xs sm:text-sm space-y-3">
            <p><strong>Subject:</strong> Updates / Competing Offer Details - [Your Name]</p>
            <p>Hi [Recruiter Name],</p>
            <p>Thank you again for sending over the offer details for the [Job Title] role. I really enjoyed meeting the team and am excited about the opportunity to build [Project/Product] together.</p>
            <p>As I mentioned, I am currently wrapping up decisions on a few active opportunities. After reviewing the packages side-by-side and factoring in the geographical adjustments—specifically the state tax differences and cost-of-living index—the competing offer represents a higher overall adjusted value.</p>
            <p>Because [Your Company] is my top choice, I wanted to see if there is flexibility on the base salary. If we could adjust the base to $165,000 (a $15,000 adjustment), I am prepared to sign the offer letter today and withdraw from the other processes.</p>
            <p>I appreciate your partnership in making this work. Let me know if we can schedule a quick call to align on this.</p>
            <p>Best regards,</p>
            <p>[Your Name]</p>
          </div>
          <p>This script works because it is cooperative, highlights a clear path to a signed contract, and grounds the request in factual, geographic comparisons rather than arbitrary demands.</p>
        `
      },
      {
        heading: "Three Levers Beyond Base Salary",
        id: "alternative-levers",
        content: `
          <p>If the company states they have reached the absolute ceiling for base salary, do not walk away immediately. Negotiate these alternative compensation levers:</p>
          <ul class="list-disc pl-6 space-y-2 mt-4">
            <li><strong>Sign-on Bonus:</strong> A one-time payment. Companies can draw from a different budget pool for sign-on bonuses because it does not impact recurring salary budgets. Ask for $10,000–$25,000 to bridge the first-year gap.</li>
            <li><strong>Remote Work Stipends & Commute Coverage:</strong> Ask the company to cover your transit cards or provide a monthly remote work allowance ($200–$500/month) to offset local transit taxes.</li>
            <li><strong>Vesting Accelerators or Extra Equity:</strong> If the company is public, ask for an additional stock grant. If they are a startup, request a larger options pool with a shorter cliff or double-trigger vesting.</li>
          </ul>
        `
      }
    ],
    faqs: [
      {
        question: "What if the company pulls the offer because I negotiated?",
        answer: "A reputable company will not rescind a job offer simply because you made a polite, professional counter-proposal. Rescinding only occurs if you are hostile, make unreasonable demands, or drag out the timeline without communicating. Safe, data-driven negotiation is a standard part of the hiring process."
      },
      {
        question: "Should I show the other company my physical offer letter?",
        answer: "No. You are not required to share the physical document. It often contains confidential company information. If a recruiter asks for proof, state: 'I'm not comfortable sharing the internal document due to confidentiality, but I'm happy to walk through the exact numbers and elements I'm comparing.'"
      },
      {
        question: "How do I handle a recruiter asking for my salary history?",
        answer: "Many states have banned salary history inquiries. If asked, pivot to your target market expectations: 'I am focusing on roles that align with my target compensation of $160,000–$180,000, which reflects my experience and the value I can deliver to the team.'"
      }
    ]
  },
  {
    slug: "remote-vs-office-offer-comparison",
    title: "Remote vs. In-Office Job Offers: Evaluating the Time and Cash Trade-off",
    metaTitle: "Remote Job Offer vs Office Offer | What's My Offer",
    metaDescription: "Compare remote job offers vs office offers. Factor in commute times, travel costs, home office tax implications, and remote stipends into your adjusted value.",
    keywords: [
      "remote job offer vs office offer",
      "remote vs office salary comparison",
      "commute time calculator",
      "work from home cost",
      "adjusted value remote work"
    ],
    lastUpdated: "2026-06-06",
    tldr: "Remote work is not just a lifestyle perk; it is a financial accelerator. Working from home saves thousands in direct travel expenses and recovers hundreds of hours of unpaid commute time. To compare a remote offer to an office role, you must quantify these hidden cash and time offsets.",
    relatedSlugs: ["compare-job-offers", "salary-vs-adjusted-value", "cost-of-living-salary-adjustment"],
    sections: [
      {
        heading: "The Hidden Costs of the Daily Commute",
        id: "commute-cost-breakdown",
        content: `
          <p>When you evaluate an in-office job, you must deduct the direct cost of getting there. For the average US professional, this commute tax accumulates rapidly:</p>
          <ul class="list-disc pl-6 space-y-2 mt-4">
            <li><strong>Vehicle Depreciation & Fuel:</strong> The IRS standard mileage rate is 67 cents per mile (as of recent benchmarks). If you commute 20 miles round-trip daily, that is $13.40 per day, or $3,216 per year.</li>
            <li><strong>Parking & Tolls:</strong> City parking ($150–$400/month) and highway tolls add another $2,000–$5,000 of post-tax expenses.</li>
            <li><strong>Professional Wardrobe & Lunches:</strong> Buying lunch, coffees, and keeping up business wardrobe adds $1,500–$3,000 of annual friction.</li>
          </ul>
          <p>Combined, these direct expenses can drain <strong>$5,000 to $12,000+ of post-tax cash</strong> each year. In terms of gross salary, you need to earn $7,000 to $17,000 more just to break even on the commute expenses.</p>
        `
      },
      {
        heading: "The Time Value of Commuting",
        id: "time-value-commute",
        content: `
          <p>The biggest cost of going to the office is time. Commuting time is unpaid labor. If you spend 45 minutes traveling each way, that is 1.5 hours a day, 7.5 hours a week, and <strong>360 hours a year</strong> spent in a car or train.</p>
          <p>To value this in the Adjusted Value framework, we apply your hourly equivalent rate. For example, if you make $150,000 a year, your hourly rate is roughly $72/hour. Those 360 hours are worth <strong>$25,920 of your life</strong>.</p>
          <div class="my-6 p-5 border border-white/8 bg-white/2 rounded-xl">
            <h4 class="text-brand-gold font-bold mb-2">Commute Time Opportunity Cost Formula:</h4>
            <code class="font-mono block text-sm">Opportunity Cost = (Daily Commute Hours) * (240 working days) * (Hourly Rate * 0.5)</code>
            <p class="text-xs text-brand-muted mt-2">Note: We apply a 50% discount factor to the hourly rate because personal time has different utility than work time, but the opportunity cost remains significant.</p>
          </div>
        `
      },
      {
        heading: "The Remote Premium Case Study",
        id: "remote-case-study",
        content: `
          <p>Let's compare a $160,000 in-office offer in Seattle against a $145,000 remote offer. The remote offer headline is $15,000 lower, but let's see what happens to the Adjusted Value:</p>
          <div class="overflow-x-auto my-6 border border-white/8 rounded-lg">
            <table class="w-full text-left border-collapse text-sm">
              <thead>
                <tr class="border-b border-white/8 bg-white/4">
                  <th class="p-3">Compensation Element</th>
                  <th class="p-3 text-brand-rose">Seattle Office Role</th>
                  <th class="p-3 text-brand-teal">Remote Offer</th>
                </tr>
              </thead>
              <tbody>
                <tr class="border-b border-white/4">
                  <td class="p-3 font-semibold">Headline Base Salary</td>
                  <td class="p-3 text-brand-rose">$160,000</td>
                  <td class="p-3 text-brand-teal">$145,000</td>
                </tr>
                <tr class="border-b border-white/4 bg-white/1">
                  <td class="p-3 font-semibold">Washington Tax Drag (0%)</td>
                  <td class="p-3">$0</td>
                  <td class="p-3">$0</td>
                </tr>
                <tr class="border-b border-white/4">
                  <td class="p-3 font-semibold">Commute expenses (parking, gas)</td>
                  <td class="p-3">-$4,200</td>
                  <td class="p-3">$0</td>
                </tr>
                <tr class="border-b border-white/4 bg-white/1">
                  <td class="p-3 font-semibold">Commute Time Cost (1.5hr/day)</td>
                  <td class="p-3">-$12,960</td>
                  <td class="p-3">$0</td>
                </tr>
                <tr class="border-b border-white/4">
                  <td class="p-3 font-semibold">Home Office Setup & Utilities</td>
                  <td class="p-3">$0</td>
                  <td class="p-3">-$1,200</td>
                </tr>
                <tr class="border-b border-white/4 bg-white/1">
                  <td class="p-3 font-semibold">Remote Work Stipend</td>
                  <td class="p-3">$0</td>
                  <td class="p-3">+$1,800</td>
                </tr>
                <tr class="bg-brand-teal/10 font-bold">
                  <td class="p-3 text-brand-teal">Adjusted Value</td>
                  <td class="p-3 text-brand-rose">$142,840</td>
                  <td class="p-3 text-brand-teal">$145,600</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p>Even with a $15,000 lower base salary, the <strong>Remote Offer wins by $2,760 in Adjusted Value</strong>. This does not even account for the cost-of-living savings you could achieve by relocating from Seattle to a cheaper suburb or city.</p>
        `
      }
    ],
    faqs: [
      {
        question: "Do I have to pay taxes in the employer's state when working remotely?",
        answer: "It depends on state laws. Most states tax you where you physically perform the work. However, a few states (like New York, Delaware, Nebraska, and Pennsylvania) enforce the 'convenience of the employer' rule, meaning if you work for a NY company remotely by choice, they may still tax your income at NY rates. Always check with a CPA."
      },
      {
        question: "What items should I ask for in a remote work stipend?",
        answer: "You should request coverage for: high-speed internet ($50–$100/month), cell phone service ($50/month), a one-time home office equipment allowance ($1,000–$2,000 for desk, chair, monitor), and travel expenses if they expect you to visit headquarters quarterly."
      },
      {
        question: "Is hybrid work valued the same as fully remote?",
        answer: "No. Hybrid work still incurs commute expenses and time costs on office days, and it anchors you to the high-cost housing market near the office. A 2-day-in-office hybrid role has roughly 40% of the travel drag of a full-time office role, but 100% of the rent drag."
      }
    ]
  },
  {
    slug: "cost-of-living-salary-adjustment",
    title: "Cost of Living Salary Adjustment: Relocating for a New Job",
    metaTitle: "Cost of Living Salary Adjustment | What's My Offer",
    metaDescription: "Calculate your cost of living salary adjustment. Compare purchasing power across US cities and see what base pay you need when relocating or moving.",
    keywords: [
      "cost of living salary adjustment",
      "is my salary good in",
      "relocation salary calculator",
      "moving cities salary equivalent",
      "purchasing power comparison"
    ],
    lastUpdated: "2026-06-06",
    tldr: "A $200,000 salary is not the same everywhere. Rents, groceries, and state income taxes differ dramatically by geography. When relocating, you must calculate the salary equivalent needed to preserve your purchasing power, rather than accepting a raw raise that gets eaten by local cost multipliers.",
    relatedSlugs: ["compare-job-offers", "salary-vs-adjusted-value", "remote-vs-office-offer-comparison"],
    sections: [
      {
        heading: "The Reality of Geographic Cost of Living",
        id: "col-reality",
        content: `
          <p>Relocating for a higher-paying job is a common career move, but the 'raise' is often illusory. Cost of living (COL) is driven by three main forces: housing costs (rent or mortgage rates), state/local tax structures, and local goods index (services, utilities, food).</p>
          <p>If you move from a city with a cost-of-living index of 100 (the national average, like Indianapolis) to a city with an index of 180 (like San Francisco or Manhattan), your expenses do not just increase slightly—they nearly double. If your salary only increases by 20%, you are actually taking a massive pay cut in terms of raw purchasing power.</p>
        `
      },
      {
        heading: "State Tax Differentials: The 0% State Advantage",
        id: "state-tax-advantage",
        content: `
          <p>One of the largest factors in relocation math is state income tax. Nine US states have no state income tax on earned wages: Alaska, Florida, Nevada, South Dakota, Tennessee, Texas, Washington, and Wyoming. (New Hampshire has no wage tax but taxes interest/dividends).</p>
          <p>If you are relocating from California (brackets up to 13.3%) or New York State (up to 10.9% plus NYC tax), moving to Texas or Washington instantly saves you up to 10–15% of your income at the source. This tax saving directly boosts your Adjusted Value without needing to negotiate a higher base salary from the employer.</p>
        `
      },
      {
        heading: "Relocation Math: Worked Example",
        id: "relocation-worked-example",
        content: `
          <p>Let's look at a worked example of relocating from Dallas, Texas, to New York City. Sofia wants to know what salary she needs in NYC to maintain her Dallas lifestyle:</p>
          <div class="overflow-x-auto my-6 border border-white/8 rounded-lg">
            <table class="w-full text-left border-collapse text-sm">
              <thead>
                <tr class="border-b border-white/8 bg-white/4">
                  <th class="p-3">Expense Category</th>
                  <th class="p-3">Dallas Baseline (101 Index)</th>
                  <th class="p-3">NYC Equivalent (220 Index)</th>
                </tr>
              </thead>
              <tbody>
                <tr class="border-b border-white/4">
                  <td class="p-3 font-semibold">Gross Salary</td>
                  <td class="p-3">$130,000</td>
                  <td class="p-3 font-bold text-brand-gold">$245,000 (Required)</td>
                </tr>
                <tr class="border-b border-white/4 bg-white/1">
                  <td class="p-3 font-semibold">State & Local Income Tax</td>
                  <td class="p-3">$0 (0% TX Tax)</td>
                  <td class="p-3">-$24,500 (10% NY/NYC Tax)</td>
                </tr>
                <tr class="border-b border-white/4">
                  <td class="p-3 font-semibold">Take-home Cash</td>
                  <td class="p-3">$94,000 (after Federal Tax)</td>
                  <td class="p-3">$148,000 (after Fed + NY Tax)</td>
                </tr>
                <tr class="border-b border-white/4 bg-white/1">
                  <td class="p-3 font-semibold">Rent Adjustment (Manhattan vs Dallas)</td>
                  <td class="p-3">-$24,000 ($2k/mo)</td>
                  <td class="p-3">-$72,000 ($6k/mo equivalent)</td>
                </tr>
                <tr class="border-b border-white/4">
                  <td class="p-3 font-semibold">Local Goods & Services (Groceries, utilities)</td>
                  <td class="p-3">-$28,000</td>
                  <td class="p-3">-$44,000</td>
                </tr>
                <tr class="bg-brand-gold/10 font-bold">
                  <td class="p-3 text-brand-gold">Adjusted Value (Purchasing Power)</td>
                  <td class="p-3 text-brand-gold">$42,000 (Savings rate)</td>
                  <td class="p-3 text-brand-gold">$32,000 (Savings rate)</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p>To preserve her exact purchasing power and savings potential, Sofia needs to earn at least <strong>$245,000 in NYC</strong> to equal her <strong>$130,000 salary in Dallas</strong>. If the NYC recruiter offers $180,000, she must recognize that it is a substantial reduction in her standard of living.</p>
        `
      }
    ],
    faqs: [
      {
        question: "How does the C2ER Cost of Living index work?",
        answer: "The Council for Community and Economic Research (C2ER) COLI index measures relative price levels for consumer goods and services in participating areas. The national average index is set at 100. An index of 130 indicates that costs are 30% higher than the national average, while 85 indicates costs are 15% lower."
      },
      {
        question: "Should I accept a lower offer if relocation is covered?",
        answer: "Relocation coverage (typically $5,000–$15,000) is a one-time moving benefit. It offsets the direct cost of movers, flights, and security deposits. It does not offset the recurring monthly tax drag or rental premiums. Never accept a lower permanent salary based on a one-time relocation payout."
      },
      {
        question: "How do I negotiate for a geographic salary adjustment?",
        answer: "Present the cost-of-living data objectively: 'To make the relocation viable and maintain equivalent purchasing power relative to my current baseline in [City A], I am targeting a base compensation of [Target Salary], which accounts for the [City B] progressive tax rate and housing index. I am excited about the role and want to make sure the transition is sustainable.'"
      }
    ]
  },
  {
    slug: "evaluating-startup-equity-offers",
    title: "How to Evaluate Startup Equity: Options vs. RSUs",
    metaTitle: "Evaluating Startup Equity | What's My Offer",
    metaDescription: "Learn how to evaluate startup equity offers. Compare stock options vs RSUs, calculate risk discounts, and integrate equity into your Adjusted Value.",
    keywords: [
      "equity vs cash job offers",
      "how to evaluate startup equity",
      "stock options vs rsus",
      "equity vesting schedule",
      "startup compensation calculator"
    ],
    lastUpdated: "2026-06-06",
    tldr: "Equity is a primary wealth builder in tech, but it is highly variable. Public company RSUs are liquid cash-equivalents, whereas early-stage stock options are lottery tickets. To value an offer, you must discount equity based on liquidity, vesting structures, and company risk stage.",
    relatedSlugs: ["compare-job-offers", "salary-vs-adjusted-value", "negotiate-salary-competing-offer"],
    sections: [
      {
        heading: "The Equity Spectrum: RSUs vs. Stock Options",
        id: "equity-spectrum",
        content: `
          <p>Not all company shares are created equal. The type of equity you receive depends on the maturity of the company:</p>
          <ul class="list-disc pl-6 space-y-2 mt-4">
            <li><strong>Restricted Stock Units (RSUs):</strong> Common in public companies (like Google, Apple, Microsoft) and late-stage startups. They represent actual shares of stock given to you. Once they vest, they are yours and can be sold immediately for cash. They are highly liquid.</li>
            <li><strong>Stock Options:</strong> Common in early-stage startups (Seed through Series C). They do not give you stock directly; instead, they give you the <em>right to purchase</em> stock at a fixed price (the strike price). If the stock price goes up, you profit on the difference. If it goes down or the company never exits, they are worth zero.</li>
          </ul>
        `
      },
      {
        heading: "WMO Equity Risk-Discount Model",
        id: "risk-discount-model",
        content: `
          <p>To prevent anchoring to unrealistic paper wealth, we apply a <strong>liquidity risk multiplier</strong> to equity components in our Adjusted Value engine:</p>
          <div class="overflow-x-auto my-6 border border-white/8 rounded-lg">
            <table class="w-full text-left border-collapse text-sm">
              <thead>
                <tr class="border-b border-white/8 bg-white/4">
                  <th class="p-3">Company Stage</th>
                  <th class="p-3">Liquidity Profile</th>
                  <th class="p-3 text-brand-gold">Risk Multiplier</th>
                </tr>
              </thead>
              <tbody>
                <tr class="border-b border-white/4">
                  <td class="p-3 font-semibold">Public Company (NASDAQ/NYSE)</td>
                  <td class="p-3">Instant market liquidity</td>
                  <td class="p-3 text-brand-teal">95% - 100%</td>
                </tr>
                <tr class="border-b border-white/4 bg-white/1">
                  <td class="p-3 font-semibold">Late-Stage Private (Series E+)</td>
                  <td class="p-3">Occasional secondary tenders</td>
                  <td class="p-3">75% - 85%</td>
                </tr>
                <tr class="border-b border-white/4">
                  <td class="p-3 font-semibold">Mid-Stage Private (Series C/D)</td>
                  <td class="p-3">Illiquid, moderate exit likelihood</td>
                  <td class="p-3">40% - 60%</td>
                </tr>
                <tr class="border-b border-white/4 bg-white/1">
                  <td class="p-3 font-semibold">Early-Stage (Seed / Series A/B)</td>
                  <td class="p-3">Highly illiquid, 90% failure rate</td>
                  <td class="p-3 text-brand-rose">10% - 25%</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p>For example, if an early-stage startup offers you $100,000 in stock options yearly, you should only value that component at $15,000–$25,000 in your Adjusted Value model. If a public company offers $100,000 in RSUs, it is virtually cash-equivalent at $95,000–$100,000.</p>
        `
      },
      {
        heading: "Vesting Schedules and the 1-Year Cliff",
        id: "vesting-schedules",
        content: `
          <p>Equity is never handed to you on day one. It is earned over time through a <strong>vesting schedule</strong>. The standard structure is 4-year vesting with a 1-year cliff:</p>
          <ul class="list-disc pl-6 space-y-2 mt-4">
            <li><strong>The Cliff:</strong> You must stay at the company for exactly 12 months to receive any equity at all. If you leave or are laid off at 11 months, you get 0%. At the 1-year mark, 25% of your total grant vests instantly.</li>
            <li><strong>Monthly/Quarterly Vesting:</strong> After the cliff, the remaining 75% vests in equal monthly or quarterly increments over the next 36 months (1/48th of the total grant per month).</li>
          </ul>
          <p>If you plan to stay at a company for only 18 months, do not model the full 4-year equity package. Calculate your Adjusted Value based only on the 37.5% of equity that will vest during your tenure.</p>
        `
      }
    ],
    faqs: [
      {
        question: "What is a strike price?",
        answer: "A strike price is the set price per share at which you can purchase your options. It is typically determined by the fair market value (409A valuation) of the company's stock when your options are granted. You only make money if the stock's exit value exceeds this strike price."
      },
      {
        question: "How are RSUs taxed in the US?",
        answer: "RSUs are taxed as ordinary income at the moment they vest. Your employer will typically sell a portion of the vesting shares (usually 22–35%) automatically to cover federal, state, and local income taxes, delivering the remaining shares to your brokerage account."
      },
      {
        question: "Can I negotiate my equity grant?",
        answer: "Yes. In tech, equity is often the easiest component to negotiate because it does not directly impact the company's immediate cash flow. If base salary is capped, request a 20–30% increase in the initial equity grant size."
      }
    ]
  }
];
