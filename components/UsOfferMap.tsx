"use client";

import { Briefcase, MapPin, Sparkles } from "lucide-react";
import { ComposableMap, Geographies, Geography, Marker } from "react-simple-maps";
import statesTopo from "us-atlas/states-10m.json";

import type { PersonaPin } from "@/lib/data";
import { getPinCoordinates } from "@/lib/city-coordinates";
import { cn } from "@/lib/utils";

const MAP_BG = "#071017";
const STATE_FILL = "#1a2a35";
const STATE_STROKE = "#2d4454";

interface PinEntry {
  pin: PersonaPin;
  coordinates: [number, number];
  adjustedValue: string;
  theme: {
    badge: string;
    glow: string;
    icon: string;
  };
}

interface UsOfferMapProps {
  pinEntries: PinEntry[];
  selectedPinLabel: string | null;
  onSelectPin: (label: string) => void;
  formatCurrency: (value: number) => string;
  parseCurrencyValue: (value: string) => number;
}

export function UsOfferMap({
  pinEntries,
  selectedPinLabel,
  onSelectPin,
  formatCurrency,
  parseCurrencyValue,
}: UsOfferMapProps) {
  const legendItems = [
    { color: "bg-brand-teal", label: "Top value" },
    { color: "bg-brand-gold", label: "Contender" },
    { color: "bg-white/60", label: "Baseline" },
    { color: "bg-brand-rose", label: "Trailing" },
  ];

  return (
    <div className="relative h-full min-h-[inherit] w-full flex-1 overflow-hidden rounded-[20px] border border-white/10 bg-[#071017]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,rgba(84,231,216,0.06),transparent_45%)]" />

      <div className="pointer-events-none absolute bottom-3 left-3 z-10 flex flex-col gap-1 rounded-xl border border-white/10 bg-[#0a1219]/90 px-2.5 py-2 backdrop-blur-sm">
        {legendItems.map((item) => (
          <span key={item.label} className="flex items-center gap-1.5 text-[8px] uppercase tracking-[0.12em] text-white/45">
            <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${item.color}`} />
            {item.label}
          </span>
        ))}
      </div>

      <ComposableMap
        projection="geoAlbersUsa"
        width={1000}
        height={620}
        style={{ width: "100%", height: "100%", backgroundColor: MAP_BG }}
      >
        <defs>
          <filter id="pinGlow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <Geographies geography={statesTopo}>
          {({ geographies }) =>
            geographies.map((geo) => (
              <Geography
                key={geo.rsmKey}
                geography={geo}
                fill={STATE_FILL}
                stroke={STATE_STROKE}
                strokeWidth={0.6}
                style={{
                  default: { outline: "none" },
                  hover: { fill: "#223544", outline: "none" },
                  pressed: { outline: "none" },
                }}
              />
            ))
          }
        </Geographies>

        {pinEntries.map(({ pin, coordinates, adjustedValue, theme }) => {
          const isSelected = selectedPinLabel === pin.label;
          const totalValue = parseCurrencyValue(adjustedValue);
          const Icon =
            pin.kind === "current" ? Briefcase : pin.location === "Remote" ? Sparkles : MapPin;

          return (
            <Marker key={`${pin.label}-${pin.location}`} coordinates={coordinates}>
              <g
                className="cursor-pointer"
                onClick={() => onSelectPin(pin.label)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onSelectPin(pin.label);
                  }
                }}
                role="button"
                tabIndex={0}
                aria-pressed={isSelected}
                aria-label={`${pin.label} in ${pin.location}, ${formatCurrency(totalValue)} adjusted value`}
              >
                <circle
                  r={isSelected ? 14 : 10}
                  className={cn("transition-all duration-300", theme.glow)}
                  fill="currentColor"
                  opacity={isSelected ? 0.35 : 0.2}
                  filter="url(#pinGlow)"
                />
                <circle
                  r={isSelected ? 6 : 4.5}
                  className={cn("transition-all duration-300", theme.icon)}
                  fill="currentColor"
                  stroke="rgba(255,255,255,0.35)"
                  strokeWidth={1}
                />
                <foreignObject
                  x={isSelected ? -52 : -46}
                  y={-48}
                  width={isSelected ? 104 : 92}
                  height={28}
                  className="overflow-visible"
                >
                  <div
                    className={cn(
                      "flex items-center justify-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] backdrop-blur transition-all duration-300",
                      theme.badge,
                      isSelected && "scale-105 shadow-[0_0_16px_rgba(84,231,216,0.15)]",
                    )}
                  >
                    <Icon className="size-2.5 shrink-0" />
                    <span className="truncate">{pin.label}</span>
                  </div>
                </foreignObject>
                <foreignObject
                  x={-40}
                  y={-22}
                  width={80}
                  height={20}
                  className="overflow-visible"
                >
                  <div className="text-center font-mono text-[11px] font-medium text-brand-gold">
                    {adjustedValue}
                  </div>
                </foreignObject>
              </g>
            </Marker>
          );
        })}
      </ComposableMap>
    </div>
  );
}

export function buildPinEntries(
  pins: PersonaPin[],
  sortedPins: PersonaPin[],
  getRankTheme: (rankIndex: number) => PinEntry["theme"],
  stackValues: Record<string, string>,
): PinEntry[] {
  let remoteIndex = 0;

  return pins.map((pin) => {
    const remoteOffset = pin.location === "Remote" ? remoteIndex++ : 0;
    const rankIndex = sortedPins.findIndex(
      (candidate) => candidate.label === pin.label && candidate.location === pin.location,
    );

    return {
      pin,
      coordinates: getPinCoordinates(pin.location, remoteOffset),
      adjustedValue: stackValues[pin.label] ?? pin.value,
      theme: getRankTheme(rankIndex >= 0 ? rankIndex : 3),
    };
  });
}
