"use client";

import { ArrowUp, ArrowDown, Pencil, Trash2 } from "lucide-react";
import { getRankTheme } from "@/lib/rank-theme";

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

interface OfferCardProps {
  offer: OfferData;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  onMoveUp: (id: string) => void;
  onMoveDown: (id: string) => void;
  isFirst: boolean;
  isLast: boolean;
  isSelected?: boolean;
  onSelect?: (id: string) => void;
}

export function OfferCard({
  offer,
  onEdit,
  onDelete,
  onMoveUp,
  onMoveDown,
  isFirst,
  isLast,
  isSelected,
  onSelect,
}: OfferCardProps) {
  const rankTheme = getRankTheme(offer.rank);

  return (
    <div
      data-testid={`offer-card-${offer.id}`}
      className={`relative rounded-lg p-4 cursor-pointer transition-all duration-200 ${
        isSelected
          ? "bg-white/[0.06] border border-[#d9af4d]/40 shadow-[0_0_16px_rgba(217,175,77,0.08)]"
          : "bg-white/[0.03] border border-white/[0.06] hover:border-white/[0.12]"
      }`}
      onClick={() => onSelect?.(offer.id)}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span
              className="inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold font-mono"
              style={{ background: rankTheme.fill, color: rankTheme.text }}
            >
              {offer.rank}
            </span>
            <h3 className="text-white font-semibold text-sm truncate">
              {offer.company}
            </h3>
            {offer.isCurrentJob && (
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#d9af4d]/20 text-[#d9af4d] font-medium">
                Current job
              </span>
            )}
          </div>
          <p className="text-white/50 text-xs mt-1 truncate">{offer.title}</p>
          <p className="text-white/30 text-xs mt-0.5">
            {offer.city}, {offer.state}
            {offer.geocodingStatus === "unknown" && (
              <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-400 font-medium">
                Location unknown
              </span>
            )}
          </p>
        </div>
        <div className="text-right ml-3">
          <p className="text-[#d9af4d] font-bold text-lg font-mono">
            ${offer.adjustedValue.toLocaleString()}
          </p>
          <p className="text-white/30 text-xs">
            ${offer.baseSalary.toLocaleString()} base
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1 mt-3 pt-3 border-t border-white/[0.06]">
        {!isFirst && (
          <button
            aria-label="Move up"
            onClick={(e) => { e.stopPropagation(); onMoveUp(offer.id); }}
            className="p-1.5 rounded hover:bg-white/[0.08] text-white/40 hover:text-white/80 transition-colors"
          >
            <ArrowUp size={14} />
          </button>
        )}
        {!isLast && (
          <button
            aria-label="Move down"
            onClick={(e) => { e.stopPropagation(); onMoveDown(offer.id); }}
            className="p-1.5 rounded hover:bg-white/[0.08] text-white/40 hover:text-white/80 transition-colors"
          >
            <ArrowDown size={14} />
          </button>
        )}
        <div className="flex-1" />
        <button
          aria-label="Edit"
          onClick={(e) => { e.stopPropagation(); onEdit(offer.id); }}
          className="p-1.5 rounded hover:bg-white/[0.08] text-white/40 hover:text-white/80 transition-colors"
        >
          <Pencil size={14} />
        </button>
        <button
          aria-label="Delete"
          onClick={(e) => { e.stopPropagation(); onDelete(offer.id); }}
          className="p-1.5 rounded hover:bg-red-500/20 text-white/40 hover:text-red-400 transition-colors"
        >
          <Trash2 size={14} />
        </button>
      </div>
    </div>
  );
}
