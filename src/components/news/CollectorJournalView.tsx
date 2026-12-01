'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Calendar, Newspaper, X, Settings, ArrowUpRight } from 'lucide-react';
import { ArticleItem, UpcomingDropItem } from '@/types/diecast';
import { getStoredArticles, getStoredDrops } from '@/lib/storage/newsStorage';
import { RevealBlock } from '@/components/ui/MotionPrimitives';

export const CollectorJournalView: React.FC = () => {
  const [articles, setArticles] = useState<ArticleItem[]>([]);
  const [upcomingDrops, setUpcomingDrops] = useState<UpcomingDropItem[]>([]);
  const [selectedArticle, setSelectedArticle] = useState<ArticleItem | null>(null);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      setArticles(getStoredArticles());
      setUpcomingDrops(getStoredDrops());
    });

    const handleUpdate = () => {
      setArticles(getStoredArticles());
      setUpcomingDrops(getStoredDrops());
    };

    window.addEventListener('journal-data-updated', handleUpdate);
    return () => {
      active = false;
      window.removeEventListener('journal-data-updated', handleUpdate);
    };
  }, []);

  return (
    <RevealBlock className="flex flex-col gap-6 pb-20 w-full max-w-5xl mx-auto">
      <div className="flex flex-col gap-3 pt-1">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-100">
              Jadwal Rilis & Catatan Garasi
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-xl">
              Jadwal drop Hot Wheels, referensi casting, dan panduan perawatan diecast.
            </p>
          </div>

          <Link
            href="/admin"
            className="self-start sm:self-auto inline-flex items-center gap-1.5 text-xs text-slate-200 hover:text-white bg-[#131822] hover:bg-[#1a2130] border border-white/[0.08] px-3 py-2 rounded-lg transition-colors font-medium whitespace-nowrap"
          >
            <Settings className="w-3.5 h-3.5 text-[#ff5a1f]" strokeWidth={1.5} />
            <span>Kelola artikel</span>
          </Link>
        </div>
      </div>

      {/* 1. Release Drop Radar */}
      <section className="bg-[#131822] border border-white/[0.08] rounded-xl p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex items-center justify-between pb-3 border-b border-white/[0.06]">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#ff5a1f]" strokeWidth={1.5} />
            <h2 className="text-sm text-slate-100 font-semibold">
              Jadwal drop & restock mendatang
            </h2>
          </div>
          <span className="text-xs font-mono text-slate-400 tabular-nums">
            {upcomingDrops.length} terjadwal
          </span>
        </div>

        {upcomingDrops.length === 0 ? (
          <div className="py-8 text-center text-slate-500 text-xs">
            Belum ada jadwal drop yang diinput
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {upcomingDrops.map((drop) => {
              const statusColor =
                drop.status === 'Confirmed'
                  ? 'bg-emerald-950/80 text-emerald-300 border-emerald-700/40'
                  : drop.status === 'Live'
                  ? 'bg-[#ff5a1f]/15 text-[#ff7a49] border-[#ff5a1f]/30'
                  : drop.status === 'Sold Out'
                  ? 'bg-red-950/60 text-red-300 border-red-800/40'
                  : 'bg-white/[0.04] text-slate-300 border-white/10';

              return (
                <div
                  key={drop.id}
                  className="bg-[#181f2c] border border-white/[0.07] rounded-xl p-4 flex flex-col justify-between gap-3 hover:border-white/[0.16] transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono font-medium text-slate-100 bg-white/[0.05] border border-white/10 px-2 py-0.5 rounded tabular-nums">
                      {drop.month ? `${drop.month} ` : ''}
                      {drop.date}
                    </span>
                    <span className={`text-[11px] font-mono px-2 py-0.5 rounded border ${statusColor}`}>
                      {drop.status}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-display text-sm font-semibold text-slate-100 leading-snug line-clamp-2">
                      {drop.model}
                    </h3>
                    <span className="text-xs text-slate-400 mt-1 block font-mono truncate">
                      {drop.series}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 2. Editorial Stories & Articles */}
      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm text-slate-100 font-semibold flex items-center gap-2">
            <Newspaper className="w-4 h-4 text-[#ff5a1f]" strokeWidth={1.5} />
            Catatan & artikel kolektor
          </h2>
          <span className="text-xs text-slate-400 font-mono tabular-nums">
            {articles.length} artikel
          </span>
        </div>

        {articles.length === 0 ? (
          <div className="py-10 text-center text-slate-500 bg-[#131822] rounded-xl border border-white/[0.08] text-xs">
            Belum ada artikel yang dipublikasikan
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {articles.map((art) => (
              <article
                key={art.id}
                onClick={() => setSelectedArticle(art)}
                className="bg-[#131822] border border-white/[0.08] hover:border-white/[0.18] rounded-xl p-5 flex flex-col justify-between gap-4 transition-colors duration-150 cursor-pointer group"
              >
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[#ff7a49] font-mono bg-[#ff5a1f]/10 px-2 py-0.5 rounded border border-[#ff5a1f]/25">
                      {art.category}
                    </span>
                    <span className="text-slate-500 font-mono">{art.readTime}</span>
                  </div>

                  <h3 className="font-display text-base font-semibold text-slate-100 group-hover:text-[#ff7a49] transition-colors leading-snug">
                    {art.title}
                  </h3>

                  <p className="text-xs text-slate-400 leading-relaxed line-clamp-2">
                    {art.excerpt}
                  </p>
                </div>

                <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between text-xs text-slate-400">
                  <span className="font-mono text-[11px] text-slate-500">{art.date}</span>
                  <span className="text-slate-200 font-medium flex items-center gap-1 text-xs group-hover:text-[#ff7a49] transition-colors">
                    <span>Baca catatan</span>
                    <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Interactive Article Reader Modal */}
      {selectedArticle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#131822] border border-white/10 w-full max-w-2xl rounded-xl p-6 sm:p-8 flex flex-col max-h-[85vh] overflow-y-auto shadow-2xl relative">
            <div className="flex items-center justify-between pb-4 border-b border-white/[0.08]">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-mono text-[#ff7a49] bg-[#ff5a1f]/15 px-2.5 py-0.5 rounded border border-[#ff5a1f]/25">
                  {selectedArticle.category}
                </span>
                <span className="text-xs text-slate-400 font-mono">
                  {selectedArticle.readTime}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedArticle(null)}
                aria-label="Tutup artikel"
                className="w-8 h-8 rounded-lg bg-[#1a2130] hover:bg-[#232d40] flex items-center justify-center text-slate-300 hover:text-white transition-colors"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            <div className="mt-5 flex flex-col gap-4">
              <h1 className="font-display text-xl sm:text-2xl font-semibold text-slate-100 tracking-tight leading-snug">
                {selectedArticle.title}
              </h1>

              <div className="flex items-center gap-2 text-xs text-slate-500 font-mono pb-2 border-b border-white/[0.06]">
                <span>Terbit: {selectedArticle.date}</span>
                <span>·</span>
                <span>#{selectedArticle.tag}</span>
              </div>

              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed font-medium border-l-2 border-[#ff5a1f] pl-4 py-1">
                &ldquo;{selectedArticle.excerpt}&rdquo;
              </p>

              <div className="text-xs sm:text-sm text-slate-300 leading-relaxed whitespace-pre-line pt-2">
                {selectedArticle.content || selectedArticle.excerpt}
              </div>
            </div>

            <div className="mt-8 pt-4 border-t border-white/[0.08] flex items-center justify-between">
              <span className="text-[11px] text-slate-500 font-mono">
                Arsip Jurnal Wortelemes
              </span>
              <button
                type="button"
                onClick={() => setSelectedArticle(null)}
                className="text-xs font-semibold px-4 py-2 rounded-lg bg-[#ff5a1f] hover:bg-[#ff703d] text-[#0b0e14] transition-colors"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </RevealBlock>
  );
};
