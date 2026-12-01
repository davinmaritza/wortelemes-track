'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { CollectionItem } from '@/types/diecast';
import { ChevronLeft, Share2, MessageCircle, Star, AtSign } from 'lucide-react';
import { isWhatsAppOrderActive, getInstagramUrl } from '@/lib/storage/profileStorage';
import { formatRupiah, buildWhatsAppOrderUrl } from '@/lib/format';
import { RevealBlock } from '@/components/ui/MotionPrimitives';
import { useMarketPrices } from './useMarketPrices';
import { summarizeMarketPrices } from '@/lib/storage/marketPriceStorage';

interface CarDetailViewProps {
  car: CollectionItem;
  isAdmin: boolean;
  onBack: () => void;
  onToggleFavorite?: (id: string) => void;
  onUpdateQty?: (id: string, delta: number) => void;
}

export const CarDetailView: React.FC<CarDetailViewProps> = ({
  car,
  isAdmin,
  onBack,
  onToggleFavorite,
}) => {
  const [isOrderActive, setIsOrderActive] = useState(false);
  const [igUrl, setIgUrl] = useState<string | null>(null);
  const [waNotice, setWaNotice] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState(false);
  const marketPrices = useMarketPrices();
  const marketSummary = summarizeMarketPrices(marketPrices, car.casting_code);

  const syncContact = React.useCallback(() => {
    setIsOrderActive(isWhatsAppOrderActive());
    setIgUrl(getInstagramUrl());
  }, []);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) syncContact();
    });
    window.addEventListener('collector-profile-updated', syncContact);
    return () => {
      active = false;
      window.removeEventListener('collector-profile-updated', syncContact);
    };
  }, [syncContact]);

  const handleWhatsAppOrder = () => {
    const text = `Hi Wortelemes, I'd like to ask about *${car.name}* (${car.release_year}, ${car.tier_badge || '1:64'}) at *${formatRupiah(car.sell_price)}*. Is it still available?`;
    const url = buildWhatsAppOrderUrl(text);
    if (!url) {
      setWaNotice(true);
      setTimeout(() => setWaNotice(false), 3000);
      return;
    }
    window.open(url, '_blank');
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({ title: car.name, url: window.location.href });
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      setCopiedNotice(true);
      setTimeout(() => setCopiedNotice(false), 2000);
    }
  };

  const specTiles = [
    { label: 'Release year', value: String(car.release_year), mono: true },
    { label: 'Series / category', value: car.tier_badge || 'Mainline', mono: false },
    { label: 'Package condition', value: car.condition || 'Carded / Mint', mono: false },
    { label: 'Casting color', value: car.color || '-', mono: false },
    ...(car.segment_number > 0
      ? [{ label: 'Serial number', value: `#${car.segment_number}`, mono: true }]
      : []),
    ...(car.casting_code
      ? [{ label: 'SKU code', value: car.casting_code, mono: true }]
      : []),
  ];

  return (
    <div className="flex flex-col min-h-[100dvh] bg-[#0b0e14] text-[#f1f5f9]">
      {/* Top Header Bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between px-4 sm:px-8 h-16 bg-[#0b0e14]/95 backdrop-blur-md border-b border-white/[0.08]">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#131822] hover:bg-[#1a2130] border border-white/[0.08] text-slate-300 hover:text-white transition-colors text-xs font-medium active:scale-[0.98]"
        >
          <ChevronLeft className="w-4 h-4" strokeWidth={1.5} />
          <span>Back</span>
        </button>

        <h2 className="font-display text-xs sm:text-sm font-medium max-w-[200px] sm:max-w-md truncate text-center text-slate-300">
          {car.name}
        </h2>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleFavorite?.(car.id)}
            aria-label={car.is_favorite ? 'Remove from favorites' : 'Add to favorites'}
            className={`w-8 h-8 rounded-lg flex items-center justify-center border transition-colors ${
              car.is_favorite
                ? 'bg-[#ff5a1f]/15 text-[#ff5a1f] border-[#ff5a1f]/35'
                : 'bg-[#131822] border-white/[0.08] text-slate-400 hover:text-white'
            }`}
            title="Favorite"
          >
            <Star className={`w-4 h-4 ${car.is_favorite ? 'fill-[#ff5a1f]' : ''}`} strokeWidth={1.5} />
          </button>

          <button
            type="button"
            onClick={handleShare}
            aria-label="Share vehicle"
            className="w-8 h-8 rounded-lg bg-[#131822] border border-white/[0.08] flex items-center justify-center text-slate-400 hover:text-white transition-colors"
            title={copiedNotice ? 'Link copied' : 'Share'}
          >
            <Share2 className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>
      </header>

      {/* Main Content Showcase */}
      <RevealBlock className="max-w-5xl mx-auto w-full px-4 sm:px-6 py-8 pb-28 flex flex-col md:flex-row gap-8 items-start">
        {/* Left: Clean Studio Photo Bay (No overlay tags on photo) */}
        <div className="w-full md:w-1/2 flex flex-col">
          <div className="relative w-full aspect-[4/3] rounded-xl p-6 overflow-hidden diecast-studio-bay border border-white/[0.08] flex items-center justify-center">
            {car.image_url ? (
              <Image
                src={car.image_url}
                alt={car.name}
                fill
                className="object-contain p-5 select-none"
                priority
                unoptimized
              />
            ) : (
              <span className="text-slate-500 font-mono text-xs">No photo yet</span>
            )}
          </div>

          <p className="mt-2.5 text-xs font-mono text-slate-400">
            Wortelemes garage vehicle documentation ({car.scale || '1:64'})
          </p>
        </div>

        {/* Right: Spec Card Grid & Pricing */}
        <div className="w-full md:w-1/2 flex flex-col gap-5">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2.5">
              <span
                className={`text-[11px] font-mono px-2 py-0.5 rounded border ${
                  car.is_for_sale
                    ? 'bg-emerald-950/80 text-emerald-300 border-emerald-700/40'
                    : 'bg-white/[0.04] text-slate-300 border-white/[0.08]'
                }`}
              >
                {car.is_for_sale ? 'Available' : 'Private collection'}
              </span>
              {car.tier_badge && (
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#ff5a1f]/15 text-[#ff7a49] border border-[#ff5a1f]/30">
                  {car.tier_badge}
                </span>
              )}
              <span className="text-xs font-mono text-slate-400">
                Scale {car.scale || '1:64'}
              </span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-100 leading-tight">
              {car.name}
            </h1>
          </div>

          {/* 2-Column Spec Card Grid */}
          <div className="grid grid-cols-2 gap-2.5">
            {specTiles.map((spec) => (
              <div
                key={spec.label}
                className="bg-[#131822] border border-white/[0.08] rounded-xl p-3 flex flex-col gap-1"
              >
                <span className="text-[11px] text-slate-400">{spec.label}</span>
                <span
                  className={`text-sm font-medium text-slate-100 truncate ${
                    spec.mono ? 'font-mono tabular-nums' : ''
                  }`}
                >
                  {spec.value}
                </span>
              </div>
            ))}
          </div>

          {/* Pricing Info */}
          <div className="p-4 rounded-xl bg-[#131822] border border-white/[0.08] flex items-center justify-between gap-4">
            <div>
              <span className="text-[11px] font-mono text-slate-400 block mb-0.5">
                Estimated market price
              </span>
              <span className="font-display text-2xl font-semibold text-white tabular-nums">
                {formatRupiah(car.sell_price)}
              </span>
              <span className="block text-xs text-slate-400 mt-0.5">
                {car.is_for_sale
                  ? `${car.qty || 1} in stock, ships in secure packaging`
                  : 'Private collection (not for sale)'}
              </span>
            </div>

            {isAdmin && car.buy_price !== undefined && (
              <div className="text-right bg-red-950/30 px-3 py-1.5 rounded-lg border border-red-900/30">
                <span className="text-[10px] text-red-400 block font-mono">Private cost</span>
                <span className="text-xs font-semibold text-red-300 font-mono tabular-nums">
                  {formatRupiah(car.buy_price)}
                </span>
              </div>
            )}
          </div>

          <div className="p-4 rounded-xl bg-[#131822] border border-white/[0.08]">
            <div className="flex items-center justify-between gap-3 mb-3">
              <div>
                <span className="text-[11px] font-mono text-slate-400 block">
                  Market price references
                </span>
                <span className="text-xs text-slate-500">
                  {car.casting_code ? `Casting code ${car.casting_code}` : 'No casting code'}
                </span>
              </div>
              {marketSummary && (
                <span className="font-mono text-sm text-slate-100 tabular-nums">
                  {formatRupiah(marketSummary.min)}–{formatRupiah(marketSummary.max)}
                </span>
              )}
            </div>

            {!marketSummary ? (
              <p className="text-xs text-slate-500">
                No price references for this casting yet.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {marketPrices
                  .filter((item) => item.casting_code.toLowerCase() === car.casting_code?.toLowerCase())
                  .map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 text-xs border-t border-white/[0.06] pt-2"
                    >
                      <span className="text-slate-300 truncate">{item.source}</span>
                      <span className="font-mono tabular-nums text-slate-100 shrink-0">
                        {formatRupiah(item.price)}
                      </span>
                    </div>
                  ))}
                <span className="text-[10px] font-mono text-slate-500">
                  {marketSummary.count} sources · average {formatRupiah(marketSummary.average)}
                </span>
              </div>
            )}
          </div>

          {waNotice && (
            <p className="text-xs text-[#ff7a49] font-mono">
              WhatsApp contact number not set in Admin
            </p>
          )}

          {/* Action CTA */}
          <div className="fixed md:static bottom-0 left-0 right-0 p-4 md:p-0 bg-[#0b0e14]/95 md:bg-transparent backdrop-blur-md md:backdrop-blur-none border-t md:border-t-0 border-white/[0.08] z-30">
            {isOrderActive ? (
              car.is_for_sale ? (
                <button
                  type="button"
                  onClick={handleWhatsAppOrder}
                  className="w-full bg-[#ff5a1f] hover:bg-[#ff703d] active:scale-[0.98] text-[#0b0e14] rounded-lg py-3 px-6 font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" strokeWidth={1.75} />
                  <span>Ask / Order via WhatsApp</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleWhatsAppOrder}
                  className="w-full bg-[#131822] hover:bg-[#1a2130] text-slate-200 rounded-lg py-3 px-6 font-medium text-xs flex items-center justify-center gap-2 border border-white/[0.1] transition-colors"
                >
                  <MessageCircle className="w-4 h-4 text-slate-400" strokeWidth={1.5} />
                  <span>Ask About Collection</span>
                </button>
              )
            ) : (
              <div className="w-full bg-[#131822] border border-white/[0.08] rounded-xl p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="text-left w-full sm:w-auto">
                  <p className="text-xs font-semibold text-slate-100">
                    {car.is_for_sale ? 'WhatsApp ordering unavailable' : 'Private collection vehicle'}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {car.is_for_sale
                      ? 'Contact us on Instagram to ask about availability and ordering.'
                      : 'This vehicle is not for sale. For collection details, contact us on Instagram.'}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {igUrl && (
                    <a
                      href={igUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0b0e14] bg-[#ff5a1f] hover:bg-[#ff703d] px-3 py-1.5 rounded-lg whitespace-nowrap transition-colors"
                    >
                      <AtSign className="w-3.5 h-3.5" strokeWidth={1.75} />
                      <span>Ask via Instagram</span>
                    </a>
                  )}
                  {isAdmin && (
                    <Link
                      href="/admin"
                      className="text-xs font-semibold text-slate-300 hover:text-white bg-[#1a2130] border border-white/[0.1] px-3 py-1.5 rounded-lg whitespace-nowrap transition-colors"
                    >
                      Manage contacts
                    </Link>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </RevealBlock>
    </div>
  );
};
