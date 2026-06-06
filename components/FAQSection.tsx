import { faqItems } from "@/lib/data";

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
          {faqItems.map((faq) => (
            <details key={faq.question} className="group py-5">
              <summary className="flex cursor-pointer list-none items-start justify-between gap-4">
                <span className="text-[15px] font-medium text-brand-text">{faq.question}</span>
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-white/12 bg-white/5 text-white/60 transition-all duration-200 group-open:rotate-45">
                  <svg viewBox="0 0 12 12" fill="none" className="h-3 w-3" aria-hidden>
                    <path d="M6 1v10M1 6h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                </span>
              </summary>
              <p className="mt-3 text-sm leading-7 text-white/55">{faq.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
