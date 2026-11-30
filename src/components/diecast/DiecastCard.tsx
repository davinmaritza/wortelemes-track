'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { CollectionItem } from '@/types/diecast';
import { Star, MessageCircle, ArrowUpRight } from 'lucide-react';
import { isWhatsAppOrderActive } from '@/lib/storage/profileStorage';
import { formatRupiah, buildWhatsAppOrderUrl } from '@/lib/format';

interface DiecastCardProps {
  item: CollectionItem;
  isAdmin: boolean;
  viewMode?: 'grid' | 'list';
  onUpdateQty?: (id: string, delta: number) => void;
  onToggleFavorite?: (id: string) => void;
}

export const DiecastCard: React.FC<DiecastCardProps> = ({
  item,
  isAdmin,
  viewMode = 'grid',
  onToggleFavorite,
}) => {
  const [isOrderActive, setIsOrderActive] = useState(false);
  const [waNotice, setWaNotice] = useState(false);

  useEffect(() => {
    setIsOrderActive(isWhatsAppOrderActive());
    const handleProfileUpdate = () => setIsOrderActive(isWhatsAppOrderActive());
    window.addEventListener('collector-profile-updated', handleProfileUpdate);
    return () => window.removeEventListener('collector-profile-updated', handleProfileUpdate);
  }, []);

  const isChaseTier =
    item.tier_badge?.toUpperCase().includes('RLC') ||
    item.tier_badge?.toUpperCase().includes('TREASURE') ||
    item.tier_badge?.toUpperCase().includes('STH');

  const shortTier = item.tier_badge?.toUpperCase().includes('SUPER TREASURE HUNT')
    ? 'STH'
    : item.tier_badge?.toUpperCase() === 'HOT WHEELS XL'
    ? 'HW XL'
    : item.tier_badge?.toUpperCase() === 'SILVER SERIES'
    ? 'Silver'
    : item.tier_badge || '1:64';

  const handleWhatsAppClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    const text = `Halo Wortelemes, saya tertarik dengan unit *${item.name}* (${item.release_year}) harga *${formatRupiah(item.sell_price)}*. Apakah masih tersedia?`;
    const url = buildWhatsAppOrderUrl(text);
    if (!url) {
      setWaNotice(true);
      setTimeout(() => setWaNotice(false), 2500);
      return;
    }
    window.open(url, '_blank');
  };

  if (viewMode === 'list') {
    return (
      <article className="group flex items-center gap-4 rounded-xl p-3 bg-[#131822] hover:bg-[#19202e] border border-white/[0.08] hover:border-white/[0.18] transition-colors duration-150 select-none">
        <div className="relative w-24 sm:w-28 aspect-[16/10] rounded-lg diecast-studio-bay shrink-0 overflow-hidden flex items-center justify-center">
          {item.image_url ? (
            <Image
              src={item.image_url}
              alt={item.name}
              fill
              sizes="120px"
              className="object-contain p-1.5"
              unoptimized
            />
          ) : (
            <span className="text-[11px] text-slate-500 font-mono">Tanpa foto</span>
          )}
        </div>

        <div className="flex-1 min-w-0 flex flex-col gap-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={`text-[11px] font-mono px-1.5 py-0.5 rounded border ${
                item.is_for_sale
                  ? 'bg-emerald-950/80 text-emerald-300 border-emerald-700/40'
                  : 'bg-white/[0.04] text-slate-400 border-white/[0.08]'
              }`}
            >
              {item.is_for_sale ? 'Tersedia' : 'Koleksi'}
            </span>
            <span
              className={`text-[11px] font-mono px-1.5 py-0.5 rounded border ${
                isChaseTier
                  ? 'bg-[#ff5a1f]/15 text-[#ff7a49] border-[#ff5a1f]/30'
                  : 'bg-white/[0.04] text-slate-300 border-white/[0.08]'
              }`}
            >
              {shortTier}
            </span>
          </div>

          <h3 className="font-display text-sm font-semibold text-slate-100 truncate">
            {item.name}
          </h3>

          <div className="flex items-center gap-1.5 text-xs text-slate-400 font-mono tabular-nums truncate">
            <span>{item.release_year}</span>
            <span className="text-slate-600">/</span>
            <span className="font-sans">{item.condition || 'Carded'}</span>
            {item.color && (
              <>
                <span className="text-slate-600">/</span>
                <span className="truncate font-sans">{item.color}</span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <div className="text-right hidden sm:block">
            <span className="text-sm font-mono font-semibold text-slate-100 tabular-nums block">
              {item.is_for_sale ? formatRupiah(item.sell_price) : 'Display'}
            </span>
            {item.segment_number > 0 && (
              <span className="text-[11px] font-mono text-slate-500">#{item.segment_number}</span>
            )}
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite?.(item.id);
            }}
            aria-label={item.is_favorite ? 'Hapus dari favorit' : 'Tambah ke favorit'}
            className={`w-8 h-8 rounded-lg flex items-center justify-center border transition-colors active:scale-[0.98] ${
              item.is_favorite
                ? 'bg-[#ff5a1f]/15 text-[#ff5a1f] border-[#ff5a1f]/35'
                : 'bg-[#1a2130] text-slate-400 border-white/[0.08] hover:text-white'
            }`}
          >
            <Star className={`w-4 h-4 ${item.is_favorite ? 'fill-[#ff5a1f]' : ''}`} strokeWidth={1.5} />
          </button>

          {item.is_for_sale && isOrderActive ? (
            <button
              type="button"
              onClick={handleWhatsAppClick}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-950/90 hover:bg-emerald-900 text-emerald-300 border border-emerald-700/40 text-xs font-medium transition-colors active:scale-[0.98]"
            >
              <MessageCircle className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span className="hidden md:inline">Tanya</span>
            </button>
          ) : (
            <span className="w-8 h-8 rounded-lg bg-[#1a2130] border border-white/[0.08] flex items-center justify-center text-slate-400 group-hover:text-white transition-colors">
              <ArrowUpRight className="w-4 h-4" strokeWidth={1.5} />
            </span>
          )}
        </div>
      </article>
    );
  }

  return (
    <article className="group flex flex-col justify-between rounded-xl p-2.5 bg-[#131822] hover:bg-[#181f2c] border border-white/[0.08] hover:border-white/[0.18] transition-colors duration-150 select-none">
      {/* Top Meta Strip (outside image, never overlaid on photo) */}
      <div className="flex items-center justify-between gap-1.5 mb-2">
        <div className="flex items-center gap-1 min-w-0">
          <span
            className={`text-[10px] font-mono px-1.5 py-0.5 rounded border truncate ${
              isChaseTier
                ? 'bg-[#ff5a1f]/15 text-[#ff7a49] border-[#ff5a1f]/30'
                : 'bg-white/[0.04] text-slate-300 border-white/[0.08]'
            }`}
          >
            {shortTier}
          </span>
          <span
            className={`text-[10px] font-mono px-1.5 py-0.5 rounded border shrink-0 ${
              item.is_for_sale
                ? 'bg-emerald-950/80 text-emerald-300 border-emerald-700/40'
                : 'bg-white/[0.03] text-slate-400 border-white/[0.07]'
            }`}
          >
            {item.is_for_sale ? 'Tersedia' : 'Koleksi'}
          </span>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite?.(item.id);
          }}
          aria-label={item.is_favorite ? 'Hapus dari favorit' : 'Tambah ke favorit'}
          className={`w-6 h-6 rounded-md flex items-center justify-center border transition-colors shrink-0 ${
            item.is_favorite
              ? 'bg-[#ff5a1f]/15 text-[#ff5a1f] border-[#ff5a1f]/35'
              : 'bg-white/[0.03] text-slate-500 border-white/[0.08] hover:text-white'
          }`}
          title="Favorit"
        >
          <Star className={`w-3.5 h-3.5 ${item.is_favorite ? 'fill-[#ff5a1f]' : ''}`} strokeWidth={1.5} />
        </button>
      </div>

      {/* Clean Studio Photo Bay (Zero text or badge overlays) */}
      <div className="relative w-full aspect-[16/10] rounded-lg flex items-center justify-center overflow-hidden diecast-studio-bay">
        {item.image_url ? (
          <Image
            src={item.image_url}
            alt={item.name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 240px"
            className="object-contain p-2 transition-transform duration-200 group-hover:scale-[1.03] select-none"
            unoptimized
          />
        ) : (
          <span className="text-[11px] text-slate-500 font-mono">Tanpa foto</span>
        )}
      </div>

      {/* Info & Two-Column Bottom Row */}
      <div className="pt-2.5 flex flex-col gap-2 flex-1 justify-between">
        <div>
          <h3 className="font-display text-slate-100 font-semibold text-xs sm:text-[13px] leading-snug line-clamp-1 group-hover:text-[#ff7a49] transition-colors">
            {item.name}
          </h3>

          <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono tabular-nums mt-0.5">
            <span className="truncate">
              {item.condition || 'Carded'} · {item.release_year}
            </span>
            {item.segment_number > 0 && (
              <span className="text-slate-500 shrink-0 ml-1">#{item.segment_number}</span>
            )}
          </div>
        </div>

        <div className="pt-2 border-t border-white/[0.06] flex items-end justify-between gap-2">
          <div className="min-w-0">
            <span className="text-[10px] font-mono text-slate-500 block leading-none mb-1">
              Pasar
            </span>
            <span className="text-xs font-mono font-semibold text-slate-100 tabular-nums truncate block">
              {item.is_for_sale ? formatRupiah(item.sell_price) : 'Display'}
            </span>
          </div>

          {item.is_for_sale ? (
            isOrderActive ? (
              <button
                type="button"
                onClick={handleWhatsAppClick}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-emerald-950/90 hover:bg-emerald-900 text-emerald-300 border border-emerald-700/40 text-[11px] font-medium transition-colors active:scale-[0.98] shrink-0"
              >
                <MessageCircle className="w-3 h-3" strokeWidth={1.5} />
                <span>Tanya</span>
              </button>
            ) : (
              <span className="inline-flex items-center gap-0.5 text-[11px] text-slate-400 group-hover:text-white transition-colors shrink-0">
                <span>Detail</span>
                <ArrowUpRight className="w-3 h-3" strokeWidth={1.5} />
              </span>
            )
          ) : (
            <span className="text-[11px] text-slate-500 font-mono shrink-0">Arsip</span>
          )}
        </div>

        {waNotice && (
          <p className="text-[11px] text-[#ff7a49] font-mono">
            Nomor WA belum diatur di Admin
          </p>
        )}

        {isAdmin && item.buy_price !== undefined && (
          <div className="flex items-center justify-between text-[11px] bg-red-950/30 px-2 py-0.5 rounded text-red-300 border border-red-900/30">
            <span className="font-mono text-red-400">Modal</span>
            <span className="font-mono font-medium tabular-nums">{formatRupiah(item.buy_price)}</span>
          </div>
        )}
      </div>
    </article>
  );
};
