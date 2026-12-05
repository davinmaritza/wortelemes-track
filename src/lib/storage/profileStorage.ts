'use client';

import { CollectorProfile } from '@/types/diecast';

export const defaultProfile: CollectorProfile = {
  garageName: '',
  collectorBadge: '',
  bio: '',
  whatsappNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '',
  isWhatsAppOrderEnabled: false,
  location: '',
  avatarUrl: '',
  instagramHandle: '',
  bannerUrl: '',
  bannerHeadline: '',
  bannerTagline: '',
  pillars: [],
  faqs: [],
};

const STORAGE_KEY = 'wortelemes_collector_profile_v1';

let hasKickedOffProfileSync = false;

export async function syncProfileFromCloud(): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    const res = await fetch('/api/profile', { cache: 'no-store' });
    if (!res.ok) return;
    const json = await res.json();
    if (json.success && json.profile) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(json.profile));
      window.dispatchEvent(new CustomEvent('collector-profile-updated', { detail: json.profile }));
    }
  } catch (err) {
    console.warn('Could not sync profile from cloud, using cache:', err);
  }
}

export function getStoredProfile(): CollectorProfile {
  if (typeof window === 'undefined') return defaultProfile;

  if (!hasKickedOffProfileSync) {
    hasKickedOffProfileSync = true;
    setTimeout(() => {
      syncProfileFromCloud().catch(() => {});
    }, 200);
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultProfile));
      return defaultProfile;
    }
    const parsed = JSON.parse(raw);
    return {
      ...defaultProfile,
      ...parsed,
      isWhatsAppOrderEnabled:
        parsed.isWhatsAppOrderEnabled !== undefined
          ? Boolean(parsed.isWhatsAppOrderEnabled)
          : false,
      pillars: Array.isArray(parsed.pillars) && parsed.pillars.length > 0 ? parsed.pillars : defaultProfile.pillars,
      faqs: Array.isArray(parsed.faqs) && parsed.faqs.length > 0 ? parsed.faqs : defaultProfile.faqs,
    };
  } catch (err) {
    console.error('Error reading collector profile from localStorage:', err);
    return defaultProfile;
  }
}

export function saveStoredProfile(profile: CollectorProfile): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
    window.dispatchEvent(new CustomEvent('collector-profile-updated', { detail: profile }));

    fetch('/api/profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(profile),
    }).catch((e) => console.error('Failed to sync profile to cloud:', e));
  } catch (err) {
    console.error('Error saving collector profile to localStorage:', err);
  }
}

export function resetStoredProfile(): CollectorProfile {
  if (typeof window === 'undefined') return defaultProfile;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultProfile));
    window.dispatchEvent(new CustomEvent('collector-profile-updated', { detail: defaultProfile }));
    return defaultProfile;
  } catch (err) {
    console.error('Error resetting collector profile:', err);
    return defaultProfile;
  }
}

export function getStoredWhatsAppNumber(): string {
  const profile = getStoredProfile();
  return profile.whatsappNumber || process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '';
}

export function getInstagramUrl(): string | null {
  const handle = getStoredProfile().instagramHandle?.trim();
  if (!handle) return null;
  return `https://instagram.com/${encodeURIComponent(handle.replace(/^@+/, ''))}`;
}

export function isWhatsAppOrderActive(): boolean {
  const profile = getStoredProfile();
  return Boolean(profile.isWhatsAppOrderEnabled);
}

export function setWhatsAppOrderActive(enabled: boolean): void {
  const profile = getStoredProfile();
  const updated: CollectorProfile = {
    ...profile,
    isWhatsAppOrderEnabled: enabled,
  };
  saveStoredProfile(updated);
}
