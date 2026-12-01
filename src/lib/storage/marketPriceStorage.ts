'use client';

import { MarketPriceSnapshot } from '@/types/diecast';

const STORAGE_KEY = 'wortelemes_market_prices_v1';
let cache: MarketPriceSnapshot[] | null = null;
let syncStarted = false;

export function getStoredMarketPrices(): MarketPriceSnapshot[] {
  if (typeof window === 'undefined') return cache || [];
  if (cache) return cache;

  if (!syncStarted) {
    syncStarted = true;
    void syncMarketPricesFromCloud();
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    cache = Array.isArray(parsed) ? parsed : [];
  } catch {
    cache = [];
  }
  return cache;
}

export async function syncMarketPricesFromCloud(): Promise<MarketPriceSnapshot[]> {
  try {
    const res = await fetch('/api/market-prices', { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    if (json.success && Array.isArray(json.data)) {
      cache = json.data;
      if (typeof window !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
        window.dispatchEvent(new CustomEvent('market-prices-updated', { detail: cache }));
      }
      return json.data as MarketPriceSnapshot[];
    }
  } catch {
    // Retain the local cache when the API is unavailable.
  }
  return cache ?? [];
}

export function summarizeMarketPrices(items: MarketPriceSnapshot[], castingCode?: string) {
  const relevant = castingCode
    ? items.filter((item) => item.casting_code.toLowerCase() === castingCode.toLowerCase())
    : items;
  if (relevant.length === 0) return null;

  const prices = relevant.map((item) => item.price);
  const latest = relevant.reduce((a, b) =>
    (a.captured_at || '') > (b.captured_at || '') ? a : b
  );

  return {
    count: relevant.length,
    min: Math.min(...prices),
    max: Math.max(...prices),
    average: Math.round(prices.reduce((sum, price) => sum + price, 0) / prices.length),
    latest,
  };
}
