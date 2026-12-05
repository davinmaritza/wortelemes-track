'use client';

import React, { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import {
  CollectorProfile,
  ProfileFaqItem,
  ProfilePillarItem,
} from '@/types/diecast';
import {
  getStoredProfile,
  saveStoredProfile,
  resetStoredProfile,
  defaultProfile,
} from '@/lib/storage/profileStorage';
import {
  User,
  ShieldCheck,
  MessageCircle,
  MapPin,
  Upload,
  RotateCcw,
  Save,
  Check,
  Plus,
  Trash2,
  HelpCircle,
  Award,
  Package,
  Truck,
  Shield,
  Eye,
} from 'lucide-react';

const InstagramIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
  </svg>
);

export const ProfileEditor: React.FC = () => {
  const [garageName, setGarageName] = useState(defaultProfile.garageName);
  const [collectorBadge, setCollectorBadge] = useState(defaultProfile.collectorBadge);
  const [bio, setBio] = useState(defaultProfile.bio);
  const [whatsappNumber, setWhatsappNumber] = useState(defaultProfile.whatsappNumber);
  const [isWhatsAppOrderEnabled, setIsWhatsAppOrderEnabled] = useState(false);
  const [location, setLocation] = useState(defaultProfile.location);
  const [avatarUrl, setAvatarUrl] = useState(defaultProfile.avatarUrl);
  const [instagramHandle, setInstagramHandle] = useState(defaultProfile.instagramHandle || '');
  const [bannerUrl, setBannerUrl] = useState(defaultProfile.bannerUrl || '');
  const [bannerHeadline, setBannerHeadline] = useState(defaultProfile.bannerHeadline || '');
  const [bannerTagline, setBannerTagline] = useState(defaultProfile.bannerTagline || '');
  const [pillars, setPillars] = useState<ProfilePillarItem[]>(defaultProfile.pillars);
  const [faqs, setFaqs] = useState<ProfileFaqItem[]>(defaultProfile.faqs);

  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [savedSuccess, setSavedSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);

  // Load profile from storage on mount
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      const data = getStoredProfile();
      setGarageName(data.garageName || defaultProfile.garageName);
    setCollectorBadge(data.collectorBadge || defaultProfile.collectorBadge);
    setBio(data.bio || defaultProfile.bio);
    setWhatsappNumber(data.whatsappNumber || defaultProfile.whatsappNumber);
    setIsWhatsAppOrderEnabled(
      data.isWhatsAppOrderEnabled !== undefined
        ? Boolean(data.isWhatsAppOrderEnabled)
        : false
    );
    setLocation(data.location || defaultProfile.location);
    setAvatarUrl(data.avatarUrl || defaultProfile.avatarUrl);
    setInstagramHandle(data.instagramHandle || '');
    setBannerUrl(data.bannerUrl || '');
    setBannerHeadline(data.bannerHeadline || '');
    setBannerTagline(data.bannerTagline || '');
    setPillars(data.pillars?.length ? data.pillars : defaultProfile.pillars);
    setFaqs(data.faqs?.length ? data.faqs : defaultProfile.faqs);
    });
    return () => {
      active = false;
    };
  }, []);

  // Shared image upload — returns the stored URL
  const uploadImage = async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch('/api/upload', { method: 'POST', body: formData });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to upload image');
    }
    return data.url as string;
  };

  // Handle Avatar Image File Upload
  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setUploadError('');

    try {
      setAvatarUrl(await uploadImage(file));
    } catch (err: unknown) {
      console.error('Avatar upload error:', err);
      setUploadError(err instanceof Error ? err.message || 'Avatar upload failed' : 'Avatar upload failed');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  // Handle Banner Image File Upload
  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setUploadError('');

    try {
      setBannerUrl(await uploadImage(file));
    } catch (err: unknown) {
      console.error('Banner upload error:', err);
      setUploadError(err instanceof Error ? err.message || 'Banner upload failed' : 'Banner upload failed');
    } finally {
      setIsUploading(false);
      if (bannerInputRef.current) {
        bannerInputRef.current.value = '';
      }
    }
  };

  // Handle Save
  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const updated: CollectorProfile = {
      garageName: garageName.trim() || 'WORTELEMES GARAGE',
      collectorBadge: collectorBadge.trim() || 'Verified Collector',
      bio: bio.trim(),
      whatsappNumber: whatsappNumber.trim(),
      isWhatsAppOrderEnabled,
      location: location.trim() || 'Indonesia',
      avatarUrl: avatarUrl.trim() || '/logo.png',
      instagramHandle: instagramHandle.trim(),
      bannerUrl: bannerUrl.trim(),
      bannerHeadline: bannerHeadline.trim(),
      bannerTagline: bannerTagline.trim(),
      pillars,
      faqs,
    };

    saveStoredProfile(updated);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3500);
  };

  // Reset to default
  const handleReset = () => {
    if (confirm('Restore profile and FAQs to defaults?')) {
      const def = resetStoredProfile();
      setGarageName(def.garageName);
      setCollectorBadge(def.collectorBadge);
      setBio(def.bio);
      setWhatsappNumber(def.whatsappNumber);
      setIsWhatsAppOrderEnabled(Boolean(def.isWhatsAppOrderEnabled));
      setLocation(def.location);
      setAvatarUrl(def.avatarUrl);
      setInstagramHandle(def.instagramHandle || '');
      setBannerUrl(def.bannerUrl || '');
      setBannerHeadline(def.bannerHeadline || '');
      setBannerTagline(def.bannerTagline || '');
      setPillars(def.pillars);
      setFaqs(def.faqs);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    }
  };

  // Pillar updates
  const handlePillarChange = (
    index: number,
    field: 'title' | 'description' | 'icon',
    value: string
  ) => {
    setPillars((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  // FAQ updates
  const handleFaqChange = (index: number, field: 'q' | 'a', value: string) => {
    setFaqs((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  const handleAddFaq = () => {
    const newFaq: ProfileFaqItem = {
      id: `faq-${Date.now()}`,
      q: 'New question?',
      a: 'Describe your policy or collection details here.',
    };
    setFaqs((prev) => [...prev, newFaq]);
  };

  const handleDeleteFaq = (index: number) => {
    setFaqs((prev) => prev.filter((_, i) => i !== index));
  };

  const renderPillarIcon = (iconName: string) => {
    switch (iconName) {
      case 'award':
        return <Award className="w-4 h-4 text-blue-400" />;
      case 'package':
        return <Package className="w-4 h-4 text-emerald-400" />;
      case 'truck':
        return <Truck className="w-4 h-4 text-amber-400" />;
      case 'shield':
      default:
        return <Shield className="w-4 h-4 text-blue-400" />;
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header Notification Toast */}
      {savedSuccess && (
        <div className="bg-emerald-950/80 border border-emerald-500/40 text-emerald-300 px-4 py-3 rounded-2xl flex items-center justify-between gap-3 shadow-lg animate-in fade-in">
          <div className="flex items-center gap-2 text-xs font-bold">
            <Check className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Profile and trust details saved. Showroom updated instantly.</span>
          </div>
          <span className="text-[10px] uppercase font-black bg-emerald-500/20 px-2 py-0.5 rounded-full">
            Active
          </span>
        </div>
      )}

      {/* Main Grid: Form Controls (Left) & Live Public Mirror (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Form: 7 cols on LG */}
        <form
          onSubmit={handleSave}
          className="lg:col-span-7 flex flex-col gap-5 bg-[#111219] border border-white/[0.08] rounded-2xl p-4 sm:p-6 shadow-xl"
        >
          {/* Section Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/[0.06]">
            <div>
              <h2 className="text-base sm:text-lg font-bold tracking-tight text-white flex items-center gap-2 font-sans uppercase">
                <User className="w-4 h-4 text-slate-400" />
                Curator identity & policies
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Configure garage display name, verification insignia, direct WhatsApp hotline, and grading standards.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleReset}
                className="flex items-center gap-1 text-xs text-slate-400 hover:text-white bg-white/[0.04] border border-white/[0.08] px-2.5 py-1.5 rounded-xl transition-colors font-medium"
                title="Restore default profile"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>

              <button
                type="submit"
                className="flex items-center gap-1.5 bg-white hover:bg-slate-100 text-black font-semibold text-xs px-4 py-1.5 rounded-xl active:scale-95 transition-all shadow-sm"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Changes</span>
              </button>
            </div>
          </div>

          {/* 1. Identity & Avatar */}
          <div className="flex flex-col sm:flex-row items-start gap-4">
            {/* Avatar Preview & Upload */}
            <div className="flex flex-col items-center gap-2 shrink-0">
              <div className="relative w-20 h-20 rounded-2xl bg-[#1a1d26] border border-[#242735] overflow-hidden p-1 shadow-inner">
                <div className="relative w-full h-full rounded-xl overflow-hidden bg-black/40">
                  <Image
                    src={avatarUrl || '/logo.png'}
                    alt="Avatar Preview"
                    fill
                    className="object-cover"
                    unoptimized
                  />
                </div>
              </div>

              <input
                type="file"
                ref={fileInputRef}
                onChange={handleAvatarUpload}
                accept="image/*"
                className="hidden"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-400 hover:text-blue-300 bg-blue-950/30 border border-blue-900/40 px-2.5 py-1 rounded-lg transition-all disabled:opacity-50"
              >
                <Upload className="w-3 h-3" />
                <span>{isUploading ? 'Uploading…' : 'Upload'}</span>
              </button>
            </div>

            {/* Basic Info Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1 w-full">
              <div>
                <label className="block text-[11px] font-bold text-slate-300 uppercase mb-1">
                  Garage Display Name
                </label>
                <input
                  type="text"
                  value={garageName}
                  onChange={(e) => setGarageName(e.target.value)}
                  placeholder="e.g. WORTELEMES GARAGE"
                  required
                  className="w-full bg-[#12141c] border border-white/[0.08] focus:border-white/40 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5a1f]/70 transition-colors"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 uppercase mb-1">
                  Collector badge label
                </label>
                <input
                  type="text"
                  value={collectorBadge}
                  onChange={(e) => setCollectorBadge(e.target.value)}
                  placeholder="e.g. Verified Collector"
                  required
                  className="w-full bg-[#12141c] border border-white/[0.08] focus:border-white/40 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5a1f]/70 transition-colors"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-slate-300 uppercase mb-1">
                  Profile photo URL (or upload above)
                </label>
                <input
                  type="text"
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  placeholder="https://… or /logo.png"
                  className="w-full bg-[#12141c] border border-white/[0.08] focus:border-white/40 rounded-xl px-3 py-2 text-xs text-slate-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5a1f]/70 font-mono transition-colors"
                />
                {uploadError && <p className="text-[10px] text-red-400 mt-1">{uploadError}</p>}
              </div>
            </div>
          </div>

          {/* 2. Banner */}
          <div className="flex flex-col gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-300 uppercase mb-1">
                Garage banner
              </label>
              <p className="text-[11px] text-slate-500 mb-2">
                Shown behind the headline on the public garage page. Leave empty for the solid orange header.
              </p>
              <div className="relative w-full aspect-[3/1] rounded-xl overflow-hidden border border-white/[0.08] bg-[#ff5a1f]">
                {bannerUrl ? (
                  <Image src={bannerUrl} alt="Banner preview" fill className="object-cover" unoptimized />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center text-[11px] font-mono uppercase tracking-wider text-[#0b0e14]/60">
                    Solid orange header
                  </div>
                )}
              </div>
            </div>

            <input
              type="file"
              ref={bannerInputRef}
              onChange={handleBannerUpload}
              accept="image/*"
              className="hidden"
            />

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => bannerInputRef.current?.click()}
                disabled={isUploading}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-400 hover:text-blue-300 bg-blue-950/30 border border-blue-900/40 px-2.5 py-1.5 rounded-lg transition-all disabled:opacity-50"
              >
                <Upload className="w-3 h-3" />
                <span>{isUploading ? 'Uploading…' : 'Upload banner'}</span>
              </button>
              {bannerUrl && (
                <button
                  type="button"
                  onClick={() => setBannerUrl('')}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-400 hover:text-red-300 bg-white/[0.04] border border-white/[0.08] px-2.5 py-1.5 rounded-lg transition-colors"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Remove</span>
                </button>
              )}
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-300 uppercase mb-1">
                Banner image URL (or upload above)
              </label>
              <input
                type="text"
                value={bannerUrl}
                onChange={(e) => setBannerUrl(e.target.value)}
                placeholder="https://…"
                className="w-full bg-[#12141c] border border-white/[0.08] focus:border-white/40 rounded-xl px-3 py-2 text-xs text-slate-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5a1f]/70 font-mono transition-colors"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-300 uppercase mb-1">
                  Banner headline
                </label>
                <input
                  type="text"
                  value={bannerHeadline}
                  onChange={(e) => setBannerHeadline(e.target.value)}
                  placeholder="Wortelemes Collections"
                  className="w-full bg-[#12141c] border border-white/[0.08] focus:border-white/40 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5a1f]/70 transition-colors"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-300 uppercase mb-1">
                  Banner tagline
                </label>
                <input
                  type="text"
                  value={bannerTagline}
                  onChange={(e) => setBannerTagline(e.target.value)}
                  placeholder="1:64 diecasts, market values, series progress."
                  className="w-full bg-[#12141c] border border-white/[0.08] focus:border-white/40 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5a1f]/70 transition-colors"
                />
              </div>
            </div>
          </div>

          {/* 3. Bio */}
          <div>
            <label className="block text-[11px] font-bold text-slate-300 uppercase mb-1">
              Curator bio / garage philosophy
            </label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Describe your collection focus, scale, and trade policy…"
              required
              className="w-full bg-[#12141c] border border-white/[0.08] focus:border-white/40 rounded-xl p-3 text-xs text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5a1f]/70 leading-relaxed transition-colors"
            />
          </div>

          {/* 3. Direct WhatsApp Ordering Toggle */}
          <div className="p-4 rounded-2xl bg-[#12141c] border border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border transition-colors ${
                  isWhatsAppOrderEnabled
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                    : 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                }`}
              >
                <MessageCircle className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-white">
                    Direct WhatsApp Ordering Option
                  </h4>
                  <span
                    className={`text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded-full ${
                      isWhatsAppOrderEnabled
                        ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-800/60'
                        : 'bg-amber-950/80 text-amber-300 border border-amber-800/60'
                    }`}
                  >
                    {isWhatsAppOrderEnabled ? 'Active / Enabled' : 'Disabled / Paused (Catalog Only)'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1 leading-relaxed max-w-xl">
                  {isWhatsAppOrderEnabled
                    ? 'Public visitors will see direct "Order via Direct WhatsApp" and "Inquire" buttons on all available cars and can initiate WhatsApp messages.'
                    : 'WhatsApp direct order and inquiry buttons are paused. The site runs in exhibition catalog showcase mode without opening WhatsApp.'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsWhatsAppOrderEnabled(!isWhatsAppOrderEnabled)}
              aria-label="Toggle WhatsApp ordering"
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5a1f]/70 ${
                isWhatsAppOrderEnabled ? 'bg-emerald-500' : 'bg-slate-700'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                  isWhatsAppOrderEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* 4. Contact & Location Matrix */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-300 uppercase mb-1 flex items-center gap-1">
                <MessageCircle className="w-3 h-3 text-emerald-400" />
                WhatsApp Number
              </label>
              <input
                type="text"
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                placeholder="628123456789 (leave blank to pause)"
                className="w-full bg-[#12141c] border border-white/[0.08] focus:border-white/40 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5a1f]/70 font-mono transition-colors"
              />
              <span className="text-[10px] text-slate-400 mt-0.5 block">Format: 628xxx (no + or spaces)</span>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-300 uppercase mb-1 flex items-center gap-1">
                <MapPin className="w-3 h-3 text-white/70" />
                Base Location
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Indonesia (worldwide)"
                required
                className="w-full bg-[#12141c] border border-white/[0.08] focus:border-white/40 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5a1f]/70 transition-colors"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-300 uppercase mb-1 flex items-center gap-1">
                <InstagramIcon className="w-3 h-3 text-pink-400" />
                Instagram Handle
              </label>
              <input
                type="text"
                value={instagramHandle}
                onChange={(e) => setInstagramHandle(e.target.value)}
                placeholder="@wortelemes"
                className="w-full bg-[#12141c] border border-white/[0.08] focus:border-white/40 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5a1f]/70 transition-colors"
              />
            </div>
          </div>

          {/* 4. Trust Pillars (3 Feature Cards) */}
          <div className="pt-2 border-t border-white/[0.06]">
            <h3 className="text-xs font-semibold uppercase text-white/80 tracking-wider mb-2 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Trust Pillars & Guarantees (3 Badges)
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {pillars.map((pillar, idx) => (
                <div
                  key={pillar.id || idx}
                  className="bg-[#12141c] border border-white/[0.06] rounded-xl p-3 flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono text-slate-400">Pillar #{idx + 1}</span>
                    <select
                      value={pillar.icon}
                      onChange={(e) =>
                        handlePillarChange(idx, 'icon', e.target.value as ProfilePillarItem['icon'])
                      }
                      className="bg-[#0b0c10] border border-white/[0.08] rounded-md px-1.5 py-0.5 text-[10px] text-slate-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5a1f]/70"
                    >
                      <option value="award">Award</option>
                      <option value="package">Package</option>
                      <option value="truck">Truck</option>
                      <option value="shield">Shield</option>
                    </select>
                  </div>

                  <input
                    type="text"
                    value={pillar.title}
                    onChange={(e) => handlePillarChange(idx, 'title', e.target.value)}
                    placeholder="Pillar title"
                    className="w-full bg-[#0b0c10] border border-white/[0.08] rounded-lg px-2 py-1 text-xs font-semibold text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5a1f]/70"
                  />

                  <textarea
                    rows={2}
                    value={pillar.description}
                    onChange={(e) => handlePillarChange(idx, 'description', e.target.value)}
                    placeholder="Brief guarantee description…"
                    className="w-full bg-[#0b0c10] border border-white/[0.08] rounded-lg p-2 text-[11px] text-slate-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5a1f]/70 leading-snug resize-none"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* 5. FAQs Editor */}
          <div className="pt-2 border-t border-white/[0.06]">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-semibold uppercase text-white/80 tracking-wider flex items-center gap-1.5">
                <HelpCircle className="w-4 h-4 text-white/60" />
                Manage collector FAQs ({faqs.length})
              </h3>

              <button
                type="button"
                onClick={handleAddFaq}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-white/90 hover:text-white bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 px-2.5 py-1 rounded-lg transition-all"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Question</span>
              </button>
            </div>

            <div className="flex flex-col gap-3">
              {faqs.map((faq, idx) => (
                <div
                  key={faq.id || idx}
                  className="bg-[#12141c] border border-white/[0.06] rounded-xl p-3 flex flex-col gap-2 group"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono text-slate-400">Q{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() => handleDeleteFaq(idx)}
                      className="p-1 rounded text-red-400/80 hover:bg-red-950/40 hover:text-red-300 transition-colors"
                      title="Delete question"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <input
                    type="text"
                    value={faq.q}
                    onChange={(e) => handleFaqChange(idx, 'q', e.target.value)}
                    placeholder="Question title…"
                    className="w-full bg-[#0b0c10] border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-xs font-semibold text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5a1f]/70"
                  />

                  <textarea
                    rows={2}
                    value={faq.a}
                    onChange={(e) => handleFaqChange(idx, 'a', e.target.value)}
                    placeholder="Full answer…"
                    className="w-full bg-[#0b0c10] border border-white/[0.08] rounded-lg p-2.5 text-xs text-slate-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5a1f]/70 leading-relaxed"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Form Bottom Submit */}
          <div className="pt-3 border-t border-white/[0.06] flex items-center justify-end gap-2">
            <button
              type="submit"
              className="flex items-center gap-1.5 bg-white hover:bg-neutral-200 text-black font-semibold text-xs px-5 py-2.5 rounded-xl active:scale-95 transition-all shadow-md"
            >
              <Save className="w-4 h-4" />
              <span>Save All Profile Changes</span>
            </button>
          </div>
        </form>

        {/* Right Column: Live Public Mirror / Preview: 5 cols on LG */}
        <div className="lg:col-span-5 flex flex-col gap-4 sticky top-24">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-white/60" />
              <h3 className="text-xs font-semibold uppercase text-white/80 tracking-wider">
                Public preview
              </h3>
            </div>
            <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
              Real-time
            </span>
          </div>

          {/* Preview Card */}
          <div className="bg-[#12141c] border border-white/[0.08] rounded-2xl p-5 shadow-xl flex flex-col gap-5 relative overflow-hidden">
            {/* Profile Avatar & Header */}
            <div className="flex items-center gap-3.5">
              <div className="relative w-16 h-16 rounded-2xl bg-[#161822] border border-white/10 overflow-hidden shadow-lg shrink-0 p-1">
                <div className="relative w-full h-full rounded-xl overflow-hidden bg-black/40">
                  <Image
                    src={avatarUrl || '/logo.png'}
                    alt="Preview Avatar"
                    fill
                    className="object-cover"
                    unoptimized
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center gap-1.5">
                  <h4 className="text-sm font-bold text-white uppercase tracking-tight line-clamp-1">
                    {garageName || 'WORTELEMES GARAGE'}
                  </h4>
                </div>
                <span className="inline-flex items-center gap-1 text-[9px] font-medium uppercase px-2 py-0.5 rounded-full bg-white/[0.06] text-white/80 border border-white/10 mt-1">
                  <ShieldCheck className="w-2.5 h-2.5 text-emerald-400" />
                  {collectorBadge || 'Verified Collector'}
                </span>
              </div>
            </div>

            {/* Bio */}
            <p className="text-[11px] text-slate-300 leading-relaxed line-clamp-3">
              {bio || 'Collector bio appears here…'}
            </p>

            {/* Contact Details */}
            <div className="flex flex-col gap-2 pt-2 border-t border-white/5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-400 flex items-center gap-1">
                  <MessageCircle className="w-3 h-3 text-emerald-400" />
                  WhatsApp Orders
                </span>
                <span
                  className={`font-mono text-[10px] px-2 py-0.5 rounded font-semibold ${
                    isWhatsAppOrderEnabled
                      ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-800/40'
                      : 'bg-amber-950/80 text-amber-300 border border-amber-800/40'
                  }`}
                >
                  {isWhatsAppOrderEnabled ? 'Enabled' : 'Paused'}
                </span>
              </div>

              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-400 flex items-center gap-1">
                  <span className="text-emerald-400 font-mono text-[10px]">#</span>
                  WhatsApp Contact
                </span>
                <span className="font-mono text-slate-200">{whatsappNumber || 'Unset'}</span>
              </div>

              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-400 flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-blue-400" />
                  Location
                </span>
                <span className="text-slate-200 line-clamp-1">{location || 'None'}</span>
              </div>

              {instagramHandle && (
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-400 flex items-center gap-1">
                    <InstagramIcon className="w-3 h-3 text-pink-400" />
                    Instagram
                  </span>
                  <span className="text-pink-300 font-mono">{instagramHandle}</span>
                </div>
              )}
            </div>

            {/* Trust Pillars Preview */}
            <div className="pt-2 border-t border-white/5 flex flex-col gap-2">
              <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">
                Active Trust Pillars
              </span>
              <div className="grid grid-cols-3 gap-2">
                {pillars.map((p, idx) => (
                  <div
                    key={p.id || idx}
                    className="bg-[#181a24] border border-white/5 rounded-xl p-2 flex flex-col gap-1 text-center items-center"
                  >
                    {renderPillarIcon(p.icon)}
                    <span className="text-[10px] font-bold text-white line-clamp-1">
                      {p.title}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
