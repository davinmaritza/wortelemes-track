'use client';

import React from 'react';
import Image from 'next/image';
import { Series, CollectionItem } from '@/types/diecast';
import { Check } from 'lucide-react';

interface SeriesSectionProps {
  series: Series;
  items: CollectionItem[];
  isAdmin: boolean;
  onSelectCar?: (car: CollectionItem) => void;
  onUpdateQty?: (id: string, delta: number) => void;
  onToggleFavorite?: (id: string) => void;
}

export const SeriesSection: React.FC<SeriesSectionProps> = ({
  series,
  items,
  onSelectCar,
}) => {
  const targetCount = series.total_in_set || Math.max(items.length, 5);
  const currentCount = Math.min(items.length, targetCount);
  const isComplete = currentCount >= targetCount;
  const missingCount = Math.max(0, targetCount - currentCount);
  const progressPercentage = Math.min(100, Math.round((currentCount / targetCount) * 100));

  // Map items into ordered slots 1..targetCount so owned cars show full-color and missing slots show dimmed
  const slots: (CollectionItem | null)[] = Array.from({ length: targetCount }, () => null);
  const unplaced: CollectionItem[] = [];

  items.forEach((item) => {
    const idx = item.segment_number - 1;
    if (idx >= 0 && idx < targetCount && !slots[idx]) {
      slots[idx] = item;
    } else {
      unplaced.push(item);
    }
  });

  unplaced.forEach((item) => {
    const emptyIdx = slots.findIndex((s) => s === null);
    if (emptyIdx !== -1) {
      slots[emptyIdx] = item;
    }
  });

  return (
    <article className="bg-[#131822] border border-white/[0.08] rounded-xl p-4 flex flex-col justify-between gap-3">
      {/* Header */}
      <div className="flex flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h2 className="font-display text-sm sm:text-base font-semibold text-slate-100 truncate">
              {series.name}
            </h2>
            <p className="text-[11px] font-mono text-slate-400 mt-0.5">
              {series.year} · {series.category}
            </p>
          </div>

          <span
            className={`text-xs font-mono font-semibold tabular-nums shrink-0 ${
              isComplete ? 'text-emerald-400' : 'text-slate-300'
            }`}
          >
            {currentCount}/{targetCount}
          </span>
        </div>

        {/* Thin progress line */}
        <div className="w-full h-1 bg-white/[0.06] rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-transform duration-300 ${
              isComplete ? 'bg-emerald-400' : 'bg-[#ff5a1f]'
            }`}
            style={{ width: `${progressPercentage}%` }}
          />
        </div>
      </div>

      {/* Mini Slot Checklist Grid (inspired by Progres Seri view) */}
      <div className="grid grid-cols-5 gap-2">
        {slots.map((slotItem, idx) => {
          const slotNumber = idx + 1;
          if (!slotItem) {
            return (
              <div key={`empty-${series.id}-${slotNumber}`} className="flex flex-col gap-1">
                <div className="aspect-[16/11] rounded-md bg-[#0b0e14]/70 border border-dashed border-white/[0.1] flex items-center justify-center">
                  <span className="text-[10px] font-mono text-slate-600">#{slotNumber}</span>
                </div>
                <span className="text-[10px] font-mono text-slate-600 truncate">
                  {slotNumber}. Empty
                </span>
              </div>
            );
          }

          return (
            <button
              key={slotItem.id}
              type="button"
              onClick={() => onSelectCar?.(slotItem)}
              className="group/slot flex flex-col gap-1 text-left focus:outline-none"
              title={`${slotItem.name} (${slotItem.release_year})`}
            >
              <div className="relative aspect-[16/11] w-full rounded-md diecast-studio-bay overflow-hidden border border-transparent group-hover/slot:border-[#ff5a1f] transition-colors">
                {slotItem.image_url ? (
                  <Image
                    src={slotItem.image_url}
                    alt={slotItem.name}
                    fill
                    sizes="90px"
                    className="object-contain p-1"
                    unoptimized
                  />
                ) : (
                  <span className="text-[9px] text-slate-500 font-mono">N/A</span>
                )}
              </div>
              <span className="text-[10px] text-slate-300 group-hover/slot:text-[#ff7a49] truncate block transition-colors">
                {slotNumber}. {slotItem.name}
              </span>
            </button>
          );
        })}
      </div>

      {/* Status Footer */}
      <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between text-[11px]">
        {isComplete ? (
          <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
            <Check className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>Series complete</span>
          </span>
        ) : (
          <span className="text-slate-400">
            {missingCount} more vehicles to complete the set
          </span>
        )}
        {series.pantone_code && (
          <span className="font-mono text-slate-500">{series.pantone_code}</span>
        )}
      </div>
    </article>
  );
};
