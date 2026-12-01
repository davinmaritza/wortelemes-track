'use client';

import { useEffect, useState } from 'react';
import { getStoredMarketPrices, syncMarketPricesFromCloud } from '@/lib/storage/marketPriceStorage';
import { MarketPriceSnapshot } from '@/types/diecast';

export function useMarketPrices(): MarketPriceSnapshot[] {
  const [items, setItems] = useState<MarketPriceSnapshot[]>([]);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) setItems(getStoredMarketPrices());
    });

    void syncMarketPricesFromCloud().then((data) => {
      if (active) setItems(data);
    });

    const handleUpdate = (e: Event) => {
      const detail = (e as CustomEvent<MarketPriceSnapshot[]>).detail;
      if (active && Array.isArray(detail)) setItems(detail);
    };
    window.addEventListener('market-prices-updated', handleUpdate);
    return () => {
      active = false;
      window.removeEventListener('market-prices-updated', handleUpdate);
    };
  }, []);

  return items;
}
