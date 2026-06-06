import { ClipboardList, Calculator, MessageSquare } from "lucide-react";

const steps = [
  {
    step: "01",
    icon: ClipboardList,
    color: "gold",
    title: "Enter your offers",
    body: "Enter your current total comp and every package you're comparing. Base, equity, bonus, benefits — we guide you through each field.",
  },
  {
    step: "02",
    icon: Calculator,
    color: "teal",
    title: "We run the math",
    body: "Every offer is adjusted for federal and state taxes, your city's cost of living, benefits value, and commute friction — in seconds.",
  },
  {
    step: "03",
    icon: MessageSquare,
    color: "gold",
    title: "Get your negotiation brief",
    body: "See the ranked comparison, export a prompt for any AI model, and generate a negotiation email rooted in your specific numbers.",
  },
];

const colorMap: Record<string, { badge: string; icon: string; step: string; connector: string }> = {
  gold: { badge: "bg-brand-gold/10 border-brand-gold/20 text-brand-gold", icon: "text-brand-gold", step: "text-brand-gold/40", connector: "from-brand-gold/20" },
  teal: { badge: "bg-brand-teal/10 border-brand-teal/20 text-brand-teal", icon: "text-brand-teal", step: "text-brand-teal/40", connector: "from-brand-teal/20" },
};

export function HowItWorksSection() {
  return (
    <section id="how" className="border-t border-white/8 py-16 lg:py-20">
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs uppercase tracking-[0.34em] text-white/42">How it works</p>
          <h2 className="mt-3 font-display text-3xl tracking-tight text-brand-text sm:text-4xl">
            From offer letter to honest number in three steps.
          </h2>
        </div>

        <div className="mt-12 -mx-6 flex overflow-x-auto gap-6 px-6 pb-6 snap-x snap-mandatory scrollbar-none sm:mx-0 sm:px-0 sm:grid sm:grid-cols-3">
          {steps.map((step, i) => {
            const { badge, icon: iconColor, step: stepColor } = colorMap[step.color];
            const Icon = step.icon;
            return (
              <div key={step.step} className="surface-soft group relative w-[280px] shrink-0 snap-start sm:w-auto rounded-[24px] p-7 transition-all duration-300 hover:bg-white/[0.06]">
                {i < steps.length - 1 && (
                  <div className={`absolute right-0 top-1/2 hidden h-px w-8 -translate-y-1/2 translate-x-full bg-gradient-to-r ${colorMap[step.color].connector} to-transparent sm:block`} />
                )}
                <p className={`font-display text-5xl font-light tracking-tight ${stepColor}`}>{step.step}</p>
                <div className={`mt-5 inline-flex rounded-full border p-2.5 ${badge}`}>
                  <Icon className={`size-5 ${iconColor}`} />
                </div>
                <h3 className="mt-4 font-display text-xl tracking-tight text-brand-text">{step.title}</h3>
                <p className="mt-2 text-sm leading-6 text-white/60">{step.body}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
