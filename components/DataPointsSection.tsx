import {
  Brain,
  Building2,
  Coins,
  Heart,
  Landmark,
  MapPin,
  Shield,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";

type LayerColor = "gold" | "teal" | "rose";

interface FormulaLayer {
  icon: typeof Coins;
  color: LayerColor;
  group: "input" | "enrichment";
  label: string;
  title: string;
  fields: string[];
  insight: string;
}

const formulaLayers: FormulaLayer[] = [
  {
    icon: Coins,
    color: "gold",
    group: "input",
    label: "Compensation",
    title: "Everything on the letter — and behind it",
    fields: ["Base & target bonus", "Signing & commission", "RSU vesting schedules", "Equity stage & liquidity"],
    insight: "A 20% target bonus is $26k/year — invisible unless you model it.",
  },
  {
    icon: Heart,
    color: "teal",
    group: "input",
    label: "Benefits economics",
    title: "The line items recruiters never total up",
    fields: ["Health premium & deductible", "401k match schedules", "HSA / FSA contributions", "Commuter & childcare stipends"],
    insight: "A strong benefits package can add $15k–$22k in annual value that never appears in base.",
  },
  {
    icon: Sparkles,
    color: "gold",
    group: "input",
    label: "Work structure",
    title: "How the role actually runs",
    fields: ["Remote / hybrid / in-office", "PTO & parental leave", "Weekly hours & on-call load", "Schedule flexibility"],
    insight: "Flexibility and time-off economics shift real purchasing power more than most raises.",
  },
  {
    icon: MapPin,
    color: "rose",
    group: "input",
    label: "Location & tax",
    title: "Where you earn it changes what you keep",
    fields: ["Federal + state + local tax", "Housing & rent indices", "Food & transport COL", "Commute time & annual cost"],
    insight: "The same headline salary can swing $30k+ in real value across two US metros.",
  },
  {
    icon: TrendingUp,
    color: "teal",
    group: "input",
    label: "Role & growth",
    title: "Trajectory signals beyond the paycheck",
    fields: ["Company stage & runway", "Career growth path", "Brand & prestige value", "Industry stability"],
    insight: "Fast-track growth at a stable company compounds — we weight it against pure cash.",
  },
  {
    icon: Users,
    color: "gold",
    group: "input",
    label: "Intangibles",
    title: "What you feel — quantified for comparison",
    fields: ["Work-life balance", "Job security", "Mission alignment", "Culture fit"],
    insight: "Your priority sliders decide how much these signals move the final ranking.",
  },
  {
    icon: Landmark,
    color: "teal",
    group: "enrichment",
    label: "Tax intelligence",
    title: "Progressive rates, not back-of-napkin math",
    fields: ["Federal brackets", "State effective rates", "Local tax overlays", "Take-home modeling"],
    insight: "Pulled from current tax tables — surfaced as impact, not a spreadsheet.",
  },
  {
    icon: Building2,
    color: "teal",
    group: "enrichment",
    label: "COL indices",
    title: "Metro-level purchasing power",
    fields: ["Housing & rent benchmarks", "Food & transport indices", "Healthcare access", "Quality-of-life composites"],
    insight: "Same salary, different city — the index gap shows up in your adjusted value.",
  },
  {
    icon: Shield,
    color: "gold",
    group: "enrichment",
    label: "Benefits benchmarking",
    title: "Above or below market for your level",
    fields: ["401k match norms", "Premium vs. deductible trade-offs", "PTO & leave benchmarks", "Stipend comparisons"],
    insight: "We monetize the gap between your package and role-level norms.",
  },
  {
    icon: Brain,
    color: "rose",
    group: "enrichment",
    label: "Company signals",
    title: "Context behind the offer letter",
    fields: ["Funding stage & runway", "Hiring sentiment", "Layoff & macro signals", "Industry headwinds"],
    insight: "Feeds risk flags and narrative callouts — never shown as raw data dumps.",
  },
];

const colorMap: Record<LayerColor, { badge: string; icon: string; border: string; glow: string }> = {
  gold: {
    badge: "border-brand-gold/20 bg-brand-gold/10 text-brand-gold",
    icon: "text-brand-gold",
    border: "border-brand-gold/15",
    glow: "bg-brand-gold/8",
  },
  teal: {
    badge: "border-brand-teal/20 bg-brand-teal/10 text-brand-teal",
    icon: "text-brand-teal",
    border: "border-brand-teal/15",
    glow: "bg-brand-teal/8",
  },
  rose: {
    badge: "border-brand-rose/20 bg-brand-rose/10 text-brand-rose",
    icon: "text-brand-rose",
    border: "border-brand-rose/15",
    glow: "bg-brand-rose/8",
  },
};

export function DataPointsSection() {
  return (
    <section id="data" className="relative overflow-hidden border-t border-white/8 py-20 lg:py-28">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-0 h-px w-2/3 -translate-x-1/2 bg-gradient-to-r from-transparent via-brand-gold/20 to-transparent" />
        <div className="absolute -left-32 top-1/4 h-96 w-96 rounded-full bg-brand-gold/6 blur-3xl" />
        <div className="absolute -right-32 bottom-1/4 h-96 w-96 rounded-full bg-brand-teal/6 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-7xl px-6 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-xs uppercase tracking-[0.34em] text-brand-gold/70">The formula</p>
          <h2 className="mt-4 font-display text-4xl tracking-tight text-brand-text sm:text-5xl">
            What you enter. What we enrich.
            <span className="mt-2 block text-brand-gold">One honest number.</span>
          </h2>
          <p className="mt-5 text-base leading-7 text-white/60 sm:text-lg">
            Offer letters show a headline. We model compensation, benefits, work structure, location,
            growth signals, and intangibles — then layer in tax, cost-of-living, and market benchmarks
            so everything normalizes into a single adjusted value.
          </p>
        </div>

        <div className="mt-14 -mx-6 grid grid-rows-2 grid-flow-col gap-4 overflow-x-auto px-6 pb-6 snap-x snap-mandatory scrollbar-none sm:mx-0 sm:px-0 sm:grid-rows-none sm:grid-flow-row sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {formulaLayers.map((layer) => {
            const { badge, icon: iconColor, border, glow } = colorMap[layer.color];
            const Icon = layer.icon;
            return (
              <div
                key={layer.label}
                className={`surface-soft group relative w-[280px] shrink-0 snap-start sm:w-auto overflow-hidden rounded-[28px] border p-6 transition-all duration-300 hover:bg-white/[0.05] ${border}`}
              >
                <div className={`pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-100 ${glow}`} />
                <div className="relative">
                  <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.2em] ${badge}`}>
                    <Icon className={`size-3 ${iconColor}`} />
                    {layer.label}
                  </span>
                  <h3 className="mt-4 font-display text-lg leading-snug tracking-tight text-brand-text">{layer.title}</h3>
                  <ul className="mt-3 space-y-1.5">
                    {layer.fields.map((field) => (
                      <li key={field} className="flex items-center gap-2 text-[11px] text-white/50">
                        <span className="h-1 w-1 shrink-0 rounded-full bg-brand-gold/60" />
                        {field}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-4 border-t border-white/6 pt-3 text-[11px] italic leading-5 text-white/40">
                    {layer.insight}
                  </p>
                </div>
              </div>
            );
          })}
        </div>


      </div>
    </section>
  );
}
