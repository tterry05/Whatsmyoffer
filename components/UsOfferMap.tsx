"use client";

import { useEffect, useState } from "react";
import { Briefcase, MapPin, Sparkles, Plus, Minus, RotateCcw } from "lucide-react";
import { ComposableMap, Geographies, Geography, useMapContext, ZoomableGroup } from "react-simple-maps";
import statesTopo from "us-atlas/states-10m.json";

import type { PersonaPin } from "@/lib/data";
import { CITY_COORDINATES, getPinCoordinates } from "@/lib/city-coordinates";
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
  occurrenceIndex: number;
}

interface UsOfferMapProps {
  pinEntries: PinEntry[];
  selectedPinLabel: string | null;
  onSelectPin: (label: string) => void;
  formatCurrency: (value: number) => string;
  parseCurrencyValue: (value: string) => number;
}

interface MapPinsProps extends UsOfferMapProps {
  isMobile: boolean;
}

function projectCoordinates(
  projection: ((coords: [number, number]) => [number, number] | null) | undefined,
  coordinates: [number, number],
) {
  if (!projection || !Array.isArray(coordinates) || coordinates.length !== 2) return null;

  const projected = projection(coordinates);
  if (!projected || !Number.isFinite(projected[0]) || !Number.isFinite(projected[1])) {
    return null;
  }

  return projected;
}

function resolveProjectedCoordinates(
  projection: ((coords: [number, number]) => [number, number] | null) | undefined,
  coordinates: [number, number],
  location: string,
) {
  const candidates: [number, number][] = [
    coordinates,
    CITY_COORDINATES[location],
    CITY_COORDINATES.Remote,
  ].filter((coords): coords is [number, number] => Array.isArray(coords) && coords.length === 2);

  for (const candidate of candidates) {
    const projected = projectCoordinates(projection, candidate);
    if (projected) return projected;
  }

  return null;
}

function MapPins({
  pinEntries,
  selectedPinLabel,
  onSelectPin,
  formatCurrency,
  parseCurrencyValue,
  isMobile,
}: MapPinsProps) {
  const { projection } = useMapContext();

  return (
    <>
      {pinEntries.map(({ pin, coordinates, adjustedValue, theme, occurrenceIndex }) => {
        const projected = resolveProjectedCoordinates(projection, coordinates, pin.location);
        if (!projected) return null;

        let [x, y] = projected;
        const isSelected = selectedPinLabel === pin.label;

        // Apply a visual pixel nudge for duplicate pins in the same city (non-Remote)
        // Shifting left (towards center) for Eastern cities (x > 500) to prevent ocean landing
        if (pin.location !== "Remote" && occurrenceIndex > 0) {
          const isEastCoast = x > 500;
          const horizontalOffset = isMobile ? 180 : 128;
          const verticalOffset = isMobile ? 25 : 15;
          x += occurrenceIndex * horizontalOffset * (isEastCoast ? -1 : 1);
          y += occurrenceIndex * verticalOffset;
        }
        const totalValue = parseCurrencyValue(adjustedValue);
        const Icon =
          pin.kind === "current" ? Briefcase : pin.location === "Remote" ? Sparkles : MapPin;

        // Scale sizes up on mobile coordinates to counter SVG scale-down on narrow viewports
        const outerRadius = isMobile ? (isSelected ? 26 : 18) : (isSelected ? 14 : 10);
        const innerRadius = isMobile ? (isSelected ? 11 : 8) : (isSelected ? 6 : 4.5);

        // Badge foreignObject dimensions - widened to prevent labels like "Current job" from being cut off
        const badgeW = isMobile ? (isSelected ? 200 : 170) : (isSelected ? 135 : 120);
        const badgeX = isMobile ? (isSelected ? -100 : -85) : (isSelected ? -67.5 : -60);
        const badgeY = isMobile ? -85 : -48;
        const badgeH = isMobile ? 44 : 28;

        // Value text foreignObject dimensions
        const valX = isMobile ? -75 : -40;
        const valY = isMobile ? -38 : -22;
        const valW = isMobile ? 150 : 80;
        const valH = isMobile ? 30 : 20;

        return (
          <g
            key={`${pin.label}-${pin.location}`}
            transform={`translate(${x}, ${y})`}
            className="cursor-pointer select-none"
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
              r={outerRadius}
              className={cn("transition-all duration-300", theme.glow)}
              fill="currentColor"
              opacity={isSelected ? 0.35 : 0.2}
              filter="url(#pinGlow)"
            />
            <circle
              r={innerRadius}
              className={cn("transition-all duration-300", theme.icon)}
              fill="currentColor"
              stroke="rgba(255,255,255,0.35)"
              strokeWidth={1}
            />
            <foreignObject
              x={badgeX}
              y={badgeY}
              width={badgeW}
              height={badgeH}
              className="overflow-visible"
            >
              <div
                className={cn(
                  "flex items-center justify-center gap-1 rounded-full border backdrop-blur transition-all duration-300",
                  theme.badge,
                  isMobile
                    ? "px-4 py-1.5 text-[15px] font-bold tracking-[0.14em] border-2"
                    : "px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em]",
                  isSelected && "scale-105 shadow-[0_0_16px_rgba(84,231,216,0.15)]",
                )}
              >
                <Icon className={cn("shrink-0", isMobile ? "size-4" : "size-2.5")} />
                <span className="truncate">{pin.label}</span>
              </div>
            </foreignObject>
            <foreignObject x={valX} y={valY} width={valW} height={valH} className="overflow-visible">
              <div className={cn(
                "text-center font-mono font-bold text-brand-gold",
                isMobile ? "text-[16px]" : "text-[11px] font-medium"
              )}>
                {adjustedValue}
              </div>
            </foreignObject>
          </g>
        );
      })}
    </>
  );
}

