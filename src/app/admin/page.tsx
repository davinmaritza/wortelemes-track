'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { CollectionItem, Series, ArticleItem, UpcomingDropItem, MarketPriceSnapshot } from '@/types/diecast';
import { formatRupiah } from '@/lib/format';
import { syncMarketPricesFromCloud } from '@/lib/storage/marketPriceStorage';
import { subscribeToCatalogRealtime } from '@/lib/realtime';
import { PortfolioSummary } from '@/components/admin/PortfolioSummary';
import { DiecastFormModal } from '@/components/admin/DiecastFormModal';
import { QuickPriceEditModal } from '@/components/admin/QuickPriceEditModal';
import { ArticleFormModal } from '@/components/admin/ArticleFormModal';
import { DropFormModal } from '@/components/admin/DropFormModal';
import { ProfileEditor } from '@/components/admin/ProfileEditor';
import { WortelemesLogo } from '@/components/ui/WortelemesLogo';
import {
  getStoredCollections,
  saveStoredCollections,
  resetStoredCollections,
} from '@/lib/storage/collectionStorage';
import {
  getStoredArticles,
  saveStoredArticles,
  getStoredDrops,
  saveStoredDrops,
  resetStoredNews,
} from '@/lib/storage/newsStorage';
import {
  isWhatsAppOrderActive,
  setWhatsAppOrderActive,
} from '@/lib/storage/profileStorage';
import {
  Lock,
  Unlock,
  Plus,
  Trash2,
  Edit3,
  Search,
  ChevronLeft,
  ChevronRight,
  DollarSign,
  Package,
  ExternalLink,
  CheckSquare,
  Square,
  RotateCcw,
  Newspaper,
  Calendar,
  Clock,
  FileText,
  User,
} from 'lucide-react';

type SaleStatus = NonNullable<CollectionItem['sale_status']>;

// NFS → For Sale → Sold → NFS
const nextSaleStatus = (current?: CollectionItem['sale_status']): SaleStatus =>
  current === 'For Sale' ? 'Sold' : current === 'Sold' ? 'NFS' : 'For Sale';

