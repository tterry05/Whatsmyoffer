import type { Guide } from "./guide-types";

export const additionalGuides: Guide[] = [
  {
    slug: "401k-match-job-offer-value",
    title: "How Much Is a 401(k) Match Actually Worth?",
    metaTitle: "401k Match Job Offer Value | What's My Offer",
    metaDescription:
      "Calculate the real dollar value of a 401(k) employer match in your job offer. Compare match formulas, vesting schedules, and how they affect Adjusted Value.",
    keywords: ["401k match job offer", "employer match value", "401k comparison offers", "retirement match calculator"],
    lastUpdated: "2026-04-18",
    tldr: "A 6% match on $150k base is $9,000 of free money every year — but only if you're vested and actually contribute enough to capture the full match. Always run the numbers before you treat two offers as equal.",
    relatedSlugs: ["compare-job-offers", "hidden-benefits-job-offer-comparison", "salary-vs-adjusted-value"],
    sections: [
      {
        heading: "The Match Formula Most People Skip",
        id: "match-formula",
        content: `
          <p>Employers describe 401(k) matches in shorthand: "50% up to 6%" or "100% on first 4%." The translation matters. A <strong>50% match up to 6%</strong> on a $150,000 salary means you contribute 6% ($9,000) and the company adds half ($4,500). A <strong>100% match up to 4%</strong> means you put in 4% ($6,000) and they match dollar-for-dollar ($6,000).</p>
          <p>Before comparing offers, write out each formula with your actual base salary. The difference between a 3% and 6% match on $180k is $5,400 per year — every year you're fully vested.</p>
        `,
      },
      {
        heading: "Checklist: What to Verify Before You Count It",
        id: "verification-checklist",
        content: `
          <ol class="list-decimal pl-6 space-y-3 mt-2">
            <li><strong>Match percentage and cap:</strong> What fraction of your contribution do they match, and up to what percent of salary?</li>
            <li><strong>Vesting schedule:</strong> Is the match fully vested on day one, or does it cliff-vest over 3–4 years?</li>
            <li><strong>Eligibility delay:</strong> Some plans don't start matching until you've been there 6–12 months.</li>
            <li><strong>Your contribution requirement:</strong> You must contribute to get the match. Budget for that.</li>
            <li><strong>Plan quality:</strong> High expense-ratio funds can erode match value over time — worth a glance, not a deep dive at offer stage.</li>
          </ol>
        `,
      },
      {
        heading: "Worked Example: Two Offers, Same Base",
        id: "worked-example",
        content: `
          <p>Jamie has two $160,000 base offers. Company A matches 100% up to 4%. Company B matches 50% up to 8%.</p>
          <ul class="list-disc pl-6 space-y-2 mt-3">
            <li><strong>Company A:</strong> Contribute $6,400 (4%), receive $6,400 match → <strong>$12,800 total/year</strong></li>
            <li><strong>Company B:</strong> Contribute $12,800 (8%), receive $6,400 match → <strong>$19,200 total/year</strong></li>
          </ul>
          <p>Company B's match is worth $6,400 more annually — but only if Jamie can afford to defer an extra $6,400 into the plan. If cash flow is tight in year one, Company A's simpler structure might actually net more in hand.</p>
        `,
      },
    ],
    faqs: [
      {
        question: "Should I count an unvested 401(k) match in Adjusted Value?",
        answer: "If you plan to stay less than the vesting cliff, discount heavily or exclude it. A 4-year graded vest on a 2-year stay means you might only keep 50% of accumulated match.",
      },
      {
        question: "Is a 401(k) match taxed?",
        answer: "Contributions are pre-tax; the match goes into your account pre-tax too. You pay ordinary income tax when you withdraw in retirement.",
      },
      {
        question: "Can I negotiate a better 401(k) match?",
        answer: "Sometimes. Companies often have more flexibility on match formula or immediate vesting than on base salary, especially if they can't move the number you asked for.",
      },
    ],
  },
  {
    slug: "health-insurance-offer-comparison",
    title: "Comparing Health Insurance Between Job Offers",
    metaTitle: "Health Insurance Job Offer Comparison | What's My Offer",
    metaDescription:
      "Learn how to compare health insurance benefits across job offers — premiums, deductibles, employer contributions, and family coverage costs.",
    keywords: ["health insurance job offer", "compare employer health benefits", "premium vs deductible", "family coverage job offer"],
    lastUpdated: "2026-04-22",
    tldr: "Two offers with the same base salary can differ by $8,000–$12,000 a year in health costs alone once you factor in premiums, deductibles, and whether the employer covers dependents.",
    relatedSlugs: ["hidden-benefits-job-offer-comparison", "compare-job-offers", "401k-match-job-offer-value"],
    sections: [
      {
        heading: "Premium, Deductible, or Employer Share — Pick Your Pain",
        id: "premium-deductible-tradeoff",
        content: `
          <p>Health plans come in three flavors that matter for offer comparison: what you pay per paycheck (premium), what you pay before insurance kicks in (deductible), and what your employer subsidizes.</p>
          <p>A low-premium plan with a $5,000 deductible looks cheap until you need care. A high-premium plan with a $500 deductible costs more every month but protects you from surprise bills. For offer math, estimate your expected annual usage — not just the sticker premium.</p>
        `,
      },
      {
        heading: "Side-by-Side: What to Line Up",
        id: "comparison-table",
        content: `
          <div class="overflow-x-auto my-4 border border-white/8 rounded-lg">
            <table class="w-full text-left border-collapse text-sm">
              <thead>
                <tr class="border-b border-white/8 bg-white/4">
                  <th class="p-3">Field</th>
                  <th class="p-3">Why it matters</th>
                </tr>
              </thead>
              <tbody>
                <tr class="border-b border-white/4"><td class="p-3 font-semibold">Employee premium (monthly)</td><td class="p-3">Direct post-tax or pre-tax cost every paycheck</td></tr>
                <tr class="border-b border-white/4 bg-white/1"><td class="p-3 font-semibold">Employer premium share</td><td class="p-3">100% employer-paid family coverage can be worth $15k+/year</td></tr>
                <tr class="border-b border-white/4"><td class="p-3 font-semibold">Deductible (individual / family)</td><td class="p-3">Your out-of-pocket before coinsurance</td></tr>
                <tr class="border-b border-white/4 bg-white/1"><td class="p-3 font-semibold">Out-of-pocket max</td><td class="p-3">Worst-case annual exposure</td></tr>
                <tr class="border-b border-white/4"><td class="p-3 font-semibold">HSA eligibility + employer HSA contribution</td><td class="p-3">Triple-tax-advantaged savings on top of premium math</td></tr>
                <tr><td class="p-3 font-semibold">Network (PPO vs HDHP vs HMO)</td><td class="p-3">Affects whether your current doctors stay in-network</td></tr>
              </tbody>
            </table>
          </div>
        `,
      },
      {
        heading: "Family Coverage: Where Offers Diverge Most",
        id: "family-coverage",
        content: `
          <p>Single coverage differences are often a few hundred dollars a month. Add a spouse and two kids and the gap explodes. One employer might cover 90% of family premiums; another might cover 60%. On a $1,800/month family plan, that's $648/month — <strong>$7,776 per year</strong> — before anyone visits a doctor.</p>
          <p>If you're comparing offers and you have dependents, ask HR for the exact family premium split, not just the employee-only rate on the benefits summary.</p>
        `,
      },
    ],
    faqs: [
      {
        question: "Should I pick the plan with the lowest premium?",
        answer: "Only if you're healthy, rarely use care, and have an emergency fund to cover the deductible. Otherwise, total expected cost (premium + likely out-of-pocket) is the better comparison metric.",
      },
      {
        question: "When do benefits start after I join?",
        answer: "Many employers start coverage the first of the month after your start date; some have a 30- or 60-day waiting period. A gap in coverage has a real cost — factor it in if you're leaving a job mid-year.",
      },
      {
        question: "How do I put a dollar value on health benefits for Adjusted Value?",
        answer: "Use employer premium contributions plus any HSA seed money as a positive adjustment. Subtract your expected out-of-pocket (premium + deductible usage) as a negative. WMO models employer-paid premium share as a direct benefits value add.",
      },
    ],
  },
  {
    slug: "sign-on-bonus-vs-base-salary",
    title: "Sign-On Bonus vs. Base Salary: Don't Fall for the Lump Sum",
    metaTitle: "Sign-On Bonus vs Base Salary | What's My Offer",
    metaDescription:
      "Why a $20k sign-on bonus isn't the same as a $20k raise. Learn clawback clauses, tax timing, and how to compare one-time vs recurring compensation.",
    keywords: ["sign on bonus vs salary", "signing bonus clawback", "job offer sign on bonus", "negotiate sign on bonus"],
    lastUpdated: "2026-05-03",
    tldr: "A sign-on bonus feels like free money, but it's a one-time payment with strings attached. Base salary compounds every year; a bonus doesn't. Always annualize before you compare.",
    relatedSlugs: ["negotiate-salary-competing-offer", "salary-vs-adjusted-value", "how-to-read-a-job-offer-letter"],
    sections: [
      {
        heading: "Myth vs. Reality",
        id: "myths",
        content: `
          <p><strong>Myth:</strong> A $25,000 sign-on bonus makes up for a $15,000 lower base.<br/>
          <strong>Reality:</strong> The bonus pays once. The base gap repeats every year — and flows into your next raise, bonus target, and 401(k) match.</p>
          <p><strong>Myth:</strong> Sign-on bonuses are always yours to keep.<br/>
          <strong>Reality:</strong> Clawback clauses are standard. Leave before 12–24 months and you may owe the full amount back, sometimes with interest.</p>
          <p><strong>Myth:</strong> Bonuses are taxed at a special lower rate.<br/>
          <strong>Reality:</strong> Supplemental withholding often looks like 22% flat, but it all reconciles on your annual return. The timing hit to your cash flow is real even if the ultimate tax isn't higher.</p>
        `,
      },
      {
        heading: "When a Sign-On Bonus Actually Makes Sense",
        id: "when-it-works",
        content: `
          <ul class="list-disc pl-6 space-y-2">
            <li>You're leaving unvested equity or a deferred bonus behind — the sign-on replaces sunk cost.</li>
            <li>The company has a hard base-salary band but a separate signing budget.</li>
            <li>You need cash for relocation deposits, moving costs, or bridging a gap between jobs.</li>
            <li>You're confident you'll stay past the clawback window.</li>
          </ul>
          <p>When none of those apply, push for base instead. A $10k base increase on $150k is worth more than a $20k sign-on over a 3-year horizon once you account for match, raises, and the bonus disappearing in year two.</p>
        `,
      },
    ],
    faqs: [
      {
        question: "What is a typical sign-on bonus clawback period?",
        answer: "12 months is common; 24 months appears at larger companies. Read the repayment terms — some require gross payback even if taxes were withheld.",
      },
      {
        question: "Can I negotiate a sign-on bonus if base is fixed?",
        answer: "Yes. Recruiters often have signing-bonus authority when base is capped. Ask for $15k–$25k to bridge a gap, especially if you're walking away from unvested compensation.",
      },
      {
        question: "How should I model a sign-on bonus in Adjusted Value?",
        answer: "Treat it as year-one income only, not recurring compensation. WMO annualizes recurring components; one-time bonuses are shown separately so they don't inflate long-term comparisons.",
      },
    ],
  },
  {
    slug: "evaluating-hybrid-work-offers",
    title: "Evaluating Hybrid Work Offers: The 2-Day Office Trap",
    metaTitle: "Evaluating Hybrid Work Offers | What's My Offer",
    metaDescription:
      "How to compare hybrid vs remote vs full in-office offers. Factor commute days, housing lock-in, and flexibility premiums into your decision.",
    keywords: ["hybrid work job offer", "hybrid vs remote salary", "days in office comparison", "flexibility premium job offer"],
    lastUpdated: "2026-05-07",
    tldr: "Hybrid isn't halfway between remote and office — it's office compensation with office housing costs and partial commute drag. Two days a week still anchors you to an expensive metro.",
    relatedSlugs: ["remote-vs-office-offer-comparison", "compare-job-offers", "cost-of-living-salary-adjustment"],
    sections: [
      {
        heading: "Step 1: Count Your Office Days Honestly",
        id: "step-1",
        content: `<p>Read the policy, not the recruiter's summary. "Hybrid" can mean 2 days, 3 days, or "flexible with manager approval" that becomes 5 days after six months. Get the expected in-office days in writing before you model commute costs.</p>`,
      },
      {
        heading: "Step 2: Price the Commute You Still Have",
        id: "step-2",
        content: `<p>Two days a week × 50 weeks × 1 hour each way = 100 hours of unpaid travel. At a $70/hour equivalent rate with a 50% personal-time discount, that's $3,500 in opportunity cost — plus parking, gas, or transit for those days. Hybrid saves money versus 5-day office, but it's not zero.</p>`,
      },
      {
        heading: "Step 3: Check the Housing Lock-In",
        id: "step-3",
        content: `<p>Remote workers can live in Nashville and earn SF rates. Hybrid workers need to be within commuting distance of SF rents. That housing anchor often costs more than the commute itself. If the hybrid offer requires relocation to a high-COL city, run a full geographic Adjusted Value comparison.</p>`,
      },
      {
        heading: "Step 4: Negotiate the Schedule Before You Sign",
        id: "step-4",
        content: `<p>Flexibility is negotiable. Ask for: fixed WFH days (e.g., Mon/Fri remote), a 90-day trial before mandatory office days, or a remote-work stipend to offset transit. If they won't move on base, schedule flexibility is often easier to get.</p>`,
      },
    ],
    faqs: [
      {
        question: "Is hybrid worth a higher salary than fully remote?",
        answer: "Only if the in-office days deliver clear career value — mentorship, visibility, or team culture you can't get remotely. Otherwise, remote usually wins on Adjusted Value because you decouple salary from housing market.",
      },
      {
        question: "What if the hybrid policy changes after I join?",
        answer: "It happens. Ask about change history during interviews. Some offer letters include language about policy changes — if yours doesn't, that's a conversation worth having before you accept.",
      },
      {
        question: "How does WMO model hybrid vs remote?",
        answer: "We apply commute cost and time value proportional to in-office days per week, and use the work location's COL index for housing unless you specify a different home address.",
      },
    ],
  },
  {
    slug: "evaluating-your-first-job-offer",
    title: "Your First Real Offer: A Walkthrough",
    metaTitle: "Evaluating Your First Job Offer | What's My Offer",
    metaDescription:
      "New grad or early-career? Here's how to evaluate your first job offer beyond the starting salary — benefits, location, growth, and what you can negotiate.",
    keywords: ["first job offer", "new grad salary negotiation", "evaluating first offer", "entry level job offer"],
    lastUpdated: "2026-04-15",
    tldr: "Your first offer sets a baseline that follows you for years. Don't accept on excitement alone — run the full picture including rent, loan payments, and whether the role actually builds the career you want.",
    relatedSlugs: ["how-to-read-a-job-offer-letter", "compare-job-offers", "401k-match-job-offer-value"],
    sections: [
      {
        heading: "Maya's Story: $78k Felt Great Until She Ran the Rent",
        id: "case-study",
        content: `
          <p>Maya graduated with a CS degree and got a $78,000 offer from a mid-size SaaS company in Boston. Her roommate said "take it — that's good money." Maya almost signed that week.</p>
          <p>Then she mapped it out: after Massachusetts state tax and federal withholding, take-home was roughly $4,800/month. Her share of a 2-bedroom in Cambridge was $1,650. Student loans ate $420. Groceries, transit, and phone brought fixed costs to about $3,100. That left $1,700 for everything else — savings, emergencies, the occasional dinner out.</p>
          <p>She had a second offer at $72,000 in Raleigh with cheaper rent ($950) and no state income tax on wages. Adjusted Value favored Raleigh by about $400/month in spending power, even with the lower headline. Maya took Raleigh, stayed two years, and jumped to $95k — with a savings account that actually had a balance.</p>
          <p>The lesson isn't "avoid Boston." It's: <em>headline salary minus where you live minus what you owe equals what you actually get to live on.</em></p>
        `,
      },
      {
        heading: "What Early-Career Candidates Can Still Negotiate",
        id: "what-to-negotiate",
        content: `
          <ul class="list-disc pl-6 space-y-2">
            <li><strong>Start date:</strong> Buy time to compare other processes.</li>
            <li><strong>Sign-on bonus:</strong> Often easier than base for new grads.</li>
            <li><strong>Relocation assistance:</strong> Even partial coverage helps.</li>
            <li><strong>Title and level:</strong> Affects your next jump more than you'd think.</li>
            <li><strong>Remote/hybrid flexibility:</strong> Changes your housing options entirely.</li>
          </ul>
        `,
      },
    ],
    faqs: [
      {
        question: "Should I accept the first offer I get?",
        answer: "Not automatically. If you have other processes active, ask for 1–2 weeks. Most reasonable employers expect comparison time. If they're pressuring you to sign in 48 hours with no competing offer, that's a yellow flag.",
      },
      {
        question: "Is it okay to negotiate as a new grad?",
        answer: "Yes — politely and with data. 'I'm excited about the role. Based on my research and another conversation I'm having, I was hoping we could discuss $X base' is a normal conversation, not an insult.",
      },
      {
        question: "What matters more than salary early in career?",
        answer: "Skill growth, manager quality, and whether the role builds a credible story for your next move. A lower-paying role on a strong team can outearn a higher-paying dead-end job within three years.",
      },
    ],
  },
  {
    slug: "counter-offer-from-current-employer",
    title: "Should You Take a Counter-Offer from Your Current Employer?",
    metaTitle: "Counter Offer From Current Employer | What's My Offer",
    metaDescription:
      "Got a counter-offer after resigning? Learn why most counter-offers fail within 12 months and how to decide if staying is actually worth it.",
    keywords: ["counter offer current employer", "should I accept counter offer", "resignation counter offer", "stay or leave job"],
    lastUpdated: "2026-05-11",
    tldr: "Counter-offers usually patch a salary gap, not the reason you wanted to leave. If culture, growth, or burnout drove your search, a raise rarely fixes it — and your employer may remember you tried to go.",
    relatedSlugs: ["negotiate-salary-competing-offer", "compare-job-offers", "handling-offer-deadlines"],
    sections: [
      {
        heading: "Decision Framework",
        id: "decision-framework",
        content: `
          <p>Ask yourself four questions before you accept:</p>
          <ol class="list-decimal pl-6 space-y-3 mt-3">
            <li><strong>Was money the only problem?</strong> If yes, a counter might work. If no, money won't fix the rest.</li>
            <li><strong>Is the raise real or deferred?</strong> Immediate base increase beats a promised bonus you'll chase for months.</li>
            <li><strong>What changed besides pay?</strong> Title, team, projects, manager — or just a number to keep you quiet?</li>
            <li><strong>Can you trust the relationship after this?</strong> Some managers handle it well. Some mark you as disloyal.</li>
          </ol>
        `,
      },
      {
        heading: "The Numbers Side",
        id: "numbers-side",
        content: `
          <p>Run the counter against your external offer using Adjusted Value, not just base salary. Your current employer already knows your commute, your benefits enrollment, and your tax situation — compare apples to apples.</p>
          <p>If the counter beats the external offer by less than 10% on Adjusted Value, the non-financial reasons to leave often still win. If it beats by 20%+ and addresses your core complaint, staying can make sense.</p>
        `,
      },
    ],
    faqs: [
      {
        question: "Do most people who accept counter-offers leave anyway?",
        answer: "Industry surveys suggest roughly 50–80% leave within 12 months. The raise buys time; it rarely fixes structural issues like limited promotion paths or bad management.",
      },
      {
        question: "Will my employer trust me less after a counter-offer?",
        answer: "It depends on the company and manager. Some treat it as normal negotiation. Others remember at review time. You know your environment better than any guide does.",
      },
      {
        question: "Can I use a counter-offer to improve the external offer?",
        answer: "Carefully. You can tell your preferred new employer you've received a counter and ask if there's flexibility — without sharing confidential documents. Transparency builds trust; ultimatums burn bridges.",
      },
    ],
  },
  {
    slug: "hsa-employer-contribution-value",
    title: "HSA Employer Contributions: Quick Reference",
    metaTitle: "HSA Employer Contribution Value | What's My Offer",
    metaDescription:
      "How to value employer HSA seed contributions in a job offer. Triple tax advantage, annual limits, and comparison with FSA and traditional health plans.",
    keywords: ["hsa employer contribution", "health savings account job offer", "hsa vs fsa", "hdhp hsa value"],
    lastUpdated: "2026-04-28",
    tldr: "An employer HSA contribution of $1,500/year is worth more than $1,500 of taxable salary because HSA dollars are triple-tax-advantaged — but only if you're on a qualifying high-deductible plan.",
    relatedSlugs: ["health-insurance-offer-comparison", "hidden-benefits-job-offer-comparison", "401k-match-job-offer-value"],
    sections: [
      {
        heading: "HSA at a Glance",
        id: "hsa-glance",
        content: `
          <ul class="list-none space-y-2 text-sm">
            <li><strong>Eligibility:</strong> Must be enrolled in an IRS-qualified HDHP; no other disqualifying coverage.</li>
            <li><strong>2026 employee contribution limit:</strong> $4,300 individual / $8,550 family (verify current IRS limits at offer time).</li>
            <li><strong>Employer seed:</strong> Often $500–$2,000/year; counts toward limit.</li>
            <li><strong>Tax treatment:</strong> Pre-tax in, tax-free growth, tax-free out for qualified medical expenses.</li>
            <li><strong>Portability:</strong> Yours forever — not use-it-or-lose-it like an FSA.</li>
          </ul>
        `,
      },
      {
        heading: "How to Compare HSA Offers",
        id: "compare-hsa",
        content: `
          <p>Add employer HSA seed to your benefits value column. Subtract higher HDHP deductibles if you expect regular medical spend. For healthy singles who max the HSA and invest the balance, employer seeds compound for decades — that's real wealth-building value beyond year-one cash flow.</p>
        `,
      },
    ],
    faqs: [
      {
        question: "Is an HSA better than a lower-deductible PPO?",
        answer: "For high earners with low expected medical costs who can afford the deductible, often yes. For families with chronic conditions or planned procedures, run expected out-of-pocket on both plan types.",
      },
      {
        question: "Does employer HSA money vest immediately?",
        answer: "Usually yes — it's deposited per payroll or as an annual lump. Unlike 401(k) match, there's typically no vesting schedule on HSA employer contributions.",
      },
      {
        question: "Can I contribute to an HSA if my spouse has a separate FSA?",
        answer: "Often no — spouse FSA coverage can disqualify you unless it's a limited-purpose FSA. Check IRS rules and your spouse's plan before counting HSA eligibility.",
      },
    ],
  },
  {
    slug: "calculating-pto-value-in-offers",
    title: "What Is Unlimited PTO Actually Worth?",
    metaTitle: "PTO Value in Job Offers | What's My Offer",
    metaDescription:
      "Calculate the dollar value of paid time off in job offers. Compare fixed PTO days vs unlimited policies and factor leave into Adjusted Value.",
    keywords: ["pto value job offer", "unlimited pto worth", "paid time off comparison", "vacation days job offer"],
    lastUpdated: "2026-05-25",
    tldr: "Fifteen extra PTO days on a $120k salary is roughly $6,900 of compensation — if you actually take them. Unlimited PTO often means less time off, not more.",
    relatedSlugs: ["hidden-benefits-job-offer-comparison", "compare-job-offers", "remote-vs-office-offer-comparison"],
    sections: [
      {
        heading: "The Simple Math",
        id: "simple-math",
        content: `
          <div class="my-4 p-5 border border-white/8 bg-white/2 rounded-xl">
            <code class="text-brand-gold font-mono block text-sm text-center">PTO Value = (Annual Salary ÷ 2,080 hours) × PTO Hours</code>
          </div>
          <p>Example: $120,000 salary → ~$57.69/hour. Twenty PTO days (160 hours) → <strong>$9,231</strong> of compensation value. Compare that directly when one offer gives 15 days and another gives 25.</p>
        `,
      },
      {
        heading: "Unlimited PTO: Read the Fine Print",
        id: "unlimited-pto",
        content: `
          <p>Unlimited PTO sounds generous. In practice, employees at unlimited-PTO companies often take <em>fewer</em> days because there's no accrual to track and social pressure discourages long absences. Ask current employees (via Blind, LinkedIn, or interview loops) how many days people actually take.</p>
          <p>Also check: separate sick leave? Parental leave beyond PTO? Company shutdown days between Christmas and New Year? Those aren't always included in "unlimited."</p>
        `,
      },
    ],
    faqs: [
      {
        question: "Should I negotiate for more PTO instead of base salary?",
        answer: "Yes, especially if base is capped. An extra week of PTO is often easier for HR to approve than a $5k base increase, and it has real dollar value.",
      },
      {
        question: "Do unused PTO days get paid out when I leave?",
        answer: "Depends on state law and company policy. Some states require payout of accrued PTO; unlimited policies often have nothing to pay out because nothing accrues.",
      },
      {
        question: "How does WMO count PTO in Adjusted Value?",
        answer: "We convert PTO days to hourly value using base salary and add it to the benefits column. Unlimited policies use a conservative assumed usage unless you specify actual days taken.",
      },
    ],
  },
  {
    slug: "two-body-problem-relocation-decisions",
    title: "The Two-Body Problem: When Your Partner Has a Career Too",
    metaTitle: "Two Body Problem Relocation Job Offer | What's My Offer",
    metaDescription:
      "Relocating for a job when your partner also works? How to compare dual-career cities, trailing spouse risk, and household Adjusted Value.",
    keywords: ["two body problem relocation", "dual career couple job offer", "trailing spouse career", "relocating with partner"],
    lastUpdated: "2026-04-19",
    tldr: "Your offer might look great in isolation — but if your partner's career stalls or they take a pay cut, household Adjusted Value can drop even when your salary goes up.",
    relatedSlugs: ["cost-of-living-salary-adjustment", "compare-job-offers", "chicago-vs-nashville-relocation"],
    sections: [
      {
        heading: "Household Math, Not Individual Math",
        id: "household-math",
        content: `
          <p>Alex got a $40k raise to move from Portland to Austin. On paper, great move — Texas has no state income tax and lower COL. But Alex's partner, Sam, was a nurse with seniority at a Portland hospital. In Austin, Sam took a $12k pay cut and lost preferred shift scheduling. Net household gain: closer to $15k than $40k, minus moving costs and Sam's morale hit.</p>
          <p>When you're in a dual-career household, run Adjusted Value on <em>combined</em> income in both locations. Include partner job market depth for their field — tech transfers easier than specialized healthcare, academia, or government roles tied to specific regions.</p>
        `,
      },
      {
        heading: "Questions to Ask Before You Both Move",
        id: "questions",
        content: `
          <ul class="list-disc pl-6 space-y-2">
            <li>What's the job market density for my partner's role in the target city?</li>
            <li>Can either of us go remote to decouple from one location?</li>
            <li>What's the trailing timeline if partner can't find work in 6 months?</li>
            <li>Does the offer include spousal job search assistance or relocation counseling?</li>
            <li>What's the cost of a one-income household temporarily — can we sustain it?</li>
          </ul>
        `,
      },
    ],
    faqs: [
      {
        question: "Should I ask for relocation help for my partner's job search?",
        answer: "You can ask. Some large employers offer spousal placement services or extended relocation timelines. It doesn't hurt to request — worst case they say no.",
      },
      {
        question: "What if only one of us gets a great offer?",
        answer: "Model the household outcome, not just the winner's offer. A mediocre market for the other person's career can erase a headline raise. Long-distance for a defined period is sometimes the least-bad option.",
      },
      {
        question: "How does WMO handle dual-income households?",
        answer: "You can add multiple offers and a current-job baseline in one workspace. Compare household Adjusted Value by modeling both incomes and shared expenses in each location.",
      },
    ],
  },
  {
    slug: "handling-offer-deadlines",
    title: "Offer Deadlines: What to Do When They Want an Answer Friday",
    metaTitle: "Handling Job Offer Deadlines | What's My Offer",
    metaDescription:
      "Recruiter pressuring you to decide fast? Learn what's normal, how to ask for more time, and when a short deadline is a red flag.",
    keywords: ["job offer deadline", "extend offer deadline", "recruiter pressure accept offer", "how long to decide job offer"],
    lastUpdated: "2026-05-14",
    tldr: "A week to decide on a standard corporate offer is normal. Forty-eight hours with no competing process is pressure, not urgency. You can almost always ask for more time — politely.",
    relatedSlugs: ["negotiate-salary-competing-offer", "how-to-read-a-job-offer-letter", "counter-offer-from-current-employer"],
    sections: [
      {
        heading: "FAQ: Deadlines",
        id: "deadline-faq-intro",
        content: `<p>Most deadline anxiety comes from not knowing what's standard. Here are the situations we see most often:</p>`,
      },
    ],
    faqs: [
      {
        question: "How long should I have to decide on a job offer?",
        answer: "5–7 business days is standard for most professional roles. Executive or academic offers may allow 2–4 weeks. Startups moving fast sometimes ask for 2–3 days — you can still request more time.",
      },
      {
        question: "How do I ask for an extension?",
        answer: "Email: 'Thank you for the offer — I'm very interested. I'm wrapping up another process and want to make a thoughtful decision. Would it be possible to extend the deadline to [date]? I'm aiming to confirm by then.' Recruiters extend deadlines all the time.",
      },
      {
        question: "Is a 24-hour deadline a red flag?",
        answer: "Often yes, unless you're in a contract role or they've been clear about timeline from day one. Reasonable employers want you to decide with full information, not under duress.",
      },
      {
        question: "Can I accept and keep interviewing?",
        answer: "Legally you often can, but ethically it's messy and you'll burn the bridge if you're caught. Better to ask for time or decline. Accepting as a backup poisons your reputation in small industries.",
      },
      {
        question: "What if the deadline expires while I'm waiting on another offer?",
        answer: "Tell the waiting offer you're close on another role and need their timeline. Tell the expiring offer you need 3–5 more days. Most recruiters coordinate rather than lose a candidate they spent months recruiting.",
      },
      {
        question: "Should I sign to hit the deadline and renegotiate later?",
        answer: "Bad idea. Post-signature negotiation has almost no leverage. Get terms right before you sign — even if it means letting a deadline pass and asking them to reissue.",
      },
    ],
  },
  {
    slug: "how-to-read-a-job-offer-letter",
    title: "How to Read a Job Offer Letter (Line by Line)",
    metaTitle: "How to Read a Job Offer Letter | What's My Offer",
    metaDescription:
      "Walk through every section of a typical US job offer letter — base, bonus, equity, benefits, at-will language, and what to verify before signing.",
    keywords: ["how to read job offer letter", "offer letter breakdown", "what to look for job offer", "offer letter red flags"],
    lastUpdated: "2026-05-28",
    tldr: "Offer letters are contracts-lite. Every section — from 'at-will employment' to 'contingent on background check' — tells you something about what you're actually agreeing to.",
    relatedSlugs: ["sign-on-bonus-vs-base-salary", "evaluating-startup-equity-offers", "evaluating-your-first-job-offer"],
    sections: [
      {
        heading: "Lines 1–5: Title, Level, and Reporting",
        id: "title-level",
        content: `<p>Verify the job title matches what you interviewed for. Check level (L4 vs L5, Senior vs Staff) — this affects comp bands, equity grants, and your next job search. Reporting structure matters if you met the manager during interviews but the letter names someone else.</p>`,
      },
      {
        heading: "Compensation Block: Base, Bonus, Equity, Sign-On",
        id: "comp-block",
        content: `<p><strong>Base salary:</strong> Annual or hourly? Paid biweekly (26) or semi-monthly (24)?<br/>
        <strong>Target bonus:</strong> Is it guaranteed, discretionary, or 'up to'? What's the payout history?<br/>
        <strong>Equity:</strong> Number of shares/options, grant date value, vesting schedule, cliff.<br/>
        <strong>Sign-on:</strong> Payout timing and clawback period in writing.</p>`,
      },
      {
        heading: "Benefits and Start Date",
        id: "benefits-start",
        content: `<p>Benefits are usually referenced, not detailed — ask for the benefits guide PDF. Note start date, whether it's flexible, and when insurance eligibility begins. A 60-day benefits wait with a mid-year start can mean months without employer coverage.</p>`,
      },
      {
        heading: "Legal Boilerplate Worth Noticing",
        id: "legal",
        content: `<p><strong>At-will employment:</strong> Standard in most US states — either party can end the relationship.<br/>
        <strong>Contingencies:</strong> Background check, reference check, I-9 verification — offer can be rescinded if these fail.<br/>
        <strong>Non-compete / IP assignment:</strong> May be in the letter or a separate agreement. Read both before signing.<br/>
        <strong>Entire agreement clause:</strong> Verbal promises not in the letter may be unenforceable. Get important commitments in writing.</p>`,
      },
    ],
    faqs: [
      {
        question: "Is an offer letter legally binding?",
        answer: "It binds the employer to the stated terms once signed, but 'at-will' means employment can end anytime. Specific compensation promises in the letter are generally enforceable; vague verbal promises are not.",
      },
      {
        question: "What if the offer letter differs from what the recruiter said?",
        answer: "Ask for a corrected letter before signing. 'The recruiter mentioned X but the letter says Y — can we align?' Document everything in email.",
      },
      {
        question: "Should I negotiate after receiving the letter?",
        answer: "Yes — the letter is the starting point, not the final word. Negotiate before you sign; leverage drops to near zero after.",
      },
    ],
  },
  {
    slug: "hidden-benefits-job-offer-comparison",
    title: "7 Benefits People Forget to Compare",
    metaTitle: "Hidden Benefits Job Offer Comparison | What's My Offer",
    metaDescription:
      "Beyond salary and health insurance: commuter benefits, tuition reimbursement, parental leave, wellness stipends, and other benefits that shift Adjusted Value.",
    keywords: ["hidden job benefits", "benefits comparison job offers", "employer perks value", "total rewards comparison"],
    lastUpdated: "2026-06-02",
    tldr: "Salary gets all the attention. These seven benefits quietly swing Adjusted Value by thousands — and most candidates never ask about them until month three.",
    relatedSlugs: ["401k-match-job-offer-value", "health-insurance-offer-comparison", "calculating-pto-value-in-offers"],
    sections: [
      {
        heading: "The List",
        id: "benefits-list",
        content: `
          <ol class="list-decimal pl-6 space-y-4">
            <li><strong>Commuter / transit benefits:</strong> Pre-tax transit passes or parking subsidies — $200–$300/month in cities with real transit.</li>
            <li><strong>Tuition reimbursement:</strong> $5,250/year tax-free is common at large employers; some go higher for job-relevant degrees.</li>
            <li><strong>Parental leave:</strong> Paid leave beyond FMLA varies wildly — 12 weeks fully paid vs unpaid is a $10k+ swing on moderate salaries.</li>
            <li><strong>Wellness stipends:</strong> Gym, mental health app subscriptions, or generic 'wellness' cash — $500–$1,500/year adds up.</li>
            <li><strong>Professional development budget:</strong> Conferences, certifications, books — especially valuable in tech and finance.</li>
            <li><strong>Employee stock purchase plan (ESPP):</strong> Discounted company stock purchases with lookback — can be 15% instant return if the company is public.</li>
            <li><strong>Life and disability insurance:</strong> Employer-paid basic coverage saves $500–$2,000/year vs buying individual policies.</li>
          </ol>
        `,
      },
      {
        heading: "Pro vs. Con: Chasing Perks",
        id: "pro-con",
        content: `
          <p><strong>Pros of weighing perks:</strong> They stack. A $150/month commuter benefit plus $1,000 wellness plus 6% 401(k) match can exceed a $5k base gap.<br/>
          <strong>Cons:</strong> Perks change. Base salary is in the contract; 'free lunch' can disappear in a cost-cutting quarter. Prioritize recurring cash and contractual benefits over nice-to-haves.</p>
        `,
      },
    ],
    faqs: [
      {
        question: "Which benefit should I prioritize if I can only negotiate one?",
        answer: "401(k) match or base salary — they're recurring and compound. Sign-on bonus is second if base is locked. Perks are third.",
      },
      {
        question: "Do startups offer the same benefits as big companies?",
        answer: "Usually not. Startups compensate with equity and flexibility; benefits packages are often thinner. Discount equity for illiquidity and add the cost of buying your own short-term disability or better health coverage.",
      },
      {
        question: "How does WMO handle benefits in Adjusted Value?",
        answer: "We model 401(k) match, employer-paid health premium share, HSA contributions, PTO value, and commute/flexibility adjustments. Optional stipends you enter manually add to the benefits column.",
      },
    ],
  },
];
