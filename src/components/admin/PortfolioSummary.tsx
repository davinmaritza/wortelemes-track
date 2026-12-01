'use client';

import React from 'react';
import { CollectionItem } from '@/types/diecast';
import { DollarSign, Package, TrendingUp, ShieldCheck } from 'lucide-react';
import { formatRupiah } from '@/lib/format';

interface PortfolioSummaryProps {
  items: CollectionItem[];
}

export const PortfolioSummary: React.FC<PortfolioSummaryProps> = ({ items }) => {
  const totalItems = items.reduce((acc, curr) => acc + (curr.qty || 1), 0);
  const totalModal = items.reduce((acc, curr) => acc + (curr.buy_price || 0) * (curr.qty || 1), 0);
  const totalValuasi = items.reduce((acc, curr) => acc + (curr.sell_price || 0) * (curr.qty || 1), 0);
  const totalPotentialProfit = totalValuasi - totalModal;
  const profitMarginPercent = totalModal > 0 ? Math.round((totalPotentialProfit / totalModal) * 100) : 0;

  return (
    <section className="bg-[#131822] border border-white/[0.08] rounded-xl p-4 mb-4 flex flex-col gap-3">
      <div className="flex items-center justify-between pb-2.5 border-b border-white/[0.06]">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#ff5a1f]" strokeWidth={1.5} />
          <h2 className="font-display text-slate-100 text-sm font-semibold">
            Garage collection summary
          </h2>
        </div>
        <span className="text-[11px] bg-white/[0.04] text-slate-400 border border-white/[0.08] px-2 py-0.5 rounded font-mono">
          Private
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-[#0b0e14] p-3 rounded-lg border border-white/[0.06]">
          <div className="flex items-center gap-1.5 text-slate-400 text-xs mb-1">
            <Package className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.5} />
            <span>Total collection</span>
          </div>
          <div className="font-display text-slate-100 font-semibold text-lg font-mono tabular-nums">
            {totalItems} <span className="text-xs font-normal text-slate-400">vehicles</span>
          </div>
        </div>

        <div className="bg-[#0b0e14] p-3 rounded-lg border border-white/[0.06]">
          <div className="flex items-center gap-1.5 text-slate-400 text-xs mb-1">
            <DollarSign className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.5} />
            <span>Total cost</span>
          </div>
          <div className="font-display text-slate-100 font-semibold text-base sm:text-lg font-mono tabular-nums truncate">
            {formatRupiah(totalModal)}
          </div>
        </div>

        <div className="bg-[#0b0e14] p-3 rounded-lg border border-white/[0.06]">
          <div className="flex items-center gap-1.5 text-slate-400 text-xs mb-1">
            <TrendingUp className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.5} />
            <span>Estimated sale value</span>
          </div>
          <div className="font-display text-slate-100 font-semibold text-base sm:text-lg font-mono tabular-nums truncate">
            {formatRupiah(totalValuasi)}
          </div>
        </div>

        <div className="bg-[#0b0e14] p-3 rounded-lg border border-white/[0.06]">
          <div className="flex items-center gap-1.5 text-slate-400 text-xs mb-1">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-400" strokeWidth={1.5} />
            <span>Potential gain</span>
          </div>
          <div className="font-display text-emerald-400 font-semibold text-base sm:text-lg font-mono tabular-nums truncate">
            +{formatRupiah(totalPotentialProfit)}
            <span className="text-[11px] text-emerald-400/80 font-normal ml-1">({profitMarginPercent}%)</span>
          </div>
        </div>
      </div>
    </section>
  );
};
