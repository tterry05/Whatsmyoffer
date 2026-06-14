"use client";

import dynamic from "next/dynamic";
import { getPinCoordinates } from "@/lib/city-coordinates";

const MapSkeleton = () => (
  <div className="flex h-full min-h-[420px] items-center justify-center rounded-[20px] border border-white/10 bg-[#071017] text-sm text-white/40">
    Loading map...
  </div>
);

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

interface WorkspaceOfferMapProps {
  offers: OfferPin[];
  onPinClick?: (offerId: string) => void;
  selectedOfferId?: string | null;
  showExactValue?: boolean;
}

const MapInner = dynamic(
  () => import("./WorkspaceOfferMapInner"),
  {
    ssr: false,
    loading: () => <MapSkeleton />,
  }
);

export function WorkspaceOfferMap(props: WorkspaceOfferMapProps) {
  // Check if we have any geocodable offers
  const hasGeocodableOffer = props.offers.some(
    (offer) =>
      Boolean(offer.coordinates) ||
      (offer.city.toLowerCase() === "remote") ||
      (() => {
        const location = `${offer.city}, ${offer.state}`;
        const coords = getPinCoordinates(location);
        return coords[0] !== -108 || coords[1] !== 33.5;
      })()
  );

  if (props.offers.length === 0) {
    return (
      <div
        data-testid="workspace-offer-map"
        className="flex items-center justify-center h-full min-h-[420px] rounded-[20px] border border-white/10 bg-[#071017] text-white/40"
      >
        <p className="text-lg font-medium">
          Add your first offer to see it on the map
        </p>
      </div>
    );
  }

  if (!hasGeocodableOffer) {
    return (
      <div
        data-testid="workspace-offer-map"
        className="flex items-center justify-center h-full min-h-[420px] rounded-[20px] border border-white/10 bg-[#071017] text-white/40"
      >
        <p className="text-lg font-medium text-center">
          Unable to place offers on map
          <br />
          <span className="text-sm text-white/25">
            Add city and state to your offers
          </span>
        </p>
      </div>
    );
  }

  return (
    <div data-testid="workspace-offer-map" className="relative w-full h-full min-h-[420px]">
      <MapInner {...props} />
    </div>
  );
}
