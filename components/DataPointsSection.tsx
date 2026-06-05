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

const inputLayers = [
  {
    icon: Coins,
    color: "gold",
    label: "Compensation",
    title: "Everything on the letter — and behind it",
    fields: ["Base & target bonus", "Signing & commission", "RSU vesting schedules", "Equity stage & liquidity"],
    insight: "A $20% target bonus is $26k/year — invisible unless you model it.",
  },
  {
    icon: Heart,
    color: "teal",
    label: "Benefits economics",
    title: "The line items recruiters never total up",
    fields: ["Health premium & deductible", "401k match schedules", "HSA / FSA contributions", "Commuter & childcare stipends"],
    insight: "A strong benefits package can add $15k–$22k in annual value that never appears in base.",
  },
  {
    icon: Sparkles,
    color: "gold",
    label: "Work structure",
    title: "How the role actually runs",
    fields: ["Remote / hybrid / in-office", "PTO & parental leave", "Weekly hours & on-call load", "Schedule flexibility"],
    insight: "Flexibility and time-off economics shift real purchasing power more than most raises.",
  },
  {
    icon: MapPin,
    color: "rose",
    label: "Location & tax",
    title: "Where you earn it changes what you keep",
    fields: ["Federal + state + local tax", "Housing & rent indices", "Food & transport COL", "Commute time & annual cost"],
    insight: "The same headline salary can swing $30k+ in real value across two US metros.",
  },
  {
    icon: TrendingUp,
    color: "teal",
    label: "Role & growth",
    title: "Trajectory signals beyond the paycheck",
    fields: ["Company stage & runway", "Career growth path", "Brand & prestige value", "Industry stability"],
    insight: "Fast-track growth at a stable company compounds — we weight it against pure cash.",
  },
  {
    icon: Users,
    color: "gold",
    label: "Intangibles",
    title: "What you feel — quantified for comparison",
    fields: ["Work-life balance", "Job security", "Mission alignment", "Culture fit"],
    insight: "Your priority sliders decide how much these signals move the final ranking.",
  },
];

const enrichmentSources = [
  { icon: Landmark, label: "Tax intelligence", detail: "Progressive federal, state, and local effective rates" },
  { icon: Building2, label: "COL indices", detail: "Housing, rent, food, and transport benchmarks by metro" },
  { icon: Shield, label: "Benefits benchmarking", detail: "Above/below market for role level and industry" },
  { icon: Brain, label: "Company signals", detail: "Funding stage, sentiment, and macro hiring context" },
];

const colorMap: Record<string, { badge: string; icon: string; border: string; glow: string }> = {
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
            Six input layers. One enrichment engine.
            <span className="mt-2 block text-brand-gold">One honest number.</span>
          </h2>
          <p className="mt-5 text-base leading-7 text-white/60 sm:text-lg">
            Offer letters show you a headline. Our model ingests 40+ variables across compensation,
            benefits, work structure, location, growth signals, and intangibles — then normalizes
            everything into a single adjusted value you can actually compare.
          </p>
        </div>

        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {inputLayers.map((layer) => {
            const { badge, icon: iconColor, border, glow } = colorMap[layer.color];
            const Icon = layer.icon;
            return (
              <div
                key={layer.label}
                className={`surface-soft group relative overflow-hidden rounded-[28px] border p-6 transition-all duration-300 hover:bg-white/[0.05] ${border}`}
              >
                <div className={`pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-100 ${glow}`} />
                <div className="relative">
                  <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.2em] ${badge}`}>
                    <Icon className={`size-3 ${iconColor}`} />
                    {layer.label}
                  </span>
                  <h3 className="mt-4 font-display text-xl leading-snug tracking-tight text-brand-text">{layer.title}</h3>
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

        <div className="surface relative mt-6 overflow-hidden rounded-[32px] p-6 sm:p-8">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_30%_0%,rgba(84,231,216,0.06),transparent_50%)]" />
          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl">
              <p className="text-[10px] uppercase tracking-[0.3em] text-brand-teal">Enrichment engine</p>
              <h3 className="mt-2 font-display text-2xl tracking-tight text-brand-text">
                External intelligence woven in — not shown raw.
              </h3>
              <p className="mt-3 text-sm leading-6 text-white/55">
                Tax schedules, cost-of-living indices, salary benchmarks, and company health signals
                feed the model continuously. You see the insight surfaced as callouts and risk flags —
                not a spreadsheet of sources.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:max-w-lg">
              {enrichmentSources.map((source) => {
                const Icon = source.icon;
                return (
                  <div key={source.label} className="rounded-2xl border border-white/8 bg-white/[0.03] px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Icon className="size-3.5 text-brand-teal" />
                      <span className="text-[11px] font-semibold text-brand-text">{source.label}</span>
                    </div>
                    <p className="mt-1 text-[10px] leading-4 text-white/42">{source.detail}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3 text-center">
          {[
            "40+ variables per offer",
            "7 priority dimensions",
            "6 offers compared at once",
            "Live ranking as you weight",
          ].map((stat) => (
            <span
              key={stat}
              className="rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-[10px] uppercase tracking-[0.16em] text-white/50"
            >
              {stat}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
