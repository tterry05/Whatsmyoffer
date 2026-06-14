"use client";

import { Plus } from "lucide-react";
import { OfferCard } from "./OfferCard";

interface OfferData {
  id: string;
  company: string;
  title: string;
  city: string;
  state: string;
  baseSalary: number;
  adjustedValue: number;
  rank: number;
  isCurrentJob: boolean;
  geocodingStatus?: "found" | "unknown";
}

interface OfferSidebarProps {
  offers: OfferData[];
  selectedOfferId: string | null;
  onSelectOffer: (id: string) => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  onMoveUp: (id: string) => void;
  onMoveDown: (id: string) => void;
  onAddOffer: () => void;
}

export function OfferSidebar({
  offers,
  selectedOfferId,
  onSelectOffer,
  onEdit,
  onDelete,
  onMoveUp,
  onMoveDown,
  onAddOffer,
}: OfferSidebarProps) {
  return (
    <div className="flex flex-col gap-3 h-full">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-white/80">
          Your Offers
        </h2>
        <span className="text-xs text-white/40">
          {offers.length} {offers.length === 1 ? "offer" : "offers"}
        </span>
      </div>

      <div className="flex-1 space-y-2 overflow-y-auto min-h-0">
        {offers.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <p className="text-sm text-white/40">No offers yet</p>
            <p className="text-xs text-white/25 mt-1">
              Add your first offer to compare
            </p>
          </div>
        ) : (
          offers.map((offer, index) => (
            <OfferCard
              key={offer.id}
              offer={offer}
              onEdit={onEdit}
              onDelete={onDelete}
              onMoveUp={onMoveUp}
              onMoveDown={onMoveDown}
              isFirst={index === 0}
              isLast={index === offers.length - 1}
              isSelected={offer.id === selectedOfferId}
              onSelect={onSelectOffer}
            />
          ))
        )}
      </div>

      <button
        onClick={onAddOffer}
        className="flex items-center justify-center gap-2 w-full py-2.5 rounded-lg border border-dashed border-white/[0.15] text-sm text-white/50 hover:text-white hover:border-white/30 transition-all hover:bg-white/[0.03]"
      >
        <Plus size={16} />
        Add Offer
      </button>
    </div>
  );
}
