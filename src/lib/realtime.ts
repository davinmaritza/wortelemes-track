'use client';

import { supabase } from '@/lib/supabase/client';
import { syncCollectionsFromCloud } from '@/lib/storage/collectionStorage';
import { syncNewsFromCloud } from '@/lib/storage/newsStorage';
import { syncProfileFromCloud } from '@/lib/storage/profileStorage';
import { syncMarketPricesFromCloud } from '@/lib/storage/marketPriceStorage';

export function subscribeToCatalogRealtime(): () => void {
  const client = supabase;
  if (!client) return () => {};

  const channel = client
    .channel('wortelemes-catalog')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'collections' }, () => {
      void syncCollectionsFromCloud();
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'market_price_snapshots' }, () => {
      void syncMarketPricesFromCloud();
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'news_articles' }, () => {
      void syncNewsFromCloud();
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'upcoming_drops' }, () => {
      void syncNewsFromCloud();
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'collector_profile' }, () => {
      void syncProfileFromCloud();
    })
    .subscribe();

  return () => {
    void client.removeChannel(channel);
  };
}
