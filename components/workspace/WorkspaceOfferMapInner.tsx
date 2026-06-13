"use client";

import { useState } from "react";
import { ComposableMap, Geographies, Geography, ZoomableGroup, useMapContext } from "react-simple-maps";
import statesTopo from "us-atlas/states-10m.json";
import { getPinCoordinates } from "@/lib/city-coordinates";
import { getRankTheme } from "@/lib/rank-theme";

interface OfferPin {
  id: string;
  city: string;
  state: string;
  company: string;
  title: string;
  adjustedValue: number;
  rank: number;
  coordinates?: [number, number];
}

interface WorkspaceOfferMapInnerProps {
  offers: OfferPin[];
  onPinClick?: (offerId: string) => void;
  selectedOfferId?: string | null;
  showExactValue?: boolean;
}

interface PinWithCoords extends OfferPin {
  coordinates: [number, number];
}

function MapPins({
  pins,
  onPinClick,
  selectedOfferId,
  showExactValue,
}: {
  pins: PinWithCoords[];
  onPinClick?: (id: string) => void;
  selectedOfferId?: string | null;
  showExactValue?: boolean;
}) {
  const { projection } = useMapContext();
  const [tooltipId, setTooltipId] = useState<string | null>(null);

  if (!projection) return null;

  return (
    <>
      {pins.map((pin) => {
        const projected = projection(pin.coordinates);
        if (!projected) return null;
        const [x, y] = projected;
        const theme = getRankTheme(pin.rank);
        const isSelected = pin.id === selectedOfferId;
        return (
          <g
            key={pin.id}
            data-testid={`pin-offer-${pin.id}`}
            transform={`translate(${x}, ${y})`}
            onClick={() => onPinClick?.(pin.id)}
            onMouseEnter={() => setTooltipId(pin.id)}
            onMouseLeave={() => setTooltipId(null)}
            className="cursor-pointer"
          >
            <circle
              r={isSelected ? 8 : 6}
              fill={theme.fill}
              stroke={isSelected ? "#d9af4d" : theme.stroke}
              strokeWidth={isSelected ? 2 : 1}
              className="transition-all duration-200"
            />
            {isSelected && (
              <circle
                r={14}
                fill="none"
                stroke="#d9af4d"
                strokeWidth={1}
                opacity={0.3}
                className="animate-pulse"
              />
            )}
            <text
              textAnchor="middle"
              dy="-12"
              fill={theme.text}
              fontSize="11"
              fontWeight="600"
              className="font-mono"
            >
              {pin.rank}
            </text>
            {tooltipId === pin.id && (
              <g transform="translate(0, -40)">
                <rect
                  x="-60" y="-20" width="120" height="40" rx="6"
                  fill="#0a0a1e" stroke="#d9af4d" strokeWidth={0.5}
                />
                <text textAnchor="middle" dy="-4" fill="#ffffff" fontSize="12" fontWeight="600">
                  {pin.company}
                </text>
                <text textAnchor="middle" dy="10" fill="#d9af4d" fontSize="13" fontWeight="700">
                  {showExactValue
                    ? `$${pin.adjustedValue.toLocaleString()}`
                    : "Locked"}
                </text>
              </g>
            )}
          </g>
        );
      })}
    </>
  );
}

export default function WorkspaceOfferMapInner({
  offers,
  onPinClick,
  selectedOfferId,
  showExactValue,
}: WorkspaceOfferMapInnerProps) {
  // Build pin list with geocoded coordinates
  let remoteIndex = 0;
  const pins: PinWithCoords[] = [];
  for (const offer of offers) {
    if (offer.coordinates) {
      pins.push({ ...offer, coordinates: offer.coordinates });
      continue;
    }

    if (offer.city.toLowerCase() === "remote") {
      const coords = getPinCoordinates("Remote", remoteIndex++);
      pins.push({ ...offer, coordinates: coords });
      continue;
    }

    const location = `${offer.city}, ${offer.state}`;
    const coords = getPinCoordinates(location);
    if (coords[0] === -108 && coords[1] === 33.5) {
      continue;
    }
    pins.push({ ...offer, coordinates: coords });
  }

  return (
    <ComposableMap projection="geoAlbersUsa" width={1000} height={560} style={{ width: "100%", height: "100%" }}>
      <ZoomableGroup>
        <Geographies geography={statesTopo}>
          {({ geographies }) =>
            geographies.map((geo) => (
              <Geography
                key={geo.rsmKey}
                geography={geo}
                fill="#1a2a35"
                stroke="#2d4454"
                strokeWidth={0.5}
              />
            ))
          }
        </Geographies>
        <MapPins pins={pins} onPinClick={onPinClick} selectedOfferId={selectedOfferId} showExactValue={showExactValue} />
      </ZoomableGroup>
    </ComposableMap>
  );
}
