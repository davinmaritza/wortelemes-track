'use client';

import { ArticleItem, UpcomingDropItem } from '@/types/diecast';

const ARTICLES_STORAGE_KEY = 'wortelemes_journal_articles_v1';
const DROPS_STORAGE_KEY = 'wortelemes_upcoming_drops_v1';

export const defaultArticles: ArticleItem[] = [];

export const defaultUpcomingDrops: UpcomingDropItem[] = [];

let hasKickedOffNewsSync = false;

export async function syncNewsFromCloud(): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    const res = await fetch('/api/news', { cache: 'no-store' });
    if (!res.ok) return;
    const json = await res.json();
    if (json.success) {
      if (Array.isArray(json.articles)) {
        localStorage.setItem(ARTICLES_STORAGE_KEY, JSON.stringify(json.articles));
      }
      if (Array.isArray(json.drops)) {
        localStorage.setItem(DROPS_STORAGE_KEY, JSON.stringify(json.drops));
      }
      window.dispatchEvent(new CustomEvent('journal-data-updated'));
    }
  } catch (err) {
    console.warn('Could not sync news from cloud, using cache:', err);
  }
}

export function getStoredArticles(): ArticleItem[] {
  if (typeof window === 'undefined') return defaultArticles;

  if (!hasKickedOffNewsSync) {
    hasKickedOffNewsSync = true;
    setTimeout(() => {
      syncNewsFromCloud().catch(() => {});
    }, 150);
  }

  try {
    const raw = localStorage.getItem(ARTICLES_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(ARTICLES_STORAGE_KEY, JSON.stringify(defaultArticles));
      return defaultArticles;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : defaultArticles;
  } catch (err) {
    console.error('Error reading articles from localStorage:', err);
    return defaultArticles;
  }
}

export function saveStoredArticles(items: ArticleItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(ARTICLES_STORAGE_KEY, JSON.stringify(items));
    window.dispatchEvent(new CustomEvent('journal-data-updated'));

    // Sync latest to cloud
    items.forEach((art) => {
      fetch('/api/news', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'article', data: art }),
      }).catch((e) => console.error('Failed to sync article to cloud:', e));
    });
  } catch (err) {
    console.error('Error saving articles to localStorage:', err);
  }
}

export function getStoredDrops(): UpcomingDropItem[] {
  if (typeof window === 'undefined') return defaultUpcomingDrops;
  try {
    const raw = localStorage.getItem(DROPS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(DROPS_STORAGE_KEY, JSON.stringify(defaultUpcomingDrops));
      return defaultUpcomingDrops;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : defaultUpcomingDrops;
  } catch (err) {
    console.error('Error reading drops from localStorage:', err);
    return defaultUpcomingDrops;
  }
}

export function saveStoredDrops(items: UpcomingDropItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(DROPS_STORAGE_KEY, JSON.stringify(items));
    window.dispatchEvent(new CustomEvent('journal-data-updated'));

    // Sync latest drops to cloud
    items.forEach((drop) => {
      fetch('/api/news', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'drop', data: drop }),
      }).catch((e) => console.error('Failed to sync drop to cloud:', e));
    });
  } catch (err) {
    console.error('Error saving drops to localStorage:', err);
  }
}

export function resetStoredNews(): { articles: ArticleItem[]; drops: UpcomingDropItem[] } {
  if (typeof window !== 'undefined') {
    localStorage.setItem(ARTICLES_STORAGE_KEY, JSON.stringify(defaultArticles));
    localStorage.setItem(DROPS_STORAGE_KEY, JSON.stringify(defaultUpcomingDrops));
    window.dispatchEvent(new CustomEvent('journal-data-updated'));
  }
  return { articles: defaultArticles, drops: defaultUpcomingDrops };
}
