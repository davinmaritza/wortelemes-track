'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Package,
  Truck,
  MessageCircle,
  HelpCircle,
  Award,
  Shield,
  Settings,
  ArrowUpRight,
} from 'lucide-react';
import { CollectorProfile } from '@/types/diecast';
import { getStoredProfile, defaultProfile } from '@/lib/storage/profileStorage';
import { buildWhatsAppOrderUrl } from '@/lib/format';
import { RevealBlock } from '@/components/ui/MotionPrimitives';

const InstagramIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
  </svg>
);

export const CollectorProfileView: React.FC = () => {
  const [profile, setProfile] = useState<CollectorProfile>(defaultProfile);
  const [waNotice, setWaNotice] = useState(false);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) setProfile(getStoredProfile());
    });

    const handleProfileUpdate = (e: Event) => {
      const customEvent = e as CustomEvent<CollectorProfile>;
      if (customEvent.detail) {
        setProfile(customEvent.detail);
      } else {
        setProfile(getStoredProfile());
      }
    };

    window.addEventListener('collector-profile-updated', handleProfileUpdate);
    return () => {
      active = false;
      window.removeEventListener('collector-profile-updated', handleProfileUpdate);
    };
  }, []);

  const handleWhatsAppChat = () => {
    const url = buildWhatsAppOrderUrl(`Halo ${profile.garageName}, mau tanya seputar koleksi diecast garasi.`);
    if (!url) {
      setWaNotice(true);
      setTimeout(() => setWaNotice(false), 3000);
      return;
    }
    window.open(url, '_blank');
  };

  const renderPillarIcon = (iconName: string) => {
    switch (iconName) {
      case 'award':
        return <Award className="w-4 h-4 text-[#ff5a1f]" strokeWidth={1.5} />;
      case 'package':
        return <Package className="w-4 h-4 text-[#ff5a1f]" strokeWidth={1.5} />;
      case 'truck':
        return <Truck className="w-4 h-4 text-[#ff5a1f]" strokeWidth={1.5} />;
      case 'shield':
      default:
        return <Shield className="w-4 h-4 text-[#ff5a1f]" strokeWidth={1.5} />;
    }
  };

  return (
    <RevealBlock className="flex flex-col gap-6 pb-20 w-full max-w-4xl mx-auto">
      {/* 1. Curator Identity Banner */}
      <section className="bg-[#131822] border border-white/[0.08] rounded-xl p-6 sm:p-7 flex flex-col md:flex-row items-center md:items-start gap-6">
        <div className="relative w-20 h-20 rounded-xl bg-[#1a2130] border border-white/10 overflow-hidden shrink-0 p-1">
          <div className="relative w-full h-full rounded-lg overflow-hidden bg-[#0b0e14]">
            <Image
              src={profile.avatarUrl || '/logo.png'}
              alt={profile.garageName}
              fill
              className="object-cover"
              unoptimized
            />
          </div>
        </div>

        <div className="flex flex-col items-center md:items-start text-center md:text-left gap-2 flex-1">
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5">
            <h1 className="font-display text-xl sm:text-2xl font-semibold text-slate-100 tracking-tight">
              {profile.garageName}
            </h1>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-emerald-950/80 text-emerald-300 border border-emerald-700/40">
              {profile.collectorBadge}
            </span>
          </div>

          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-xl">
            {profile.bio}
          </p>

          <div className="pt-2 flex flex-wrap items-center justify-center md:justify-start gap-2.5">
            {profile.isWhatsAppOrderEnabled ? (
              <button
                type="button"
                onClick={handleWhatsAppChat}
                className="inline-flex items-center gap-2 bg-[#ff5a1f] hover:bg-[#ff703d] text-[#0b0e14] font-semibold text-xs px-3.5 py-2 rounded-lg transition-colors active:scale-[0.98]"
              >
                <MessageCircle className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span>Tanya via WhatsApp</span>
              </button>
            ) : (
              <div className="inline-flex items-center gap-2 bg-white/[0.04] text-slate-400 font-medium text-xs px-3 py-1.5 rounded-lg border border-white/[0.08]">
                <span>Pemesanan nonaktif (display koleksi)</span>
              </div>
            )}

            {profile.instagramHandle && (
              <a
                href={`https://instagram.com/${profile.instagramHandle.replace('@', '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-white bg-[#1a2130] hover:bg-[#222b3e] border border-white/[0.08] px-3 py-1.5 rounded-lg transition-colors font-medium"
              >
                <InstagramIcon className="w-3.5 h-3.5 text-slate-400" />
                <span>{profile.instagramHandle}</span>
                <ArrowUpRight className="w-3 h-3 text-slate-500" strokeWidth={1.5} />
              </a>
            )}

            <span className="text-xs font-mono text-slate-400 bg-white/[0.03] border border-white/[0.06] px-3 py-1.5 rounded-lg">
              {profile.location}
            </span>

            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 text-xs text-[#ff7a49] hover:text-white bg-[#ff5a1f]/10 hover:bg-[#ff5a1f]/20 border border-[#ff5a1f]/25 px-3 py-1.5 rounded-lg transition-colors font-medium"
            >
              <Settings className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>Brankas Admin</span>
            </Link>
          </div>

          {waNotice && (
            <p className="text-xs text-[#ff7a49] font-mono mt-1">
              Nomor kontak WhatsApp belum diatur di menu Admin
            </p>
          )}
        </div>
      </section>

      {/* 2. Trust Pillars (Asymmetric 2-col or 3-col based on data length) */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {profile.pillars.map((pillar, idx) => (
          <div
            key={pillar.id || idx}
            className="bg-[#131822] border border-white/[0.08] rounded-xl p-4 flex flex-col gap-2"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-[#1a2130] border border-white/[0.08] flex items-center justify-center shrink-0">
                {renderPillarIcon(pillar.icon)}
              </div>
              <h3 className="font-display text-xs font-semibold text-slate-100">
                {pillar.title}
              </h3>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              {pillar.description}
            </p>
          </div>
        ))}
      </section>

      {/* 3. Collector FAQs */}
      <section className="bg-[#131822] border border-white/[0.08] rounded-xl p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex items-center justify-between pb-3 border-b border-white/[0.06]">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-[#ff5a1f]" strokeWidth={1.5} />
            <h2 className="text-sm text-slate-100 font-semibold">
              Pertanyaan umum & info koleksi
            </h2>
          </div>

          <Link
            href="/admin"
            className="text-xs text-slate-400 hover:text-white font-medium transition-colors flex items-center gap-1"
          >
            <Settings className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.5} />
            <span className="hidden sm:inline">Edit di Admin</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {profile.faqs.map((faq, index) => (
            <div
              key={faq.id || index}
              className="bg-[#181f2c] border border-white/[0.06] rounded-xl p-4 flex flex-col gap-1.5"
            >
              <h3 className="text-xs font-semibold text-slate-100 leading-snug">
                {faq.q}
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                {faq.a}
              </p>
            </div>
          ))}
        </div>
      </section>
    </RevealBlock>
  );
};
