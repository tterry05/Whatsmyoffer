"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  Briefcase,
  Landmark,
  MapPin,
  MapPinned,
  Sparkles,
} from "lucide-react";

import { personas, type PersonaPin } from "@/lib/data";
import { cn } from "@/lib/utils";
import { mapPinProfiles, type MetricTone } from "@/lib/map-data";
import { getPinCoordinates } from "@/lib/city-coordinates";

interface PinEntry {
  pin: PersonaPin;
  coordinates: [number, number];
  adjustedValue: string;
  theme: {
    badge: string;
    glow: string;
    icon: string;
  };
  occurrenceIndex: number;
}

function buildPinEntries(
  pins: PersonaPin[],
  sortedPins: PersonaPin[],
  getRankTheme: (rankIndex: number) => PinEntry["theme"],
  stackValues: Record<string, string>,
): PinEntry[] {
  const locationCounts: Record<string, number> = {};

  return pins.map((pin) => {
    const loc = pin.location;
    const count = locationCounts[loc] ?? 0;
    locationCounts[loc] = count + 1;

    const rankIndex = sortedPins.findIndex(
      (candidate) => candidate.label === pin.label && candidate.location === pin.location,
    );

    return {
      pin,
      coordinates: getPinCoordinates(pin.location, count),
      adjustedValue: stackValues[pin.label] ?? pin.value,
      theme: getRankTheme(rankIndex >= 0 ? rankIndex : 3),
      occurrenceIndex: count,
    };
  });
}

const UsOfferMap = dynamic(
  () => import("@/components/UsOfferMap").then((mod) => mod.UsOfferMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full min-h-[420px] items-center justify-center rounded-[20px] border border-white/10 bg-[#071017] text-sm text-white/40">
        Loading map…
      </div>
    ),
  },
);

const toneClasses: Record<MetricTone, string> = {
  gold: "border-brand-gold/20 bg-brand-gold/8 text-brand-gold",
  teal: "border-brand-teal/20 bg-brand-teal/8 text-brand-teal",
  rose: "border-brand-rose/20 bg-brand-rose/8 text-brand-rose",
  slate: "border-white/10 bg-white/[0.04] text-white/65",
};

function parseCurrencyValue(value: string) {
  const normalized = value.trim().toLowerCase();
  const multiplier = normalized.includes("k") ? 1000 : 1;
  const numeric = Number(normalized.replace(/[^0-9.-]/g, ""));
  return Number.isFinite(numeric) ? numeric * multiplier : 0;
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value);
}

function formatSignedCurrency(value: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0, signDisplay: "exceptZero" }).format(value);
}

function sortPinsByValue(pins: PersonaPin[], stackValues: Record<string, string>) {
  return [...pins].sort(
    (a, b) =>
      parseCurrencyValue(stackValues[b.label] ?? b.value) -
      parseCurrencyValue(stackValues[a.label] ?? a.value),
  );
}

function getRankTheme(rankIndex: number) {
  if (rankIndex === 0) return { badge: "border-brand-teal/25 bg-brand-teal/10 text-brand-teal", glow: "text-brand-teal", rankText: "#1 best adjusted value", icon: "text-brand-teal" };
  if (rankIndex === 1) return { badge: "border-brand-gold/25 bg-brand-gold/10 text-brand-gold", glow: "text-brand-gold", rankText: "#2 strong contender", icon: "text-brand-gold" };
  if (rankIndex === 2) return { badge: "border-white/12 bg-white/6 text-white/72", glow: "text-white/70", rankText: "#3 competitive option", icon: "text-brand-text" };
  return { badge: "border-brand-rose/25 bg-brand-rose/10 text-brand-rose", glow: "text-brand-rose", rankText: `#${rankIndex + 1} trailing option`, icon: "text-brand-rose" };
}

function getSignalTone(signal: string): MetricTone {
  const n = signal.toLowerCase();
  if (/(pressure|drag|tax|trap|illusion|crush|floor|loss|heavy|tight|weak|lag)/.test(n)) return "rose";
  if (/(best|premium|upside|growth|strong|lower|good|avoided|flex|win|wins|spread|remote|boost|cleaner)/.test(n)) return n.includes("best") || n.includes("upside") || n.includes("spread") ? "gold" : "teal";
  return "slate";
}