export default function AdminPage() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);

  // Tab State: 'inventory' | 'journal' | 'profile'
  const [activeAdminTab, setActiveAdminTab] = useState<'inventory' | 'journal' | 'market' | 'profile'>('inventory');

  // Data Collections with Local Persistence
  const [collections, setCollections] = useState<CollectionItem[]>([]);
  const seriesList: Series[] = React.useMemo(() => {
    const map = new Map<string, Series>();
    collections.forEach((item) => {
      if (item.series) map.set(item.series.id, item.series);
    });
    return Array.from(map.values());
  }, [collections]);
  const [searchQuery, setSearchQuery] = useState('');
  const [tierFilter, setTierFilter] = useState<string>('all');

  // Multi-Selection State for Select All / Bulk Delete
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Table Pagination State
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [itemsPerPage, setItemsPerPage] = useState<number>(15);

  // Diecast Modals State
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingItem, setEditingItem] = useState<CollectionItem | null>(null);
  const [priceEditingItem, setPriceEditingItem] = useState<CollectionItem | null>(null);

  // News Journal & Drop Calendar State
  const [articles, setArticles] = useState<ArticleItem[]>([]);
  const [drops, setDrops] = useState<UpcomingDropItem[]>([]);
  const [marketPrices, setMarketPrices] = useState<MarketPriceSnapshot[]>([]);
  const [marketCasting, setMarketCasting] = useState('');
  const [marketSource, setMarketSource] = useState('');
  const [marketPrice, setMarketPrice] = useState('');
  const [marketNote, setMarketNote] = useState('');
  const [showArticleModal, setShowArticleModal] = useState(false);
  const [editingArticle, setEditingArticle] = useState<ArticleItem | null>(null);
  const [showDropModal, setShowDropModal] = useState(false);
  const [editingDrop, setEditingDrop] = useState<UpcomingDropItem | null>(null);

  // WhatsApp Ordering Feature Toggle State
  const [isWaOrderActive, setIsWaOrderActive] = useState(false);

  // Primary data source: API/Supabase. localStorage is only a cache fallback.
  const [dataSource, setDataSource] = useState<'cloud' | 'local'>('local');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    // Read the external store after the effect body to avoid a cascading render.
    queueMicrotask(() => {
      if (active) setIsWaOrderActive(isWhatsAppOrderActive());
    });

    const load = async () => {
      try {
        const [inventoryRes, newsRes] = await Promise.all([
          fetch('/api/inventory', { cache: 'no-store' }),
          fetch('/api/news', { cache: 'no-store' }),
        ]);
        if (!inventoryRes.ok || !newsRes.ok) throw new Error('API unavailable');

        const inventory = await inventoryRes.json();
        const news = await newsRes.json();
        if (inventory.source === 'supabase' && news.source === 'supabase' && active) {
          setCollections(inventory.data || []);
          setArticles(news.articles || []);
          setDrops(news.drops || []);
          setDataSource('cloud');
          setIsLoading(false);
          return;
        }
      } catch {
        // API unavailable or unconfigured — use cached data on this device.
      }

      if (!active) return;
      setCollections(getStoredCollections());
      setArticles(getStoredArticles());
      setDrops(getStoredDrops());
      setDataSource('local');
      setIsLoading(false);
    };

    void load();

    const handleInventoryUpdate = (e: Event) => {
      if (dataSource === 'cloud') return;
      const customEvent = e as CustomEvent<CollectionItem[]>;
      if (customEvent.detail) setCollections(customEvent.detail);
    };
    const handleJournalUpdate = () => {
      if (dataSource === 'cloud') return;
      setArticles(getStoredArticles());
      setDrops(getStoredDrops());
    };
    const handleProfileUpdate = () => setIsWaOrderActive(isWhatsAppOrderActive());

    window.addEventListener('diecast-inventory-updated', handleInventoryUpdate);
    window.addEventListener('journal-data-updated', handleJournalUpdate);
    window.addEventListener('collector-profile-updated', handleProfileUpdate);

    return () => {
      active = false;
      window.removeEventListener('diecast-inventory-updated', handleInventoryUpdate);
      window.removeEventListener('journal-data-updated', handleJournalUpdate);
      window.removeEventListener('collector-profile-updated', handleProfileUpdate);
    };
  }, [dataSource]);

  const postJson = (url: string, body: unknown) =>
    fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }).catch((e) => console.error('Failed to save to server:', e));

  const persistInventory = (items: CollectionItem[], changed: CollectionItem[]) => {
    saveStoredCollections(items);
    if (dataSource === 'cloud') postJson('/api/inventory', changed);
  };

  const persistArticles = (items: ArticleItem[], saved: ArticleItem) => {
    saveStoredArticles(items);
    if (dataSource === 'cloud') postJson('/api/news', { type: 'article', data: saved });
  };

  const persistDrops = (items: UpcomingDropItem[], saved: UpcomingDropItem) => {
    saveStoredDrops(items);
    if (dataSource === 'cloud') postJson('/api/news', { type: 'drop', data: saved });
  };

  const handleToggleWhatsAppOrder = () => {
    const nextState = !isWaOrderActive;
    setWhatsAppOrderActive(nextState);
    setIsWaOrderActive(nextState);
  };

  const refreshMarketPrices = async () => {
    const data = await syncMarketPricesFromCloud();
    setMarketPrices(data);
  };

  const handleAddMarketPrice = async (e: React.FormEvent) => {
    e.preventDefault();
    const price = Number(marketPrice);
    if (!marketCasting.trim() || !marketSource.trim() || !Number.isFinite(price) || price <= 0) return;

    const res = await fetch('/api/market-prices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        casting_code: marketCasting.trim(),
        source: marketSource.trim(),
        price,
        note: marketNote.trim() || undefined,
      }),
    });
    if (!res.ok) return;

    setMarketCasting('');
    setMarketSource('');
    setMarketPrice('');
    setMarketNote('');
    await refreshMarketPrices();
  };

  const handleDeleteMarketPrice = async (id: string) => {
    const res = await fetch(`/api/market-prices?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (!res.ok) return;
    await refreshMarketPrices();
  };

  React.useEffect(() => {
    let active = true;
    void syncMarketPricesFromCloud().then((data) => {
      if (active) setMarketPrices(data);
    });

    const handleMarketUpdate = (e: Event) => {
      const detail = (e as CustomEvent<MarketPriceSnapshot[]>).detail;
      if (active && Array.isArray(detail)) setMarketPrices(detail);
    };
    window.addEventListener('market-prices-updated', handleMarketUpdate);

    return () => {
      active = false;
      window.removeEventListener('market-prices-updated', handleMarketUpdate);
    };
  }, []);

  React.useEffect(() => subscribeToCatalogRealtime(), []);

  React.useEffect(() => {
    let active = true;
    fetch('/api/auth', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : { authenticated: false }))
      .then((data) => {
        if (!active) return;
        setIsAuthenticated(Boolean(data.authenticated));
        setAuthChecked(true);
      })
      .catch(() => {
        if (active) setAuthChecked(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleVerifyPin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: pinInput }),
      });
      if (!res.ok) {
        setPinError(true);
        return;
      }
      setIsAuthenticated(true);
      setPinError(false);
      setPinInput('');
    } catch {
      setPinError(true);
    }
  };

  const handleSignOut = async () => {
    try {
      await fetch('/api/auth', { method: 'DELETE' });
    } finally {
      setIsAuthenticated(false);
    }
  };

  const handleSaveItem = (savedItem: CollectionItem) => {
    const exists = collections.some((item) => item.id === savedItem.id);
    const updated = exists
      ? collections.map((item) => (item.id === savedItem.id ? savedItem : item))
      : [savedItem, ...collections];
    setCollections(updated);
    persistInventory(updated, [savedItem]);
    setEditingItem(null);
  };

  const handleDeleteSingle = (id: string, name: string) => {
    if (confirm(`Delete vehicle "${name}" from the garage?`)) {
      const updated = collections.filter((item) => item.id !== id);
      setCollections(updated);
      setSelectedIds((prev) => prev.filter((item) => item !== id));
      persistInventory(updated, []);
      if (dataSource === 'cloud') {
        fetch(`/api/inventory?id=${encodeURIComponent(id)}`, { method: 'DELETE' }).catch((e) =>
          console.error('Failed to delete vehicle from server:', e)
        );
      }
    }
  };

  const handleToggleForSale = (id: string) => {
    const target = collections.find((item) => item.id === id);
    if (!target) return;
    const sale_status = nextSaleStatus(target.sale_status);
    const changed = { ...target, sale_status, is_for_sale: sale_status === 'For Sale' };
    const updated = collections.map((item) => (item.id === id ? changed : item));
    setCollections(updated);
    persistInventory(updated, [changed]);
  };

  const handleUpdatePrice = (id: string, buyPrice: number, sellPrice: number) => {
    const target = collections.find((item) => item.id === id);
    if (!target) return;
    const changed = { ...target, buy_price: buyPrice, sell_price: sellPrice };
    const updated = collections.map((item) => (item.id === id ? changed : item));
    setCollections(updated);
    persistInventory(updated, [changed]);
  };

  const handleResetToDefault = () => {
    if (confirm('Restore all inventory to the default catalog? Your changes will be lost.')) {
      const def = resetStoredCollections();
      setCollections(def);
      setSelectedIds([]);
      if (dataSource === 'cloud') postJson('/api/inventory', def);
    }
  };

  // Article CRUD Handlers
  const handleSaveArticle = (savedArticle: ArticleItem) => {
    const exists = articles.some((a) => a.id === savedArticle.id);
    const updated = exists
      ? articles.map((a) => (a.id === savedArticle.id ? savedArticle : a))
      : [savedArticle, ...articles];
    setArticles(updated);
    persistArticles(updated, savedArticle);
    setEditingArticle(null);
  };

  const handleDeleteArticle = (id: string, title: string) => {
    if (confirm(`Delete article "${title}"?`)) {
      const updated = articles.filter((a) => a.id !== id);
      setArticles(updated);
      saveStoredArticles(updated);
      if (dataSource === 'cloud') {
        fetch(`/api/news?type=article&id=${encodeURIComponent(id)}`, { method: 'DELETE' }).catch((e) =>
          console.error('Failed to delete article from server:', e)
        );
      }
    }
  };

  // Drop Event CRUD Handlers
  const handleSaveDrop = (savedDrop: UpcomingDropItem) => {
    const exists = drops.some((d) => d.id === savedDrop.id);
    const updated = exists
      ? drops.map((d) => (d.id === savedDrop.id ? savedDrop : d))
      : [savedDrop, ...drops];
    setDrops(updated);
    persistDrops(updated, savedDrop);
    setEditingDrop(null);
  };

  const handleDeleteDrop = (id: string, model: string) => {
    if (confirm(`Delete release schedule "${model}"?`)) {
      const updated = drops.filter((d) => d.id !== id);
      setDrops(updated);
      saveStoredDrops(updated);
      if (dataSource === 'cloud') {
        fetch(`/api/news?type=drop&id=${encodeURIComponent(id)}`, { method: 'DELETE' }).catch((e) =>
          console.error('Failed to delete drop from server:', e)
        );
      }
    }
  };

  const handleResetNewsToDefault = () => {
    if (confirm('Restore articles and release schedules to defaults?')) {
      const def = resetStoredNews();
      setArticles(def.articles);
      setDrops(def.drops);
    }
  };

  // Filter items based on search and tier filter
  const filteredItems = collections.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.tier_badge.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.color.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesTier = tierFilter === 'all' || item.tier_badge === tierFilter;
    return matchesSearch && matchesTier;
  });

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / itemsPerPage));
  const validCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (validCurrentPage - 1) * itemsPerPage;
  const paginatedItems = filteredItems.slice(startIndex, startIndex + itemsPerPage);

  // Checkbox Select All Logic
  const allFilteredSelected =
    filteredItems.length > 0 &&
    filteredItems.every((item) => selectedIds.includes(item.id));

  const handleToggleSelectAll = () => {
    if (allFilteredSelected) {
      // Unselect all currently filtered items
      const filteredIdSet = new Set(filteredItems.map((item) => item.id));
      setSelectedIds((prev) => prev.filter((id) => !filteredIdSet.has(id)));
    } else {
      // Select all currently filtered items
      const newSelected = new Set([...selectedIds, ...filteredItems.map((item) => item.id)]);
      setSelectedIds(Array.from(newSelected));
    }
  };

  const handleToggleRowSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Bulk Delete Action
  const handleBulkDelete = () => {
    if (selectedIds.length === 0) return;
    if (confirm(`Delete ${selectedIds.length} selected vehicles?`)) {
      const removed = collections.filter((item) => selectedIds.includes(item.id));
      const updated = collections.filter((item) => !selectedIds.includes(item.id));
      setCollections(updated);
      setSelectedIds([]);
      persistInventory(updated, []);
      if (dataSource === 'cloud') {
        removed.forEach((item) =>
          fetch(`/api/inventory?id=${encodeURIComponent(item.id)}`, { method: 'DELETE' }).catch((e) =>
            console.error('Failed to delete vehicle from server:', e)
          )
        );
      }
    }
  };

  // Bulk sale status update
  const handleBulkToggleSale = (status: SaleStatus) => {
    if (selectedIds.length === 0) return;
    const changed = collections
      .filter((item) => selectedIds.includes(item.id))
      .map((item) => ({ ...item, sale_status: status, is_for_sale: status === 'For Sale' }));
    const updated = collections.map((item) =>
      selectedIds.includes(item.id)
        ? { ...item, sale_status: status, is_for_sale: status === 'For Sale' }
        : item
    );
    setCollections(updated);
    persistInventory(updated, changed);
  };

  if (!authChecked) {
    return (
      <main className="min-h-[100dvh] bg-[#0b0e14] text-slate-400 flex items-center justify-center font-mono text-xs">
        Checking session…
      </main>
    );
  }

  // Render the PIN form when the session is not authenticated.
  if (!isAuthenticated) {
    return (
      <main className="min-h-[100dvh] bg-[#0b0e14] text-[#f1f5f9] flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-sm bg-[#131822] border border-white/[0.08] rounded-xl p-6 sm:p-8 flex flex-col items-center">
          <div className="flex items-center gap-2.5 mb-5">
            <WortelemesLogo className="w-8 h-8" size={32} />
            <span className="font-motorsport italic font-extrabold text-xl tracking-wide text-white uppercase leading-[1.1] pb-0.5">
              Wortelemes
            </span>
          </div>

          <div className="w-10 h-10 rounded-lg bg-[#ff5a1f]/15 text-[#ff5a1f] border border-[#ff5a1f]/30 flex items-center justify-center mb-3">
            <Lock className="w-5 h-5" strokeWidth={1.5} />
          </div>

          <h1 className="font-display text-xl font-semibold tracking-tight text-slate-100 text-center">
            Garage Admin Vault
          </h1>
          <p className="text-xs text-slate-400 text-center mt-1 mb-6 leading-relaxed">
            Private curator access to manage cost notes, market valuations, and garage inventory
          </p>

          <form onSubmit={handleVerifyPin} className="w-full flex flex-col gap-3">
            <div>
              <label className="text-xs font-medium text-slate-400 block mb-1.5">
                Curator access PIN
              </label>
              <input
                type="password"
                maxLength={8}
                value={pinInput}
                onChange={(e) => {
                  setPinInput(e.target.value);
                  setPinError(false);
                }}
                placeholder="••••"
                className={`w-full bg-[#0b0e14] border ${
                  pinError ? 'border-red-500 ring-2 ring-red-500/20' : 'border-white/[0.08]'
                } rounded-lg px-4 py-2.5 text-center text-white tracking-[0.5em] text-xl font-mono focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5a1f]/70 focus:border-[#ff5a1f]/60 transition-colors`}
                autoFocus
              />
              {pinError && (
                <span className="text-red-400 text-xs text-center block mt-1.5 font-medium">
                  Invalid PIN. Try again.
                </span>
              )}
            </div>

            <button
              type="submit"
              className="w-full mt-2 bg-[#ff5a1f] hover:bg-[#ff703d] active:scale-[0.98] text-[#0b0e14] font-semibold py-2.5 rounded-lg text-xs transition-colors"
            >
              Enter Admin Vault
            </button>

            <Link
              href="/"
              className="text-xs text-slate-500 hover:text-slate-300 text-center mt-2 flex items-center justify-center gap-1 transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
              Back to Public Showroom
            </Link>
          </form>
        </div>
      </main>
    );
  }

  // Render the full admin dashboard after authentication.
  return (
    <main className="min-h-[100dvh] bg-[#0b0e14] text-[#f1f5f9] flex flex-col items-center pb-24">
      {/* Top Admin Header */}
      <header className="w-full max-w-7xl px-4 sm:px-8 h-16 border-b border-white/[0.08] bg-[#0b0e14]/95 backdrop-blur-md sticky top-0 z-30 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <WortelemesLogo className="w-8 h-8" size={32} />
          <span className="font-motorsport italic font-extrabold text-base tracking-wide text-white uppercase leading-[1.1] pb-0.5">
            WORTELEMES
          </span>
          <span className="text-[10px] font-mono uppercase bg-white/[0.04] text-slate-400 border border-white/[0.08] px-2.5 py-1 rounded-md">
            CURATOR SPACE
          </span>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {activeAdminTab === 'inventory' ? (
            <>
              <button
                onClick={() => {
                  setEditingItem(null);
                  setShowFormModal(true);
                }}
                className="flex items-center gap-1.5 bg-[#ff5a1f] hover:bg-[#ff703d] text-[#0b0e14] font-semibold text-xs px-3.5 py-2 rounded-lg active:scale-[0.98] transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Vehicle</span>
              </button>

              <button
                onClick={handleResetToDefault}
                className="hidden md:flex items-center gap-1 text-xs text-slate-400 hover:text-white bg-white/[0.04] border border-white/[0.08] px-2.5 py-2 rounded-xl transition-colors font-medium"
                title="Restore default catalog"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Catalog</span>
              </button>
            </>
          ) : activeAdminTab === 'journal' ? (
            <>
              <button
                onClick={() => {
                  setEditingArticle(null);
                  setShowArticleModal(true);
                }}
                className="flex items-center gap-1.5 bg-[#ff5a1f] hover:bg-[#ff703d] text-[#0b0e14] font-semibold text-xs px-3.5 py-2 rounded-lg active:scale-[0.98] transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Article</span>
              </button>

              <button
                onClick={() => {
                  setEditingDrop(null);
                  setShowDropModal(true);
                }}
                className="flex items-center gap-1.5 bg-white/[0.06] hover:bg-white/[0.1] text-slate-200 border border-white/10 font-semibold text-xs px-3 py-2 rounded-xl active:scale-95 transition-all"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Add Schedule</span>
              </button>

              <button
                onClick={handleResetNewsToDefault}
                className="hidden md:flex items-center gap-1 text-xs text-slate-400 hover:text-white bg-white/[0.04] border border-white/[0.08] px-2.5 py-2 rounded-xl transition-colors font-medium"
                title="Restore default news"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset News</span>
              </button>
            </>
          ) : activeAdminTab === 'market' ? (
            <span className="text-xs text-slate-400 font-mono hidden sm:inline">
              {marketPrices.length} saved price references
            </span>
          ) : (
            <Link
              href="/#profile"
              className="flex items-center gap-1 text-xs text-slate-300 hover:text-white bg-white/[0.06] border border-white/10 px-3 py-2 rounded-xl transition-colors font-semibold"
            >
              <User className="w-3.5 h-3.5" />
              <span>View Profile</span>
            </Link>
          )}

          <Link
            href="/"
            className="flex items-center gap-1 text-xs text-slate-300 hover:text-white bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] px-3 py-2 rounded-xl transition-colors font-medium"
          >
            <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
            <span className="hidden sm:inline">Showroom</span>
          </Link>

          <button
            onClick={handleSignOut}
            className="flex items-center gap-1 text-xs text-slate-400 hover:text-red-400 bg-white/[0.02] hover:bg-red-950/20 border border-white/[0.06] hover:border-red-900/30 px-3 py-2 rounded-xl transition-colors font-medium"
          >
            <Unlock className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </header>

      {/* Main Admin Content Container */}
      <div className="w-full max-w-7xl px-4 sm:px-8 pt-6 flex flex-col gap-6">
        {/* Navigation Tabs */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-white/[0.06] pb-3 gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setActiveAdminTab('inventory')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                activeAdminTab === 'inventory'
                  ? 'bg-[#ff5a1f] text-[#0b0e14] font-semibold'
                  : 'bg-[#12131a] text-slate-400 hover:text-white border border-white/[0.06]'
              }`}
            >
              <Package className="w-3.5 h-3.5" />
              <span>Collection & Stock</span>
              <span className="text-[10px] bg-black/20 px-1.5 py-0.5 rounded font-mono">
                {collections.length}
              </span>
            </button>

            <button
              onClick={() => setActiveAdminTab('journal')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                activeAdminTab === 'journal'
                  ? 'bg-[#ff5a1f] text-[#0b0e14] font-semibold'
                  : 'bg-[#12131a] text-slate-400 hover:text-white border border-white/[0.06]'
              }`}
            >
              <Newspaper className="w-3.5 h-3.5" />
              <span>Journal & Schedule</span>
              <span className="text-[10px] bg-black/20 px-1.5 py-0.5 rounded font-mono">
                {articles.length + drops.length}
              </span>
            </button>

            <button
              onClick={() => setActiveAdminTab('market')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                activeAdminTab === 'market'
                  ? 'bg-[#ff5a1f] text-[#0b0e14] font-semibold'
                  : 'bg-[#12131a] text-slate-400 hover:text-white border border-white/[0.06]'
              }`}
            >
              <DollarSign className="w-3.5 h-3.5" />
              <span>Market Prices</span>
              <span className="text-[10px] bg-black/20 px-1.5 py-0.5 rounded font-mono">
                {marketPrices.length}
              </span>
            </button>

            <button
              onClick={() => setActiveAdminTab('profile')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                activeAdminTab === 'profile'
                  ? 'bg-[#ff5a1f] text-[#0b0e14] font-semibold'
                  : 'bg-[#12131a] text-slate-400 hover:text-white border border-white/[0.06]'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>Profile & FAQ</span>
            </button>
          </div>

          <div className="flex items-center gap-3">
            {/* Quick WhatsApp Order Switch */}
            <button
              onClick={handleToggleWhatsAppOrder}
              type="button"
              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                isWaOrderActive
                  ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300 hover:bg-emerald-900/60'
                  : 'bg-amber-950/50 border-amber-500/40 text-amber-300 hover:bg-amber-900/50'
              }`}
              title="Click to enable or pause WhatsApp orders on the public site"
            >
              <span className={`w-2 h-2 rounded-full ${isWaOrderActive ? 'bg-emerald-400' : 'bg-amber-400'}`} />
              <span>WhatsApp Orders: {isWaOrderActive ? 'Active' : 'Paused (Display)'}</span>
            </button>

            <div className="text-xs text-slate-400 hidden lg:flex items-center gap-2 font-mono text-[11px]">
              <span className={`w-1.5 h-1.5 rounded-full ${dataSource === 'cloud' ? 'bg-emerald-400' : 'bg-amber-400'}`} />
              <span>{dataSource === 'cloud' ? 'Synced' : 'Saved on device'}</span>
            </div>
          </div>
        </div>

        {activeAdminTab === 'inventory' ? (
          <>
            {/* Ringkasan Portofolio & Keuangan */}
            <PortfolioSummary items={collections} />

        {/* Inventory Control Table / List Card */}
        <div className="bg-[#14151b] border border-[#242735] rounded-2xl p-4 sm:p-6 flex flex-col gap-4 shadow-[0_18px_40px_rgba(11,14,20,0.45)]">
          {/* Header Controls: Title & Filters */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold uppercase text-white tracking-tight">
                  Manage Diecast Stock & Prices
                </h2>
                <span className="text-[11px] font-mono font-semibold bg-[#1e212b] text-slate-300 px-2 py-0.5 rounded-md border border-[#2d3142]">
                  {collections.length} Vehicles
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Manage your diecast collection, cost and sale prices, availability, and photo uploads to Cloudflare R2.
              </p>
            </div>

            {/* Filter and Search Toolbar */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Tier Filter */}
              <select
                value={tierFilter}
                onChange={(e) => setTierFilter(e.target.value)}
                className="bg-[#12141c] border border-white/[0.08] rounded-xl px-2.5 py-2 text-xs text-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5a1f]/70 focus:border-white/40"
              >
                <option value="all">All tiers</option>
                <option value="Mainline">Mainline</option>
                <option value="Silver Series">Silver Series</option>
                <option value="RLC">RLC</option>
                <option value="Hot Wheels XL">Hot Wheels XL</option>
                <option value="Super Treasure Hunt">STH</option>
                <option value="Screen Time">Screen Time</option>
              </select>

              {/* Search Input */}
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search vehicles or series…"
                  className="w-full bg-[#12141c] border border-white/[0.08] rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5a1f]/70 focus:border-white/40"
                />
              </div>
            </div>
          </div>

          {/* Bulk Action Banner when items are selected */}
          {selectedIds.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-red-950/20 border border-red-900/40 rounded-xl">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-red-500" />
                <span className="text-xs font-bold text-red-300">
                  {selectedIds.length} vehicles selected
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleBulkToggleSale('For Sale')}
                  className="bg-emerald-950/60 hover:bg-emerald-900 text-emerald-300 border border-emerald-800/40 text-[11px] font-bold px-3 py-1.5 rounded-lg transition-colors"
                >
                  Mark For Sale
                </button>
                <button
                  onClick={() => handleBulkToggleSale('NFS')}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-600 text-[11px] font-bold px-3 py-1.5 rounded-lg transition-colors"
                >
                  Mark Not For Sale
                </button>
                <button
                  onClick={handleBulkDelete}
                  className="bg-red-600 hover:bg-red-700 active:scale-95 text-white text-[11px] font-black px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 transition-all shadow"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete ({selectedIds.length})</span>
                </button>
                <button
                  onClick={() => setSelectedIds([])}
                  className="text-xs text-slate-400 hover:text-white px-2 py-1"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Desktop Table View */}
          <div className="overflow-x-auto rounded-2xl border border-white/[0.08] bg-[#12141c]">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#0b0c10] border-b border-white/[0.06] text-slate-400 font-semibold uppercase text-[10px]">
                  {/* Select All Checkbox */}
                  <th className="py-3 px-3 w-10 text-center">
                    <button
                      type="button"
                      onClick={handleToggleSelectAll}
                      className="text-slate-400 hover:text-white transition-colors"
                      title={allFilteredSelected ? 'Deselect all' : 'Select all'}
                    >
                      {allFilteredSelected ? (
                        <CheckSquare className="w-4 h-4 text-white" />
                      ) : (
                        <Square className="w-4 h-4" />
                      )}
                    </button>
                  </th>
                  <th className="py-3 px-3">Vehicle</th>
                  <th className="py-3 px-3">Series / Tier</th>
                  <th className="py-3 px-3">Condition</th>
                  <th className="py-3 px-3">Cost (private)</th>
                  <th className="py-3 px-3">Market value</th>
                  <th className="py-3 px-3">Margin</th>
                  <th className="py-3 px-3">Sale status</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04] bg-[#12141c]">
                {isLoading ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-slate-400 font-mono text-xs">
                      Loading inventory…
                    </td>
                  </tr>
                ) : filteredItems.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center">
                      <div className="flex flex-col items-center gap-1.5">
                        <Search className="w-6 h-6 text-slate-500" strokeWidth={1.5} />
                        <span className="text-sm text-slate-300">No matching vehicles</span>
                        <span className="text-xs text-slate-500">Try another keyword or change the tier filter.</span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  paginatedItems.map((item) => {
                    const profit = (item.sell_price || 0) - (item.buy_price || 0);
                    const marginPercent =
                      item.buy_price && item.buy_price > 0
                        ? Math.round((profit / item.buy_price) * 100)
                        : 0;
                    const isSelected = selectedIds.includes(item.id);

                    return (
                      <tr
                        key={item.id}
                        className={`hover:bg-white/[0.02] transition-colors ${
                          isSelected ? 'bg-white/[0.04]' : ''
                        }`}
                      >
                        {/* Row Selection Checkbox */}
                        <td className="py-3 px-3 text-center">
                          <button
                            type="button"
                            onClick={() => handleToggleRowSelect(item.id)}
                            className="text-slate-400 hover:text-white transition-colors"
                          >
                            {isSelected ? (
                              <CheckSquare className="w-4 h-4 text-white" />
                            ) : (
                              <Square className="w-4 h-4 text-slate-600" />
                            )}
                          </button>
                        </td>

                        {/* Car Thumbnail & Name */}
                        <td className="py-3 px-3 flex items-center gap-3">
                          <div className="relative w-12 h-9 bg-white rounded-lg p-1 shrink-0 overflow-hidden border border-[#242735]">
                            <Image
                              src={item.image_url}
                              alt={item.name}
                              fill
                              className="object-contain"
                              unoptimized
                            />
                          </div>
                          <div>
                            <span className="font-semibold text-white uppercase block leading-tight">
                              {item.name}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono">
                              {item.release_year} • {item.color} • Qty: {item.qty}
                            </span>
                          </div>
                        </td>

                        {/* Series / Tier */}
                        <td className="py-3 px-3">
                          <span className="bg-[#242735] text-slate-200 text-[10px] font-bold px-2 py-0.5 rounded uppercase inline-block">
                            {item.tier_badge}
                          </span>
                        </td>

                        {/* Condition */}
                        <td className="py-3 px-3 text-slate-300">
                          {item.condition}
                        </td>

                        {/* Buy Price (Modal Privat) */}
                        <td className="py-3 px-3 font-mono font-bold text-red-400 whitespace-nowrap">
                          Rp {item.buy_price?.toLocaleString('id-ID')}
                        </td>

                        {/* Sell Price (Pasaran) */}
                        <td className="py-3 px-3 font-mono font-bold text-white whitespace-nowrap">
                          Rp {item.sell_price?.toLocaleString('id-ID')}
                        </td>

                        {/* Margin Profit */}
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span
                            className={`font-bold font-mono text-[11px] ${
                              profit >= 0 ? 'text-emerald-400' : 'text-red-400'
                            }`}
                          >
                            {profit >= 0 ? '+' : ''}Rp {profit.toLocaleString('id-ID')} ({marginPercent}%)
                          </span>
                        </td>

                        {/* Sale Status Button */}
                        <td className="py-3 px-3">
                          <button
                            onClick={() => handleToggleForSale(item.id)}
                            title="Click to cycle: Not for sale → For sale → Sold"
                            className={`text-[10px] font-bold px-2.5 py-1 rounded-full border transition-all ${
                              item.sale_status === 'For Sale'
                                ? 'bg-emerald-950/60 text-emerald-400 border-emerald-800/40 hover:bg-emerald-900'
                                : item.sale_status === 'Sold'
                                  ? 'bg-amber-950/60 text-amber-400 border-amber-800/40 hover:bg-amber-900'
                                  : 'bg-slate-800/60 text-slate-400 border-slate-700/40 hover:bg-slate-700'
                            }`}
                          >
                            {item.sale_status === 'For Sale'
                              ? 'For Sale'
                              : item.sale_status === 'Sold'
                                ? 'Sold'
                                : 'NFS'}
                          </button>
                        </td>

                        {/* Actions: Quick Price Edit, Full Edit, Delete */}
                        <td className="py-3 px-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* Fast Price Adjust Button */}
                            <button
                              onClick={() => setPriceEditingItem(item)}
                              className="p-1.5 rounded-lg bg-emerald-950/40 text-emerald-400 hover:bg-emerald-900/60 transition-colors border border-emerald-800/30"
                              title="Quick price edit"
                            >
                              <DollarSign className="w-3.5 h-3.5" />
                            </button>

                            {/* Full Edit Modal */}
                            <button
                              onClick={() => {
                                setEditingItem(item);
                                setShowFormModal(true);
                              }}
                              className="p-1.5 rounded-lg bg-white/[0.06] text-slate-200 hover:bg-white/20 hover:text-white transition-colors"
                              title="Edit vehicle"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>

                            {/* Delete Single */}
                            <button
                              onClick={() => handleDeleteSingle(item.id, item.name)}
                              className="p-1.5 rounded-lg bg-red-950/30 text-red-400 hover:bg-red-900/50 hover:text-red-200 transition-colors border border-red-900/20"
                              title="Delete vehicle"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Table Pagination Bar */}
          {filteredItems.length > 0 && (
            <div className="p-4 bg-[#14151b] border-t border-[#242735] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-3">
                <span className="text-slate-400 font-mono tabular-nums">
                  Showing {startIndex + 1}-{Math.min(startIndex + itemsPerPage, filteredItems.length)} of {filteredItems.length} vehicles
                </span>
                <div className="flex items-center gap-1.5 bg-[#12141c] px-2.5 py-1 rounded-lg border border-[#242735]">
                  <span className="text-[10px] text-slate-400 font-mono uppercase">Per page:</span>
                  <select
                    value={itemsPerPage}
                    onChange={(e) => setItemsPerPage(Number(e.target.value))}
                    className="bg-transparent text-white font-mono text-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5a1f]/70 cursor-pointer"
                  >
                    <option value={10} className="bg-[#14151b] text-white">10</option>
                    <option value={15} className="bg-[#14151b] text-white">15</option>
                    <option value={25} className="bg-[#14151b] text-white">25</option>
                    <option value={50} className="bg-[#14151b] text-white">50</option>
                  </select>
                </div>
              </div>

              {totalPages > 1 && (
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={validCurrentPage === 1}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#1e212b] hover:bg-[#2d3142] text-slate-300 hover:text-white border border-[#2d3142] disabled:opacity-30 disabled:pointer-events-none transition-colors"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>Previous</span>
                  </button>

                  <div className="flex items-center gap-1">
                    {Array.from({ length: totalPages }, (_, i) => i + 1)
                      .filter((page) => {
                        return (
                          page === 1 ||
                          page === totalPages ||
                          Math.abs(page - validCurrentPage) <= 1
                        );
                      })
                      .map((page, idx, arr) => {
                        const prevPage = arr[idx - 1];
                        const showEllipsis = prevPage && page - prevPage > 1;

                        return (
                          <React.Fragment key={page}>
                            {showEllipsis && (
                              <span className="px-1 text-xs text-slate-600 font-mono">...</span>
                            )}
                            <button
                              onClick={() => setCurrentPage(page)}
                              className={`w-7 h-7 rounded-lg text-xs font-mono font-bold transition-all ${
                                page === validCurrentPage
                                  ? 'bg-[#ff5a1f] text-[#0b0e14]'
                                  : 'bg-[#1e212b] text-slate-400 hover:text-white border border-[#2d3142]'
                              }`}
                            >
                              {page}
                            </button>
                          </React.Fragment>
                        );
                      })}
                  </div>

                  <button
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={validCurrentPage === totalPages}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#1e212b] hover:bg-[#2d3142] text-slate-300 hover:text-white border border-[#2d3142] disabled:opacity-30 disabled:pointer-events-none transition-colors"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
          </>
        ) : activeAdminTab === 'journal' ? (
          /* News & Release Drop Radar Management */
          <div className="flex flex-col gap-6">
            {/* Release Drop Radar Manager */}
            <div className="bg-[#14151b] border border-[#242735] rounded-2xl p-4 sm:p-6 flex flex-col gap-5 shadow-xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-black uppercase text-white tracking-tight flex items-center gap-2">
                      <Calendar className="w-5 h-5 text-blue-400" />
                      Release Drop Radar
                    </h2>
                    <span className="text-[11px] font-mono font-bold bg-[#1e212b] text-slate-300 px-2 py-0.5 rounded-full border border-[#2d3142]">
                      {drops.length} Drops
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Manage upcoming release dates, case waves, and retail drop status shown in the public Drop Radar.
                  </p>
                </div>

                <button
                  onClick={() => {
                    setEditingDrop(null);
                    setShowDropModal(true);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 bg-white hover:bg-neutral-200 text-black font-semibold text-xs px-3.5 py-2.5 rounded-xl active:scale-95 transition-all shadow-md"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Drop Event</span>
                </button>
              </div>

              {drops.length === 0 ? (
                <div className="py-12 flex flex-col items-center justify-center text-center border border-dashed border-[#242735] rounded-xl bg-[#0f1015]">
                  <Calendar className="w-10 h-10 text-slate-600 mb-2" />
                  <p className="text-sm font-bold text-slate-400">No scheduled drops found</p>
                  <p className="text-xs text-slate-500 max-w-sm mt-1">
                    Add upcoming Hot Wheels releases or restock events to keep collectors informed.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {drops.map((drop) => {
                    const statusColor =
                      drop.status === 'Confirmed'
                        ? 'bg-emerald-950/60 text-emerald-400 border-emerald-800/50'
                        : drop.status === 'Live'
                        ? 'bg-blue-950/60 text-blue-400 border-blue-800/50'
                        : drop.status === 'Sold Out'
                        ? 'bg-red-950/60 text-red-400 border-red-800/50'
                        : 'bg-amber-950/60 text-amber-400 border-amber-800/50';

                    return (
                      <div
                        key={drop.id}
                        className="bg-[#1a1d26] border border-[#242735] hover:border-[#383d54] rounded-xl p-4 flex flex-col justify-between gap-3 transition-colors group"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="bg-white/[0.06] border border-white/10 text-white/90 font-mono font-bold text-[11px] px-2 py-1 rounded-lg">
                              {drop.month} {drop.date}
                            </span>
                            <span
                              className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md border ${statusColor}`}
                            >
                              {drop.status}
                            </span>
                          </div>

                          <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                            <button
                              onClick={() => {
                                setEditingDrop(drop);
                                setShowDropModal(true);
                              }}
                              className="p-1.5 rounded-lg bg-white/[0.06] text-slate-200 hover:bg-white/20 hover:text-white transition-colors"
                              title="Edit Drop"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteDrop(drop.id, drop.model)}
                              className="p-1.5 rounded-lg bg-red-950/30 text-red-400 hover:bg-red-900/50 hover:text-red-200 transition-colors border border-red-900/20"
                              title="Delete Drop"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div>
                          <h3 className="font-bold text-white text-sm leading-snug line-clamp-1">
                            {drop.model}
                          </h3>
                          <p className="text-xs text-slate-400 mt-0.5 line-clamp-1 font-medium">
                            {drop.series}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Collector Journal Articles Manager */}
            <div className="bg-[#14151b] border border-[#242735] rounded-2xl p-4 sm:p-6 flex flex-col gap-5 shadow-xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-black uppercase text-white tracking-tight flex items-center gap-2">
                      <Newspaper className="w-5 h-5 text-blue-400" />
                      Collector Journal Stories & Articles
                    </h2>
                    <span className="text-[11px] font-mono font-bold bg-[#1e212b] text-slate-300 px-2 py-0.5 rounded-full border border-[#2d3142]">
                      {articles.length} Stories
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Publish market analyses, collector spotlights, and valuation insights readable on the public showcase.
                  </p>
                </div>

                <button
                  onClick={() => {
                    setEditingArticle(null);
                    setShowArticleModal(true);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 bg-white hover:bg-neutral-200 text-black font-semibold text-xs px-3.5 py-2.5 rounded-xl active:scale-95 transition-all shadow-md"
                >
                  <Plus className="w-4 h-4" />
                  <span>Write Article</span>
                </button>
              </div>

              {articles.length === 0 ? (
                <div className="py-12 flex flex-col items-center justify-center text-center border border-dashed border-[#242735] rounded-xl bg-[#0f1015]">
                  <FileText className="w-10 h-10 text-slate-600 mb-2" />
                  <p className="text-sm font-bold text-slate-400">No articles published yet</p>
                  <p className="text-xs text-slate-500 max-w-sm mt-1">
                    Create your first article or guide to share expertise with fellow diecast collectors.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {articles.map((article) => (
                    <div
                      key={article.id}
                      className="bg-[#1a1d26] border border-[#242735] hover:border-[#383d54] rounded-xl p-5 flex flex-col justify-between gap-3 transition-colors group"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[10px] font-semibold uppercase bg-white/[0.06] text-white/90 border border-white/10 px-2 py-0.5 rounded-md">
                            {article.category}
                          </span>
                          <span className="text-[10px] font-mono font-medium text-slate-400 bg-white/[0.04] px-2 py-0.5 rounded-md">
                            #{article.tag}
                          </span>
                        </div>

                        <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => {
                              setEditingArticle(article);
                              setShowArticleModal(true);
                            }}
                            className="p-1.5 rounded-lg bg-white/[0.06] text-slate-200 hover:bg-white/20 hover:text-white transition-colors"
                            title="Edit Article"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteArticle(article.id, article.title)}
                            className="p-1.5 rounded-lg bg-red-950/30 text-red-400 hover:bg-red-900/50 hover:text-red-200 transition-colors border border-red-900/20"
                            title="Delete Article"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div>
                        <h3 className="font-bold text-white text-base leading-snug group-hover:text-blue-400 transition-colors">
                          {article.title}
                        </h3>
                        <p className="text-xs text-slate-400 mt-1.5 line-clamp-2 leading-relaxed">
                          {article.excerpt}
                        </p>
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-[#242735]">
                        <div className="flex items-center gap-3">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3 text-slate-400" />
                            {article.date}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3 text-slate-400" />
                            {article.readTime}
                          </span>
                        </div>
                        {article.content && (
                          <span className="text-[10px] text-emerald-400 bg-emerald-950/40 border border-emerald-800/30 px-2 py-0.5 rounded font-medium">
                            Full Story Attached
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : activeAdminTab === 'market' ? (
          <div className="flex flex-col gap-6">
            <div className="bg-[#14151b] border border-[#242735] rounded-2xl p-4 sm:p-6 flex flex-col gap-5 shadow-[0_18px_40px_rgba(11,14,20,0.45)]">
              <div>
                <div className="flex items-center gap-2">
                  <DollarSign className="w-5 h-5 text-[#ff7a49]" />
                  <h2 className="text-base sm:text-lg font-semibold uppercase text-white tracking-tight">
                    Market Prices
                  </h2>
                  <span className="text-[11px] font-mono font-semibold bg-[#1e212b] text-slate-300 px-2 py-0.5 rounded">
                    {marketPrices.length} references
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Log manual reference prices per casting code. These are used for price checks in the public catalog.
                </p>
              </div>

              <form onSubmit={handleAddMarketPrice} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1.5">
                  <span className="text-[11px] font-medium text-slate-400">Casting code</span>
                  <input
                    value={marketCasting}
                    onChange={(e) => setMarketCasting(e.target.value)}
                    placeholder="e.g. RLC-01"
                    className="bg-[#0b0e14] border border-white/[0.08] rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5a1f]"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-[11px] font-medium text-slate-400">Price source</span>
                  <input
                    value={marketSource}
                    onChange={(e) => setMarketSource(e.target.value)}
                    placeholder="e.g. Tokopedia"
                    className="bg-[#0b0e14] border border-white/[0.08] rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5a1f]"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-[11px] font-medium text-slate-400">Price (Rp)</span>
                  <input
                    type="number"
                    min="0"
                    value={marketPrice}
                    onChange={(e) => setMarketPrice(e.target.value)}
                    placeholder="0"
                    className="bg-[#0b0e14] border border-white/[0.08] rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5a1f]"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-[11px] font-medium text-slate-400">Note</span>
                  <input
                    value={marketNote}
                    onChange={(e) => setMarketNote(e.target.value)}
                    placeholder="optional"
                    className="bg-[#0b0e14] border border-white/[0.08] rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5a1f]"
                  />
                </label>
                <button
                  type="submit"
                  className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 bg-[#ff5a1f] hover:bg-[#ff703d] text-[#0b0e14] font-semibold text-xs px-4 py-2 rounded-lg active:scale-[0.98] transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Save Reference
                </button>
              </form>
            </div>

            <div className="bg-[#14151b] border border-[#242735] rounded-2xl p-4 sm:p-6">
              {marketPrices.length === 0 ? (
                <div className="py-12 text-center flex flex-col items-center gap-1.5">
                  <DollarSign className="w-6 h-6 text-slate-500" />
                  <span className="text-sm text-slate-300">No price references yet</span>
                  <span className="text-xs text-slate-500">Add the first price using the form above.</span>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-white/[0.08]">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#0b0e14] text-slate-400 uppercase text-[10px]">
                      <tr>
                        <th className="py-3 px-3">Casting</th>
                        <th className="py-3 px-3">Source</th>
                        <th className="py-3 px-3">Price</th>
                        <th className="py-3 px-3">Recorded</th>
                        <th className="py-3 px-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.04]">
                      {marketPrices.map((item) => (
                        <tr key={item.id} className="hover:bg-white/[0.02]">
                          <td className="py-3 px-3 font-mono text-slate-200">{item.casting_code}</td>
                          <td className="py-3 px-3 text-slate-300">{item.source}</td>
                          <td className="py-3 px-3 font-mono tabular-nums text-slate-100">{formatRupiah(item.price)}</td>
                          <td className="py-3 px-3 font-mono text-slate-400">
                            {item.captured_at ? new Date(item.captured_at).toLocaleDateString('id-ID') : '-'}
                          </td>
                          <td className="py-3 px-3 text-right">
                            <button
                              type="button"
                              onClick={() => handleDeleteMarketPrice(item.id)}
                              aria-label={`Delete reference ${item.casting_code}`}
                              className="p-1.5 rounded-lg bg-red-950/30 text-red-400 hover:bg-red-900/50 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Collector Profile & FAQ Management */
          <ProfileEditor />
        )}
      </div>

      {/* Modal Add / Edit Diecast */}
      <DiecastFormModal
        isOpen={showFormModal}
        onClose={() => {
          setShowFormModal(false);
          setEditingItem(null);
        }}
        seriesList={seriesList}
        itemToEdit={editingItem}
        onSave={handleSaveItem}
      />

      {/* Modal Quick Price Adjustment */}
      <QuickPriceEditModal
        isOpen={Boolean(priceEditingItem)}
        onClose={() => setPriceEditingItem(null)}
        item={priceEditingItem}
        onSave={handleUpdatePrice}
      />

      {/* Modal Add / Edit Article */}
      <ArticleFormModal
        isOpen={showArticleModal}
        onClose={() => {
          setShowArticleModal(false);
          setEditingArticle(null);
        }}
        articleToEdit={editingArticle}
        onSave={handleSaveArticle}
      />

      {/* Modal Add / Edit Drop Event */}
      <DropFormModal
        isOpen={showDropModal}
        onClose={() => {
          setShowDropModal(false);
          setEditingDrop(null);
        }}
        dropToEdit={editingDrop}
        onSave={handleSaveDrop}
      />
    </main>
  );
}
