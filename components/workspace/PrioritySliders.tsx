"use client";

import { GripVertical } from "lucide-react";
import { PRIORITY_CATEGORIES, CATEGORY_META, type PriorityWeights } from "@/lib/math/priority-weights";

interface PrioritySlidersProps {
  weights: PriorityWeights;
  onChange: (weights: PriorityWeights) => void;
}

export function PrioritySliders({ weights, onChange }: PrioritySlidersProps) {
  return (
    <div className="rounded-[20px] border border-white/[0.06] bg-[#0a0c10]/60 p-6">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-white/80">Priority Weights</h3>
        <p className="text-xs text-white/40 mt-1">
          Adjust sliders to set importance for each category. Higher weight = bigger impact on adjusted value.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3">
        {PRIORITY_CATEGORIES.map((key) => {
          const meta = CATEGORY_META[key];
          return (
            <div key={key} className="flex items-center gap-2 group">
              <GripVertical className="size-3.5 text-white/15 shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-0.5">
                  <label
                    htmlFor={`priority-${key}`}
                    className="text-xs font-medium text-white/70 truncate"
                  >
                    {meta.label}
                  </label>
                  <span className="text-[10px] font-mono text-[#d9af4d] tabular-nums ml-2 shrink-0">
                    {Math.round(weights[key])}%
                  </span>
                </div>
                <input
                  id={`priority-${key}`}
                  type="range"
                  min="0"
                  max="100"
                  step="1"
                  value={Math.round(weights[key])}
                  onChange={(e) => {
                    onChange({ ...weights, [key]: Number(e.target.value) });
                  }}
                  role="slider"
                  aria-label={meta.label}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(weights[key])}
                  className="w-full h-1.5 appearance-none rounded-full bg-white/[0.08] outline-none cursor-pointer
                    [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:w-3.5
                    [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#d9af4d]
                    [&::-webkit-slider-thumb]:border [&::-webkit-slider-thumb]:border-[#d9af4d]/30
                    [&::-webkit-slider-thumb]:shadow-[0_0_6px_rgba(217,175,77,0.3)]
                    [&::-webkit-slider-thumb]:transition-all [&::-webkit-slider-thumb]:hover:scale-110
                    [&::-moz-range-thumb]:h-3.5 [&::-moz-range-thumb]:w-3.5 [&::-moz-range-thumb]:rounded-full
                    [&::-moz-range-thumb]:bg-[#d9af4d] [&::-moz-range-thumb]:border [&::-moz-range-thumb]:border-[#d9af4d]/30
                    [&::-moz-range-track]:h-1.5 [&::-moz-range-track]:rounded-full [&::-moz-range-track]:bg-white/[0.08]"
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