export function UsOfferMap(props: UsOfferMapProps) {
  const legendItems = [
    { color: "bg-brand-teal", label: "Top value" },
    { color: "bg-brand-gold", label: "Contender" },
    { color: "bg-white/60", label: "Baseline" },
    { color: "bg-brand-rose", label: "Trailing" },
  ];

  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  const [position, setPosition] = useState({ coordinates: [-96, 38] as [number, number], zoom: 1 });

  // Reset zoom and center when window size mode changes or when pins change (different scenario)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPosition({
      coordinates: [-96, 38],
      zoom: isMobile ? 1.6 : 1,
    });
  }, [isMobile, props.pinEntries]);

  function handleZoomIn() {
    setPosition((prev) => ({
      ...prev,
      zoom: Math.min(prev.zoom + 0.3, 4),
    }));
  }

  function handleZoomOut() {
    setPosition((prev) => ({
      ...prev,
      zoom: Math.max(prev.zoom - 0.3, 1),
    }));
  }

  function handleReset() {
    setPosition({
      coordinates: [-96, 38],
      zoom: isMobile ? 1.6 : 1,
    });
  }

  function handleMoveEnd(newPosition: { coordinates: [number, number]; zoom: number }) {
    setPosition(newPosition);
  }

  return (
    <div className="relative h-full min-h-[inherit] w-full flex-1 overflow-hidden rounded-[20px] border border-white/10 bg-[#071017]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,rgba(84,231,216,0.06),transparent_45%)]" />

      {/* Map Legend */}
      <div className="pointer-events-none absolute bottom-3 left-3 z-10 flex flex-col gap-1 rounded-xl border border-white/10 bg-[#0a1219]/90 px-2.5 py-2 backdrop-blur-sm">
        {legendItems.map((item) => (
          <span key={item.label} className="flex items-center gap-1.5 text-[8px] uppercase tracking-[0.12em] text-white/45">
            <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${item.color}`} />
            {item.label}
          </span>
        ))}
      </div>

      {/* Zoom / Reset Controls */}
      <div className="absolute right-3 top-3 z-20 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={handleZoomIn}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-[#0a1219]/90 text-white/60 hover:bg-white/15 hover:text-white transition-all shadow-md active:scale-95 cursor-pointer"
          aria-label="Zoom in"
        >
          <Plus className="size-4" />
        </button>
        <button
          type="button"
          onClick={handleZoomOut}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-[#0a1219]/90 text-white/60 hover:bg-white/15 hover:text-white transition-all shadow-md active:scale-95 cursor-pointer"
          aria-label="Zoom out"
        >
          <Minus className="size-4" />
        </button>
        <button
          type="button"
          onClick={handleReset}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-[#0a1219]/90 text-white/60 hover:bg-white/15 hover:text-white transition-all shadow-md active:scale-95 cursor-pointer"
          aria-label="Reset map view"
        >
          <RotateCcw className="size-3.5" />
        </button>
      </div>

      <ComposableMap
        projection="geoAlbersUsa"
        width={1000}
        height={560}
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

        <ZoomableGroup
          zoom={position.zoom}
          center={position.coordinates}
          onMoveEnd={handleMoveEnd}
          minZoom={1}
          maxZoom={4}
          translateExtent={[
            [0, 0],
            [1000, 560]
          ]}
          filterZoomEvent={(ev) => {
            const event = ev as unknown as { type: string };
            return event.type !== "wheel";
          }}
        >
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

          <MapPins {...props} isMobile={isMobile} />
        </ZoomableGroup>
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
