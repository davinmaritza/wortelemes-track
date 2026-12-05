'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { CollectionItem, Series, CollectorProfile } from '@/types/diecast';
import { getStoredCollections, saveStoredCollections } from '@/lib/storage/collectionStorage';
import { getStoredProfile, defaultProfile } from '@/lib/storage/profileStorage';
import { DiecastCard } from '@/components/diecast/DiecastCard';
import { SeriesSection } from '@/components/diecast/SeriesSection';
import { DiscoverView } from '@/components/diecast/DiscoverView';
import { CarDetailView } from '@/components/diecast/CarDetailView';
import { CollectorJournalView } from '@/components/news/CollectorJournalView';
import { CollectorProfileView } from '@/components/profile/CollectorProfileView';
import { BottomTabBar, AppNavTab } from '@/components/navigation/BottomTabBar';
import { WortelemesLogo } from '@/components/ui/WortelemesLogo';
import { RevealBlock, StaggerCard } from '@/components/ui/MotionPrimitives';
import { formatRupiah } from '@/lib/format';
import { subscribeToCatalogRealtime } from '@/lib/realtime';
import {
  Search,
  Flame,
  LayoutGrid,
  List,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  Newspaper,
  User,
  Shield,
  Plus,
} from 'lucide-react';

export default function Home() {
  const [currentNav, setCurrentNav] = useState<AppNavTab>('garage');
  const [garageSubTab, setGarageSubTab] = useState<'Vehicles' | 'Series' | 'Lists'>('Vehicles');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSort, setSelectedSort] = useState<'newest' | 'price-asc' | 'price-desc' | 'name-asc'>('newest');
  const [selectedTier, setSelectedTier] = useState<string>('all');
  const [filterForSaleOnly, setFilterForSaleOnly] = useState(false);

  const [selectedCar, setSelectedCar] = useState<CollectionItem | null>(null);
  const [collections, setCollections] = useState<CollectionItem[]>([]);
  const [profile, setProfile] = useState<CollectorProfile>(defaultProfile);
  const seriesList: Series[] = React.useMemo(() => {
    const map = new Map<string, Series>();
    collections.forEach((item) => {
      if (item.series) map.set(item.series.id, item.series);
    });
    return Array.from(map.values());
  }, [collections]);
  const collectionsRef = React.useRef<CollectionItem[]>([]);
  const openedFromGrid = React.useRef(false);

  const syncDetailFromUrl = React.useCallback(() => {
    const carId = new URLSearchParams(window.location.search).get('car');
    setSelectedCar(carId ? collectionsRef.current.find((c) => c.id === carId) ?? null : null);
  }, []);

  React.useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      const initialData = getStoredCollections();
      collectionsRef.current = initialData;
      setCollections(initialData);
      syncDetailFromUrl();
    });

    const handleUpdate = (e: Event) => {
      const customEvent = e as CustomEvent<CollectionItem[]>;
      if (customEvent.detail) {
        collectionsRef.current = customEvent.detail;
        setCollections(customEvent.detail);
      }
    };
    window.addEventListener('diecast-inventory-updated', handleUpdate);
    window.addEventListener('popstate', syncDetailFromUrl);
    return () => {
      active = false;
      window.removeEventListener('diecast-inventory-updated', handleUpdate);
      window.removeEventListener('popstate', syncDetailFromUrl);
    };
  }, [syncDetailFromUrl]);

  React.useEffect(() => {
    collectionsRef.current = collections;
  }, [collections]);

  React.useEffect(() => subscribeToCatalogRealtime(), []);

  React.useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) setProfile(getStoredProfile());
    });
    const handleProfileUpdate = (e: Event) => {
      const customEvent = e as CustomEvent<CollectorProfile>;
      setProfile(customEvent.detail ?? getStoredProfile());
    };
    window.addEventListener('collector-profile-updated', handleProfileUpdate);
    return () => {
      active = false;
      window.removeEventListener('collector-profile-updated', handleProfileUpdate);
    };
  }, []);

  const openCar = (item: CollectionItem) => {
    const url = new URL(window.location.href);
    url.searchParams.set('car', item.id);
    window.history.pushState({ wortelemesCarId: item.id }, '', url.toString());
    openedFromGrid.current = true;
    setSelectedCar(item);
  };

  const closeCar = () => {
    const historyState = window.history.state as { wortelemesCarId?: string } | null;
    if (openedFromGrid.current && historyState?.wortelemesCarId) {
      openedFromGrid.current = false;
      window.history.back();
      return;
    }
    const url = new URL(window.location.href);
    url.searchParams.delete('car');
    window.history.replaceState({}, '', url.toString());
    setSelectedCar(null);
  };

  const filteredItems = collections.filter((item) => {
    const seriesName =
      item.series?.name ?? seriesList.find((s) => s.id === item.series_id)?.name ?? '';
    const matchesSearch = [item.name, item.color, item.tier_badge, item.casting_code, seriesName]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
      .includes(searchQuery.toLowerCase());

    const matchesTier =
      selectedTier === 'all' ||
      item.tier_badge?.toLowerCase().includes(selectedTier.toLowerCase());

    if (!matchesSearch || !matchesTier) return false;
    if (filterForSaleOnly && !item.is_for_sale) return false;
    if (garageSubTab === 'Lists' && !item.is_favorite) return false;
    return true;
  });

  const sortedItems = [...filteredItems].sort((a, b) => {
    if (selectedSort === 'price-asc') return a.sell_price - b.sell_price;
    if (selectedSort === 'price-desc') return b.sell_price - a.sell_price;
    if (selectedSort === 'name-asc') return a.name.localeCompare(b.name);
    return b.release_year - a.release_year;
  });

  const [currentPage, setCurrentPage] = useState<number>(1);
  const [itemsPerPage, setItemsPerPage] = useState<number>(15);

  const totalPages = Math.max(1, Math.ceil(sortedItems.length / itemsPerPage));
  const validCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (validCurrentPage - 1) * itemsPerPage;
  const paginatedItems = sortedItems.slice(startIndex, startIndex + itemsPerPage);

  const handleUpdateQty = (id: string, delta: number) => {
    setCollections((prev) => {
      const updated = prev.map((c) =>
        c.id === id ? { ...c, qty: Math.max(0, c.qty + delta) } : c
      );
      saveStoredCollections(updated);
      return updated;
    });
  };

  const handleToggleFavorite = (id: string) => {
    setCollections((prev) => {
      const updated = prev.map((c) =>
        c.id === id ? { ...c, is_favorite: !c.is_favorite } : c
      );
      saveStoredCollections(updated);
      return updated;
    });
  };

  if (selectedCar) {
    return (
      <CarDetailView
        car={selectedCar}
        isAdmin={false}
        onBack={closeCar}
        onToggleFavorite={handleToggleFavorite}
        onUpdateQty={handleUpdateQty}
      />
    );
  }

  const navItems: {
    key: AppNavTab;
    label: string;
    icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  }[] = [
    { key: 'garage', label: 'Garage', icon: Flame },
    { key: 'discover', label: 'Discover', icon: Compass },
    { key: 'news', label: 'Schedule & Journal', icon: Newspaper },
    { key: 'profile', label: 'Curator', icon: User },
  ];

  const totalUnits = collections.reduce((sum, item) => sum + (item.qty || 1), 0);
  const rlcCount = collections.filter((c) => c.tier_badge?.toUpperCase().includes('RLC')).length;
  const sthCount = collections.filter(
    (c) =>
      c.tier_badge?.toUpperCase().includes('TREASURE') ||
      c.tier_badge?.toUpperCase().includes('STH')
  ).length;
  const forSaleCount = collections.filter((c) => c.is_for_sale).length;
  const totalCatalogValue = collections
    .filter((c) => c.is_for_sale)
    .reduce((sum, item) => sum + item.sell_price * (item.qty || 1), 0);

  const heroBanner = profile.bannerUrl?.trim() || '';
  const heroHeadline = profile.bannerHeadline?.trim() || 'Wortelemes Collections';
  const heroTagline =
    profile.bannerTagline?.trim() ||
    '1:64 diecasts, market values for available vehicles, and series progress on one shelf.';
  const heroInk = heroBanner ? 'text-white' : 'text-[#0b0e14]';
  const heroMuted = heroBanner ? 'text-white/75' : 'text-[#0b0e14]/75';

  return (
    <main className="min-h-[100dvh] bg-[#0b0e14] text-[#f1f5f9] flex flex-col items-center pb-24 md:pb-16 selection:bg-[#ff5a1f]/30">
      {/* DESKTOP TOP NAVIGATION BAR (Single line, <= 64px height) */}
      <header className="hidden md:flex w-full justify-center border-b border-white/[0.08] bg-[#0b0e14]/95 backdrop-blur-md sticky top-0 z-30 h-16">
        <div className="w-full max-w-7xl px-8 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <div className="flex items-center gap-2.5">
              <WortelemesLogo className="w-7 h-7" size={28} />
              <span className="font-motorsport italic font-extrabold text-lg tracking-wide text-white uppercase leading-[1.1] pb-0.5">
                Wortelemes
              </span>
            </div>

            <nav aria-label="Main navigation" className="flex items-center gap-1">
              {navItems.map((nav) => {
                const Icon = nav.icon;
                const active = currentNav === nav.key;
                return (
                  <button
                    key={nav.key}
                    type="button"
                    onClick={() => setCurrentNav(nav.key)}
                    aria-current={active ? 'page' : undefined}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors duration-150 ${
                      active
                        ? 'bg-[#ff5a1f] text-[#0b0e14] font-semibold'
                        : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
                    }`}
                  >
                    <Icon className="w-4 h-4" strokeWidth={1.5} />
                    <span>{nav.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

        </div>
      </header>

      {/* MOBILE BRAND HEADER */}
      <div className="md:hidden w-full px-4 py-3 border-b border-white/[0.08] bg-[#0b0e14] flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <WortelemesLogo className="w-7 h-7" size={28} />
          <span className="font-motorsport italic font-extrabold text-base tracking-wide text-white uppercase leading-[1.1] pb-0.5">
            Wortelemes
          </span>
        </div>
        <Link
          href="/admin"
          className="text-xs font-medium text-slate-200 hover:text-white bg-[#131822] border border-white/[0.1] px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors"
        >
          <Shield className="w-3.5 h-3.5 text-[#ff5a1f]" strokeWidth={1.5} />
          <span>Admin</span>
        </Link>
      </div>

      {/* GARAGE HERO BANNER (Motorsport Orange Header + Racing Curb Strip) */}
      {currentNav === 'garage' && (
        <RevealBlock className="w-full">
          <section className={`relative w-full ${heroBanner ? 'bg-[#0b0e14]' : 'bg-[#ff5a1f]'}`}>
            {heroBanner && (
              <Image
                src={heroBanner}
                alt=""
                fill
                priority
                sizes="100vw"
                className="object-cover"
                unoptimized
              />
            )}
            {heroBanner && (
              <div className="absolute inset-0 bg-gradient-to-r from-[#0b0e14]/90 via-[#0b0e14]/65 to-[#0b0e14]/35" />
            )}
            <div className="relative w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
                <div>
                  <h1
                    className={`font-motorsport italic font-extrabold text-3xl sm:text-5xl tracking-tight ${heroInk} uppercase leading-[1.08] pb-1`}
                  >
                    {heroHeadline}
                  </h1>
                  <p className={`text-xs sm:text-sm ${heroMuted} font-medium mt-1 max-w-md`}>
                    {heroTagline}
                  </p>
                </div>

                <div className="flex flex-wrap items-end gap-6 sm:gap-8">
                  <div>
                    <span className={`text-[11px] font-mono uppercase tracking-wider ${heroMuted} block`}>
                      Vehicles
                    </span>
                    <span className={`font-display text-xl sm:text-2xl font-bold ${heroInk} tabular-nums`}>
                      {totalUnits}
                    </span>
                  </div>
                  <div>
                    <span className={`text-[11px] font-mono uppercase tracking-wider ${heroMuted} block`}>
                      RLC
                    </span>
                    <span className={`font-display text-xl sm:text-2xl font-bold ${heroInk} tabular-nums`}>
                      {rlcCount}
                    </span>
                  </div>
                  <div>
                    <span className={`text-[11px] font-mono uppercase tracking-wider ${heroMuted} block`}>
                      STH / TH
                    </span>
                    <span className={`font-display text-xl sm:text-2xl font-bold ${heroInk} tabular-nums`}>
                      {sthCount}
                    </span>
                  </div>
                  <div>
                    <span className={`text-[11px] font-mono uppercase tracking-wider ${heroMuted} block`}>
                      Ready to Order
                    </span>
                    <span className={`font-display text-xl sm:text-2xl font-bold ${heroInk} tabular-nums`}>
                      {forSaleCount}
                    </span>
                  </div>
                  <div>
                    <span className={`text-[11px] font-mono uppercase tracking-wider ${heroMuted} block`}>
                      For-Sale Value
                    </span>
                    <span className={`font-display text-xl sm:text-2xl font-bold ${heroInk} tabular-nums`}>
                      {formatRupiah(totalCatalogValue)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
            <div className="track-curb-strip w-full" aria-hidden="true" />
          </section>
        </RevealBlock>
      )}

      {/* MAIN CONTAINER */}
      <div className="w-full max-w-7xl px-4 sm:px-6 lg:px-8 pt-6 flex flex-col">
        {currentNav === 'discover' ? (
          <DiscoverView
            cars={collections}
            isAdmin={false}
            onSelectCar={openCar}
            onUpdateQty={handleUpdateQty}
            onToggleFavorite={handleToggleFavorite}
          />
        ) : currentNav === 'news' ? (
          <CollectorJournalView />
        ) : currentNav === 'profile' ? (
          <CollectorProfileView />
        ) : (
          /* GARASI KATALOG */
          <>
            {/* Search, Filter Dropdowns & Primary Action Bar */}
            <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2.5 mb-4">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" strokeWidth={1.5} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search name, series, casting, or color"
                  className="w-full bg-[#131822] border border-white/[0.08] focus:border-[#ff5a1f]/60 rounded-lg pl-10 pr-4 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none transition-colors"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <select
                    value={selectedTier}
                    onChange={(e) => setSelectedTier(e.target.value)}
                    aria-label="Filter by category"
                    className="appearance-none bg-[#131822] border border-white/[0.08] hover:border-white/[0.18] rounded-lg pl-3 pr-8 py-2 text-xs text-slate-200 focus:outline-none cursor-pointer font-medium"
                  >
                    <option value="all">All types</option>
                    <option value="RLC">Red Line Club (RLC)</option>
                    <option value="Silver Series">Silver Series</option>
                    <option value="Mainline">Mainline</option>
                    <option value="Super Treasure Hunt">Super Treasure Hunt</option>
                    <option value="Screen Time">Screen Time</option>
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.5} />
                </div>

                <div className="relative">
                  <select
                    value={selectedSort}
                    onChange={(e) => setSelectedSort(e.target.value as typeof selectedSort)}
                    aria-label="Sort collection"
                    className="appearance-none bg-[#131822] border border-white/[0.08] hover:border-white/[0.18] rounded-lg pl-3 pr-8 py-2 text-xs text-slate-200 focus:outline-none cursor-pointer font-medium"
                  >
                    <option value="newest">Newest</option>
                    <option value="price-asc">Lowest price</option>
                    <option value="price-desc">Highest price</option>
                    <option value="name-asc">Name (A-Z)</option>
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.5} />
                </div>

                <button
                  type="button"
                  onClick={() => setFilterForSaleOnly(!filterForSaleOnly)}
                  className={`px-3 py-2 rounded-lg text-xs font-medium transition-colors border whitespace-nowrap ${
                    filterForSaleOnly
                      ? 'bg-emerald-950/80 text-emerald-300 border-emerald-700/40'
                      : 'bg-[#131822] text-slate-300 hover:text-white border-white/[0.08]'
                  }`}
                >
                  {filterForSaleOnly ? 'For sale only' : 'For sale'}
                </button>

                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#ff5a1f] hover:bg-[#ff703d] active:scale-[0.98] text-[#0b0e14] font-semibold text-xs transition-colors whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" strokeWidth={2} />
                  <span>Manage vehicles</span>
                </Link>
              </div>
            </div>

            {/* Sub-Tabs & View Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-3 border-b border-white/[0.06]">
              <div className="flex items-center gap-1.5">
                {(
                  [
                    { key: 'Vehicles', label: 'Collection' },
                    { key: 'Series', label: 'Series progress' },
                    { key: 'Lists', label: 'Favorites' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setGarageSubTab(tab.key)}
                    className={`px-3.5 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                      garageSubTab === tab.key
                        ? 'bg-[#1a2130] text-white border-white/20'
                        : 'bg-transparent text-slate-400 hover:text-slate-200 border-transparent'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2.5">
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="text-xs text-[#ff7a49] hover:underline"
                  >
                    Reset search
                  </button>
                )}

                <span className="text-xs font-mono text-slate-400 tabular-nums">
                  {sortedItems.length} vehicles
                </span>

                {garageSubTab !== 'Series' && (
                  <div className="flex items-center gap-2">
                    {sortedItems.length > 0 && (
                      <div className="flex items-center gap-1.5 bg-[#131822] px-2.5 py-1 rounded-lg border border-white/[0.08]">
                        <span className="text-[11px] font-mono text-slate-500">Per page</span>
                        <select
                          value={itemsPerPage}
                          onChange={(e) => setItemsPerPage(Number(e.target.value))}
                          aria-label="Vehicles per page"
                          className="bg-transparent text-slate-100 font-mono text-xs focus:outline-none cursor-pointer"
                        >
                          <option value={10} className="bg-[#131822] text-white">10</option>
                          <option value={15} className="bg-[#131822] text-white">15</option>
                          <option value={25} className="bg-[#131822] text-white">25</option>
                          <option value={50} className="bg-[#131822] text-white">50</option>
                        </select>
                      </div>
                    )}

                    <div className="flex items-center bg-[#131822] p-0.5 rounded-lg border border-white/[0.08]">
                      <button
                        type="button"
                        onClick={() => setViewMode('grid')}
                        aria-label="Grid view"
                        className={`p-1.5 rounded-md transition-colors ${
                          viewMode === 'grid'
                            ? 'bg-[#1a2130] text-white'
                            : 'text-slate-500 hover:text-slate-300'
                        }`}
                      >
                        <LayoutGrid className="w-3.5 h-3.5" strokeWidth={1.5} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewMode('list')}
                        aria-label="List view"
                        className={`p-1.5 rounded-md transition-colors ${
                          viewMode === 'list'
                            ? 'bg-[#1a2130] text-white'
                            : 'text-slate-500 hover:text-slate-300'
                        }`}
                      >
                        <List className="w-3.5 h-3.5" strokeWidth={1.5} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* SUB-TAB DISPLAY */}
            {garageSubTab === 'Series' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {seriesList.map((series, idx) => {
                  const seriesItems = collections.filter((i) => i.series_id === series.id);
                  const isOddLastCard =
                    seriesList.length % 2 === 1 && idx === seriesList.length - 1;
                  return (
                    <StaggerCard
                      key={series.id}
                      index={idx}
                      className={isOddLastCard ? 'md:col-span-2 lg:col-span-1' : ''}
                    >
                      <SeriesSection
                        series={series}
                        items={seriesItems}
                        isAdmin={false}
                        onSelectCar={openCar}
                        onUpdateQty={handleUpdateQty}
                        onToggleFavorite={handleToggleFavorite}
                      />
                    </StaggerCard>
                  );
                })}
              </div>
            ) : (
              <div>
                {sortedItems.length === 0 ? (
                  <div className="py-20 text-center text-slate-500 flex flex-col items-center gap-2.5 bg-[#131822] rounded-xl border border-white/[0.08]">
                    <LayoutGrid className="w-8 h-8 text-slate-600" strokeWidth={1.5} />
                    <p className="text-xs text-slate-400">No vehicles match the filters</p>
                  </div>
                ) : (
                  <>
                    <div
                      className={
                        viewMode === 'grid'
                          ? 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3'
                          : 'flex flex-col gap-2'
                      }
                    >
                      {paginatedItems.map((item, idx) => (
                        <StaggerCard
                          key={item.id}
                          index={idx}
                        >
                          <DiecastCard
                            item={item}
                            isAdmin={false}
                            viewMode={viewMode}
                            onUpdateQty={handleUpdateQty}
                            onToggleFavorite={handleToggleFavorite}
                            onOpenDetail={openCar}
                          />
                        </StaggerCard>
                      ))}
                    </div>

                    {totalPages > 1 && (
                      <div className="mt-8 pt-4 border-t border-white/[0.06] flex flex-col sm:flex-row items-center justify-between gap-3">
                        <span className="text-xs font-mono text-slate-400 tabular-nums">
                          Showing {startIndex + 1}-{Math.min(startIndex + itemsPerPage, sortedItems.length)} of {sortedItems.length} vehicles
                        </span>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                            disabled={validCurrentPage === 1}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#131822] hover:bg-[#1a2130] text-slate-300 hover:text-white border border-white/[0.08] disabled:opacity-30 disabled:pointer-events-none transition-colors"
                          >
                            <ChevronLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
                            <span>Previous</span>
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
                            <span>Next</span>
                            <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* Persistent Bottom Tab Bar */}
      <BottomTabBar activeTab={currentNav} onChangeTab={(tab) => setCurrentNav(tab)} />
    </main>
  );
}
