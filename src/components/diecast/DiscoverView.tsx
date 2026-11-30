'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { CollectionItem } from '@/types/diecast';
import { Search, ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { DiecastCard } from './DiecastCard';
import { formatRupiah } from '@/lib/format';
import { RevealBlock, StaggerCard } from '@/components/ui/MotionPrimitives';

interface DiscoverViewProps {
  cars: CollectionItem[];
  isAdmin: boolean;
  onSelectCar: (car: CollectionItem) => void;
  onUpdateQty?: (id: string, delta: number) => void;
  onToggleFavorite?: (id: string) => void;
}

export const DiscoverView: React.FC<DiscoverViewProps> = ({
  cars,
  isAdmin,
  onSelectCar,
  onUpdateQty,
  onToggleFavorite,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState<'all' | 'rlc' | 'sth' | 'forsale'>('all');

  const filteredCars = cars.filter((c) => {
    const matchesSearch = [c.name, c.color, c.tier_badge, c.casting_code, c.series?.name]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
      .includes(searchTerm.toLowerCase());

    if (!matchesSearch) return false;

    if (activeCategory === 'rlc') return c.tier_badge?.toUpperCase().includes('RLC');
    if (activeCategory === 'sth')
      return (
        c.tier_badge?.toUpperCase().includes('TREASURE') ||
        c.tier_badge?.toUpperCase().includes('STH')
      );
    if (activeCategory === 'forsale') return c.is_for_sale;

    return true;
  });

  const rlcCars = cars.filter((c) => c.tier_badge?.toUpperCase().includes('RLC'));
  const sthCars = cars.filter(
    (c) =>
      c.tier_badge?.toUpperCase().includes('TREASURE') ||
      c.tier_badge?.toUpperCase().includes('STH')
  );
  const forSaleCars = cars.filter((c) => c.is_for_sale);
  const spotlightCar = rlcCars[0] || cars[0];

  const [currentPage, setCurrentPage] = useState<number>(1);
  const [itemsPerPage, setItemsPerPage] = useState<number>(10);

  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, activeCategory, itemsPerPage]);

  const totalPages = Math.max(1, Math.ceil(filteredCars.length / itemsPerPage));
  const validCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (validCurrentPage - 1) * itemsPerPage;
  const paginatedCars = filteredCars.slice(startIndex, startIndex + itemsPerPage);

  const categoryTabs = [
    { key: 'all' as const, label: `Semua arsip (${cars.length})` },
    { key: 'rlc' as const, label: `Brankas RLC (${rlcCars.length})` },
    { key: 'sth' as const, label: `STH / Chase (${sthCars.length})` },
    { key: 'forsale' as const, label: `Tersedia (${forSaleCars.length})` },
  ];

  return (
    <div className="flex flex-col gap-6 pb-20 w-full max-w-7xl mx-auto">
      <div className="flex flex-col gap-4 pt-1">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-100">
            Arsip Eksplorasi
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-xl">
            Koleksi eksklusif Red Line Club, Super Treasure Hunt, dan unit siap order dari garasi Wortelemes.
          </p>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
          {categoryTabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveCategory(tab.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors shrink-0 ${
                activeCategory === tab.key
                  ? 'bg-[#ff5a1f] text-[#0b0e14] font-semibold'
                  : 'bg-[#131822] text-slate-400 hover:text-white border border-white/[0.08]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" strokeWidth={1.5} />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Cari nama, seri, casting, atau warna"
          className="w-full bg-[#131822] border border-white/[0.08] focus:border-[#ff5a1f]/60 rounded-lg pl-10 pr-4 py-2.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none transition-colors"
        />
      </div>

      {/* Unit Sorotan */}
      {!searchTerm && activeCategory === 'all' && spotlightCar && (
        <RevealBlock>
          <section
            onClick={() => onSelectCar(spotlightCar)}
            className="relative w-full rounded-xl overflow-hidden border border-white/[0.08] hover:border-white/[0.18] bg-[#131822] p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6 cursor-pointer group transition-colors duration-150"
          >
            <div className="flex flex-col gap-2.5 max-w-lg z-10">
              <div className="flex items-center gap-2.5">
                <span className="text-[11px] font-mono text-[#ff7a49] bg-[#ff5a1f]/15 border border-[#ff5a1f]/30 px-2 py-0.5 rounded">
                  Unit sorotan
                </span>
                <span className="text-slate-400 text-xs font-mono tabular-nums">
                  Seri {spotlightCar.release_year} · #{spotlightCar.segment_number || 1}
                </span>
              </div>

              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-slate-100 tracking-tight leading-snug">
                {spotlightCar.name}
              </h2>

              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                Kemasan tersegel pabrik dengan blister utuh, detail tampo presisi, dan status kurasi garasi Wortelemes.
              </p>

              <div className="pt-2 flex items-center gap-3">
                <span className="font-display text-lg font-semibold font-mono text-white tabular-nums">
                  {formatRupiah(spotlightCar.sell_price)}
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs text-[#0b0e14] bg-[#ff5a1f] group-hover:bg-[#ff703d] px-3.5 py-1.5 rounded-lg font-semibold transition-colors">
                  <span>Lihat spesifikasi</span>
                  <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                </span>
              </div>
            </div>

            <div className="relative w-64 h-36 sm:w-80 sm:h-44 shrink-0 flex items-center justify-center p-2 rounded-lg diecast-studio-bay">
              <Image
                src={spotlightCar.image_url}
                alt={spotlightCar.name}
                fill
                className="object-contain p-3 select-none"
                unoptimized
              />
            </div>
          </section>
        </RevealBlock>
      )}

      {/* Filtered Cars Grid */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between pb-2 border-b border-white/[0.06]">
          <h2 className="text-xs font-mono text-slate-300 font-medium">
            {searchTerm
              ? `Hasil pencarian (${filteredCars.length})`
              : activeCategory === 'rlc'
              ? 'Brankas Red Line Club'
              : activeCategory === 'sth'
              ? 'Super Treasure Hunt & Chase'
              : activeCategory === 'forsale'
              ? 'Unit siap order'
              : 'Katalog lengkap'}
          </h2>
          <div className="flex items-center gap-3">
            {filteredCars.length > 0 && (
              <div className="flex items-center gap-1.5 bg-[#131822] px-2.5 py-1 rounded-lg border border-white/[0.08]">
                <span className="text-[11px] font-mono text-slate-500">Per hal</span>
                <select
                  value={itemsPerPage}
                  onChange={(e) => setItemsPerPage(Number(e.target.value))}
                  aria-label="Jumlah model per halaman"
                  className="bg-transparent text-slate-100 font-mono text-xs focus:outline-none cursor-pointer"
                >
                  <option value={10} className="bg-[#131822] text-white">10</option>
                  <option value={20} className="bg-[#131822] text-white">20</option>
                  <option value={30} className="bg-[#131822] text-white">30</option>
                </select>
              </div>
            )}
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              {filteredCars.length} model
            </span>
          </div>
        </div>

        {filteredCars.length === 0 ? (
          <div className="py-20 text-center text-slate-500 flex flex-col items-center gap-2 bg-[#131822] rounded-xl border border-white/[0.08]">
            <p className="text-xs font-mono">Tidak ada unit yang cocok di arsip</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {paginatedCars.map((item, idx) => (
                <StaggerCard
                  key={item.id}
                  index={idx}
                  onClick={() => onSelectCar(item)}
                  className="cursor-pointer"
                >
                  <DiecastCard
                    item={item}
                    isAdmin={isAdmin}
                    onUpdateQty={onUpdateQty}
                    onToggleFavorite={onToggleFavorite}
                    onOpenDetail={onSelectCar}
                  />
                </StaggerCard>
              ))}
            </div>

            {totalPages > 1 && (
              <div className="mt-8 pt-4 border-t border-white/[0.06] flex flex-col sm:flex-row items-center justify-between gap-3">
                <span className="text-xs font-mono text-slate-400 tabular-nums">
                  Menampilkan {startIndex + 1}-{Math.min(startIndex + itemsPerPage, filteredCars.length)} dari {filteredCars.length} model
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={validCurrentPage === 1}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#131822] hover:bg-[#1a2130] text-slate-300 hover:text-white border border-white/[0.08] disabled:opacity-30 disabled:pointer-events-none transition-colors"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>Sebelumnya</span>
                  </button>

                  <div className="flex items-center gap-1">
                    {Array.from({ length: totalPages }, (_, i) => i + 1)
                      .filter(
                        (page) =>
                          page === 1 || page === totalPages || Math.abs(page - validCurrentPage) <= 1
                      )
                      .map((page, idx, arr) => {
                        const prevPage = arr[idx - 1];
                        const showEllipsis = prevPage && page - prevPage > 1;

                        return (
                          <React.Fragment key={page}>
                            {showEllipsis && (
                              <span className="px-1 text-xs text-slate-600 font-mono">...</span>
                            )}
                            <button
                              type="button"
                              onClick={() => setCurrentPage(page)}
                              className={`w-8 h-8 rounded-lg text-xs font-mono font-semibold tabular-nums transition-colors ${
                                page === validCurrentPage
                                  ? 'bg-[#ff5a1f] text-[#0b0e14]'
                                  : 'bg-[#131822] text-slate-400 hover:text-white hover:bg-[#1a2130] border border-white/[0.08]'
                              }`}
                            >
                              {page}
                            </button>
                          </React.Fragment>
                        );
                      })}
                  </div>

                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={validCurrentPage === totalPages}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#131822] hover:bg-[#1a2130] text-slate-300 hover:text-white border border-white/[0.08] disabled:opacity-30 disabled:pointer-events-none transition-colors"
                  >
                    <span>Berikutnya</span>
                    <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
