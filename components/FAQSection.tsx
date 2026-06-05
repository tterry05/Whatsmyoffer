const faqs = [
  {
    q: "How is adjusted value different from salary?",
    a: "Adjusted value applies federal and state income tax, your city's cost-of-living index, the dollar value of employer benefits (401k match, health premium, paid leave), and commute or remote flexibility. The result is a single number that lets you compare any offer to any other offer on equal terms.",
  },
  {
    q: "Is this a financial advisor or tax tool?",
    a: "No. WhatsMyOffer is a decision-clarity tool. The numbers we produce are modeled estimates based on publicly available data (Tax Foundation, C2ER, BLS). We are not a licensed financial advisor. For binding tax guidance, consult a CPA.",
  },
  {
    q: "Where does the tax and cost-of-living data come from?",
    a: "Tax schedules are sourced from the Tax Foundation's 2026 progressive rate tables. Cost-of-living figures come from C2ER COLI quarterly benchmarks. Benefits benchmarks are derived from BLS employer survey data.",
  },
  {
    q: "What counts as an 'offer'?",
    a: "Any compensation package you're considering — your current role, an accepted offer, a competing offer, or a hypothetical scenario. You can enter up to five offers plus your current job in version 1.",
  },
  {
    q: "Is my data stored or shared?",
    a: "No compensation data is stored server-side beyond the duration of your session. We don't sell or share your offer information. Full privacy policy will be available at launch.",
  },
  {
    q: "When does the product launch?",
    a: "We're in private beta. Join the waitlist for early access — we're onboarding a limited group before general availability.",
  },
];

export function FAQSection() {
  return (
    <section id="faq" className="border-t border-white/8 py-16 lg:py-20">
      <div className="mx-auto max-w-4xl px-6 lg:px-8">
        <div className="text-center">
          <p className="text-xs uppercase tracking-[0.34em] text-white/42">FAQ</p>
          <h2 className="mt-3 font-display text-3xl tracking-tight text-brand-text sm:text-4xl">
            Questions we know you have.
          </h2>
        </div>

        <div className="mt-12 divide-y divide-white/8">
          {faqs.map((faq) => (
            <details key={faq.q} className="group py-5">
              <summary className="flex cursor-pointer list-none items-start justify-between gap-4">
                <span className="text-[15px] font-medium text-brand-text">{faq.q}</span>
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-white/12 bg-white/5 text-white/60 transition-all duration-200 group-open:rotate-45">
                  <svg viewBox="0 0 12 12" fill="none" className="h-3 w-3" aria-hidden>
                    <path d="M6 1v10M1 6h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                </span>
              </summary>
              <p className="mt-3 text-sm leading-7 text-white/55">{faq.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