function getValueColor(value: number) {
  if (value > 0) return "text-brand-teal";
  if (value < 0) return "text-brand-rose";
  return "text-white/65";
}

function getPinProfile(personaId: string, pinLabel: string) {
  return (
    mapPinProfiles[personaId]?.[pinLabel] ?? {
      grossPackage: 0,
      summary: "",
      signals: [],
      sourceNotes: [],
      adjustments: [],
    }
  );
}


function SignalBadge({ label, tone }: { label: string; tone?: MetricTone }) {
  return (
    <span className={cn("inline-flex min-h-[26px] items-center rounded-full border px-2.5 py-0.5 text-[9px] font-medium uppercase tracking-[0.14em]", toneClasses[tone ?? getSignalTone(label)])}>
      {label}
    </span>
  );
}

interface InteractivePersonaMapProps {
  activePersonaId: string;
  setActivePersonaId: (id: string) => void;
}

export function InteractivePersonaMap({ activePersonaId, setActivePersonaId }: InteractivePersonaMapProps) {
  const active = personas.find((p) => p.id === activePersonaId) ?? personas[0];
  const stackValues = useMemo(
    () => Object.fromEntries(active.stack.map((entry) => [entry.label, entry.value])),
    [active.stack],
  );
  const sortedPins = useMemo(() => sortPinsByValue(active.pins, stackValues), [active.pins, stackValues]);
  const [selectedPinLabel, setSelectedPinLabel] = useState<string | null>(null);
  const effectiveSelectedLabel =
    selectedPinLabel && active.pins.some((pin) => pin.label === selectedPinLabel)
      ? selectedPinLabel
      : (active.pins.find((p) => p.kind === "best")?.label ?? sortedPins[0]?.label ?? null);

  const pinEntries = useMemo(
    () => buildPinEntries(active.pins, sortedPins, getRankTheme, stackValues),
    [active.pins, sortedPins, stackValues],
  );

  const selectedPin = effectiveSelectedLabel
    ? (active.pins.find((p) => p.label === effectiveSelectedLabel) ?? null)
    : null;
  const selectedRankIndex = selectedPin ? sortedPins.findIndex((p) => p.label === selectedPin.label && p.location === selectedPin.location) : -1;
  const selectedTheme = selectedRankIndex >= 0 ? getRankTheme(selectedRankIndex) : null;
  const selectedProfile = selectedPin ? getPinProfile(active.id, selectedPin.label) : null;
  const selectedTotal = selectedPin ? parseCurrencyValue(stackValues[selectedPin.label] ?? selectedPin.value) : 0;
  const selectedAdjustments = selectedProfile?.adjustments ?? [];
  const grossPackage = selectedProfile?.grossPackage ?? selectedTotal;
  const spread =
    sortedPins.length >= 2
      ? parseCurrencyValue(stackValues[sortedPins[0].label] ?? sortedPins[0].value) -
        parseCurrencyValue(stackValues[sortedPins[sortedPins.length - 1].label] ?? sortedPins[sortedPins.length - 1].value)
      : 0;

  return (
    <section id="personamap" className="border-t border-white/8 py-12 lg:py-16">
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <div className="surface relative overflow-hidden rounded-[36px] p-5 lg:p-6">
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/12 to-transparent" />
            <div className="absolute -right-20 -top-12 h-44 w-44 rounded-full bg-brand-gold/10 blur-3xl" />
            <div className="absolute -bottom-16 left-10 h-48 w-48 rounded-full bg-brand-teal/10 blur-3xl" />
          </div>

          {/* Header */}
          <div className="relative max-w-2xl">
            <p className="text-xs uppercase tracking-[0.34em] text-white/42">Offer map</p>
            <h3 className="mt-1.5 font-display text-2xl tracking-tight text-balance text-brand-text sm:text-3xl">
              See how far apart your offers really are.
            </h3>
            <p className="mt-2 text-sm leading-6 text-white/55">
              Pick a scenario below, click a pin.{" "}
              <span className="text-brand-gold">{formatCurrency(spread)} spread</span>{" "}
              between best and worst in this set.
            </p>
          </div>

          {/* Scenario picker */}
          <div className="relative mt-4 flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:grid md:grid-cols-6">
            {personas.map((persona) => {
              const isActive = persona.id === active.id;
              return (
                <button
                  key={persona.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => {
                    setActivePersonaId(persona.id);
                    const bestPin = persona.pins.find((p) => p.kind === "best") ?? persona.pins[0];
                    setSelectedPinLabel(bestPin.label);
                  }}
                  className={cn(
                    "group flex shrink-0 min-w-[160px] flex-col rounded-[22px] border p-3.5 text-left transition-all duration-300 md:min-w-0",
                    isActive
                      ? "border-brand-gold/40 bg-brand-gold/10 shadow-[0_20px_60px_rgba(217,175,77,0.12)]"
                      : "border-white/10 bg-white/4 hover:border-white/18 hover:bg-white/7",
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-sm text-brand-text">{persona.name}</p>
                      <p className="mt-1 text-[11px] text-white/55">{persona.title}</p>
                      <p className="mt-1.5 text-[10px] text-white/40">
                        {persona.offerCount} {persona.offerCount === 1 ? "offer" : "offers"}
                      </p>
                    </div>
                    <ArrowRight className={cn("size-3.5 mt-0.5 transition-transform", isActive ? "text-brand-gold" : "text-white/25 group-hover:translate-x-0.5")} />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Priorities / weights visualization */}
          <div className="relative mt-4 rounded-[24px] border border-white/6 bg-[#091219]/60 p-4 lg:p-5">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="max-w-md">
                <h4 className="font-display text-base font-semibold tracking-tight text-brand-text">
                  How {active.name.split(" ")[0]} evaluates offers
                </h4>
                <p className="mt-1.5 text-[11px] leading-5 text-white/50">
                  {active.focusDescription}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 flex-1 max-w-xl">
                {active.priorities.map((p) => (
                  <div key={p.label} className="flex flex-col justify-center">
                    <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.1em] text-white/45">
                      <span>{p.label}</span>
                      <span className="font-mono text-brand-gold font-semibold">{p.value}%</span>
                    </div>
                    {/* Read-only slider style */}
                    <div className="mt-1.5 relative h-2 w-full rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-brand-gold/60 to-brand-gold shadow-[0_0_8px_rgba(217,175,77,0.3)]"
                        style={{ width: `${p.value}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Map area */}
          <div className="relative mt-4 overflow-hidden rounded-[28px] border border-white/10 bg-[#071017]">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_60%_20%,rgba(84,231,216,0.05),transparent_40%)]" />

            <div className="relative z-10 grid gap-3 p-3 sm:p-4 lg:grid-cols-[minmax(256px,300px)_1fr] lg:gap-4 lg:p-4">
              {/* Breakdown panel */}
              <div className="flex min-h-[385px] flex-col rounded-[20px] border border-white/10 bg-[#0a1219]/95 p-4 backdrop-blur-sm">
                {/* Offer selector for mobile (swipes horizontally) */}
                <div className="lg:hidden mb-4 border-b border-white/8 pb-3">
                  <label className="text-[9px] font-semibold uppercase tracking-[0.25em] text-white/45 block mb-2">
                    Select Offer
                  </label>
                  <div className="-mx-4 flex overflow-x-auto gap-2 px-4 pb-1 scrollbar-none snap-x snap-mandatory">
                    {sortedPins.map((pin) => {
                      const isSelected = effectiveSelectedLabel === pin.label;
                      return (
                        <button
                          key={pin.label}
                          type="button"
                          onClick={() => setSelectedPinLabel(pin.label)}
                          className={cn(
                            "flex shrink-0 snap-start items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-medium transition-all duration-200",
                            isSelected
                              ? "border-brand-gold/40 bg-brand-gold/10 text-brand-gold"
                              : "border-white/10 bg-white/4 text-white/60 hover:bg-white/7"
                          )}
                        >
                          {pin.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {selectedPin && selectedProfile && selectedTheme ? (
                  <div key={`${active.id}-${selectedPin.label}`} className="flex h-full flex-col transition-opacity duration-300">
                    <div className="flex items-start justify-between gap-3 border-b border-white/8 pb-3">
                      <div className="min-w-0">
                        <span className={cn("inline-flex rounded-full border px-2 py-0.5 text-[8px] font-semibold uppercase tracking-[0.12em]", selectedTheme.badge)}>
                          {selectedTheme.rankText}
                        </span>
                        <h4 className="mt-1.5 flex items-center gap-1.5 text-sm font-semibold text-brand-text">
                          {selectedPin.kind === "current" ? (
                            <Briefcase className="size-3.5 shrink-0 text-brand-gold" />
                          ) : selectedPin.location === "Remote" ? (
                            <Sparkles className="size-3.5 shrink-0 text-brand-teal" />
                          ) : (
                            <MapPin className="size-3.5 shrink-0 text-brand-teal" />
                          )}
                          {selectedPin.label}
                        </h4>
                        <p className="text-[11px] text-white/45">{selectedPin.location}</p>
                      </div>
                      <div className="shrink-0 rounded-xl border border-brand-gold/25 bg-brand-gold/10 px-2.5 py-1.5 text-right">
                        <p className="text-[8px] uppercase tracking-[0.14em] text-brand-gold/75">Adjusted</p>
                        <p className="font-display text-base tracking-tight text-brand-gold">{formatCurrency(selectedTotal)}</p>
                      </div>
                    </div>

                    <p className="mt-3 text-[11px] leading-5 text-white/52">{selectedProfile.summary}</p>

                    <div className="mt-3.5 space-y-2 rounded-xl border border-white/8 bg-[#0a1219]/60 p-3">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-white/45">Gross package</span>
                        <span className="font-mono text-white/80">{formatCurrency(grossPackage)}</span>
                      </div>
                      {selectedAdjustments.map((adj) => (
                        <div key={adj.label} className="flex items-center justify-between text-[11px] border-t border-white/4 pt-1.5">
                          <span className="text-white/45">{adj.label}</span>
                          <span className={cn("font-mono font-medium", getValueColor(adj.value))}>
                            {formatSignedCurrency(adj.value)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {selectedProfile.signals.map((s) => <SignalBadge key={s} label={s} />)}
                    </div>

                    {selectedPin.nextStep && (
                      <div className="mt-3 rounded-xl border border-brand-teal/20 bg-brand-teal/5 p-3">
                        <p className="text-[8px] font-semibold uppercase tracking-[0.15em] text-brand-teal">
                          Next steps & action plan
                        </p>
                        <p className="mt-1 text-[10.5px] leading-4 text-white/80">
                          {selectedPin.nextStep}
                        </p>
                      </div>
                    )}

                    <div className="mt-auto border-t border-white/6 pt-3">
                      <p className="text-[8px] uppercase tracking-[0.18em] text-white/30">Key drivers</p>
                      <ul className="mt-1.5 space-y-1">
                        {selectedProfile.sourceNotes.map((note) => (
                          <li key={note} className="flex gap-2 text-[10px] leading-4 text-white/42">
                            <span className="mt-0.5 h-1 w-1 shrink-0 rounded-full bg-brand-gold" />
                            {note}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-1 items-center justify-center text-center">
                    <div>
                      <MapPinned className="mx-auto size-8 text-white/20" />
                      <p className="mt-3 text-sm text-white/42">Click a pin to inspect the breakdown.</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Map */}
              <div className="flex min-h-[385px] flex-col lg:min-h-0">
                <div className="flex-1">
                  <UsOfferMap
                    pinEntries={pinEntries}
                    selectedPinLabel={effectiveSelectedLabel}
                    onSelectPin={setSelectedPinLabel}
                    formatCurrency={formatCurrency}
                    parseCurrencyValue={parseCurrencyValue}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Source disclosures */}
          <div className="relative mt-4 border-t border-white/6 pt-4">
            <div className="flex items-center gap-2">
              <Landmark className="size-3.5 text-brand-gold" />
              <p className="text-[9px] uppercase tracking-[0.22em] text-white/35">Source disclosures</p>
            </div>
            <p className="mt-1.5 max-w-3xl text-[11px] leading-4 text-white/35">
              Tax Foundation 2026 progressive schedules · C2ER COLI quarterly benchmarks · BLS employer benefit surveys · Role schedule and location friction signals · Tax drag figures are modeled purchasing-power deltas, not total tax liability
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
