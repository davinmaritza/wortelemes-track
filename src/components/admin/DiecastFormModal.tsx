'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { CollectionItem, Series } from '@/types/diecast';
import { Loader2, X, PlusCircle, Edit2, Upload, Image as ImageIcon } from 'lucide-react';
import Image from 'next/image';

interface DiecastFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  seriesList: Series[];
  itemToEdit?: CollectionItem | null;
  onSave: (item: CollectionItem) => void;
}

type CastingRelease = Array<string | number | null>;

interface Casting {
  n: string;
  y?: string;
  v: CastingRelease[];
  /** normalized name, added on load */
  k?: string;
}

let castingsCache: Casting[] | null = null;
let castingsPromise: Promise<Casting[]> | null = null;

const norm = (value: unknown) =>
  String(value ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

function loadCastings(): Promise<Casting[]> {
  if (castingsCache) return Promise.resolve(castingsCache);
  if (!castingsPromise) {
    castingsPromise = fetch('/castings.json')
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load casting catalog');
        return res.json() as Promise<Casting[]>;
      })
      .then((data) => {
        castingsCache = data.map((c) => ({ ...c, k: norm(c.n) }));
        return castingsCache;
      })
      .catch(() => {
        castingsPromise = null;
        return [] as Casting[];
      });
  }
  return castingsPromise;
}

const isSilverSeries = (series: string) =>
  /^(the )?fast (&|and) (the )?furious: ?\S/i.test(series.trim());

function kindOf(series: string): string {
  const s = series.toLowerCase();
  if (s.includes('super treasure')) return 'Super Treasure Hunt';
  if (s.includes('treasure hunt')) return 'Treasure Hunt';
  if (/red line club|\brlc\b/.test(s)) return 'RLC';
  if (isSilverSeries(series)) return 'Silver Series';
  if (/car culture|boulevard|pop culture|team transport|premium|retro entertainment|fast & furious|replica entertainment|elite 64|id\b/.test(s)) return 'Premium';
  if (/\d+\/\d+/.test(s) || /^hw /.test(s) || s.includes('mainline')) return 'Mainline';
  return 'Other';
}

const KIND_OPTIONS = [
  'Mainline',
  'Treasure Hunt',
  'Super Treasure Hunt',
  'Premium',
  'Silver Series',
  'RLC',
  'Other',
];

const CONDITION_OPTIONS = [
  'Carded / Mint',
  'Carded',
  'Mint',
  'Protector Mint',
  'Loose',
  'Loose Mint',
  'Damaged card',
];

const SALE_STATUSES = ['NFS', 'For Sale', 'Sold'] as const;
type SaleStatus = (typeof SALE_STATUSES)[number];

const wikiFileUrl = (file: string) =>
  `https://hotwheels.fandom.com/wiki/File:${encodeURIComponent(file.replace(/ /g, '_'))}`;

const fieldClass =
  'w-full bg-[#161822] border border-white/[0.08] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5a1f]/70 focus:border-white/40';
const labelClass = 'text-[11px] font-semibold text-slate-300 block mb-1';

export const DiecastFormModal: React.FC<DiecastFormModalProps> = ({
  isOpen,
  onClose,
  seriesList,
  itemToEdit,
  onSave,
}) => {
  const isEditing = Boolean(itemToEdit);

  // Form fields
  const [name, setName] = useState('');
  const [seriesId, setSeriesId] = useState(seriesList[0]?.id || '');
  const [releaseYear, setReleaseYear] = useState<number>(2026);
  const [segmentNumber, setSegmentNumber] = useState<number>(1);
  const [color, setColor] = useState('');
  const [castingCode, setCastingCode] = useState('');
  const [tierBadge, setTierBadge] = useState('Mainline');
  const [condition, setCondition] = useState('Carded / Mint');
  const [buyPrice, setBuyPrice] = useState<number>(0);
  const [sellPrice, setSellPrice] = useState<number>(0);
  const [qty, setQty] = useState<number>(1);
  const [imageUrl, setImageUrl] = useState('');
  const [isChase, setIsChase] = useState(false);
  const [saleStatus, setSaleStatus] = useState<SaleStatus>('NFS');
  const [notes, setNotes] = useState('');

  // Casting catalog picker
  const [suggestions, setSuggestions] = useState<Casting[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeSuggestion, setActiveSuggestion] = useState(-1);
  const [selectedCasting, setSelectedCasting] = useState<Casting | null>(null);
  const [versionFilter, setVersionFilter] = useState('');
  const [pickedVersion, setPickedVersion] = useState<number | null>(null);
  const [wikiImageFile, setWikiImageFile] = useState('');

  // Image upload state
  const [isUploading, setIsUploading] = useState(false);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const blurTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setUploadError('');

    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to upload image file');
      }

      setImageUrl(data.url);
    } catch (err: unknown) {
      console.error('Upload error:', err);
      setUploadError(err instanceof Error ? err.message || 'Image upload failed' : 'Image upload failed');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  // Populate form when itemToEdit changes
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      if (itemToEdit) {
        setName(itemToEdit.name);
        setSeriesId(itemToEdit.series_id || seriesList[0]?.id || '');
        setReleaseYear(itemToEdit.release_year);
        setSegmentNumber(itemToEdit.segment_number);
        setColor(itemToEdit.color);
        setCastingCode(itemToEdit.casting_code || '');
        setTierBadge(itemToEdit.tier_badge);
        setCondition(itemToEdit.condition);
        setBuyPrice(itemToEdit.buy_price ?? 0);
        setSellPrice(itemToEdit.sell_price);
        setQty(itemToEdit.qty);
        setImageUrl(itemToEdit.image_url);
        setIsChase(itemToEdit.is_chase === true);
        setSaleStatus(itemToEdit.sale_status ?? (itemToEdit.is_for_sale ? 'For Sale' : 'NFS'));
        setNotes(itemToEdit.notes || '');
      } else {
        setName('');
        setSeriesId(seriesList[0]?.id || '');
        setReleaseYear(2026);
        setSegmentNumber(1);
        setColor('');
        setCastingCode('');
        setTierBadge('Mainline');
        setCondition('Carded / Mint');
        setBuyPrice(0);
        setSellPrice(0);
        setQty(1);
        setImageUrl('');
        setIsChase(false);
        setSaleStatus('NFS');
        setNotes('');
      }
      setSelectedCasting(null);
      setPickedVersion(null);
      setVersionFilter('');
      setWikiImageFile('');
      setSuggestions([]);
      setShowSuggestions(false);
      setActiveSuggestion(-1);
      setUploadError('');
    });
    return () => {
      active = false;
      if (blurTimer.current) clearTimeout(blurTimer.current);
    };
  }, [itemToEdit, isOpen, seriesList]);

  const releases = useMemo(() => {
    if (!selectedCasting) return [];
    const q = norm(versionFilter);
    return selectedCasting.v
      .map((v, i) => ({ v, i }))
      .filter(({ v }) => !q || norm(v.slice(0, 4).join(' ')).includes(q))
      .slice(0, 300);
  }, [selectedCasting, versionFilter]);

  const runSuggest = async (value: string) => {
    const q = norm(value);
    if (q.length < 2) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }
    const catalog = await loadCastings();
    const words = q.split(' ');
    const hits: Array<[number, number, Casting]> = [];
    for (const c of catalog) {
      const k = c.k || '';
      if (!words.every((w) => k.includes(w))) continue;
      hits.push([k === q ? 0 : k.startsWith(q) ? 1 : 2, c.n.length, c]);
      if (hits.length > 400) break;
    }
    hits.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    setSuggestions(hits.slice(0, 10).map((h) => h[2]));
    setShowSuggestions(true);
    setActiveSuggestion(-1);
  };

  const handleNameChange = (value: string) => {
    setName(value);
    setSelectedCasting(null);
    setPickedVersion(null);
    setWikiImageFile('');
    void runSuggest(value);
  };

  const pickCasting = (casting: Casting) => {
    setName(casting.n);
    setSelectedCasting(casting);
    setPickedVersion(null);
    setVersionFilter('');
    setSuggestions([]);
    setShowSuggestions(false);
    setActiveSuggestion(-1);
  };

  const fetchWikiImage = async (title: string, file?: string) => {
    setIsLoadingDetails(true);
    try {
      const query = file
        ? `file=${encodeURIComponent(file)}`
        : `title=${encodeURIComponent(title)}`;
      const res = await fetch(`/api/wiki/details?${query}`);
      const data = await res.json();
      if (data.found && data.image_url) {
        setImageUrl(data.image_url);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoadingDetails(false);
    }
  };

  const pickVersion = (index: number) => {
    if (!selectedCasting) return;
    const v = selectedCasting.v[index];
    setPickedVersion(index);

    const year = Number(v[0]);
    if (Number.isFinite(year) && year > 0) setReleaseYear(year);
    setColor(String(v[2] ?? ''));
    setCastingCode(String(v[3] ?? ''));
    setTierBadge(
      v[9] === 2
        ? 'Super Treasure Hunt'
        : v[9] === 1
          ? 'Treasure Hunt'
          : v[7]
            ? 'Silver Series'
            : kindOf(String(v[1] ?? ''))
    );
    setIsChase(Boolean(v[8]));

    const seriesName = String(v[1] ?? '');
    const matchedSeries = seriesList.find((s) => norm(s.name) === norm(seriesName));
    if (matchedSeries) setSeriesId(matchedSeries.id);

    const file = String(v[4] ?? '');
    setWikiImageFile(file);
    void fetchWikiImage(selectedCasting.n, file);
  };

  if (!isOpen) return null;

  const handleNameKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showSuggestions || suggestions.length === 0) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const delta = e.key === 'ArrowDown' ? 1 : -1;
      setActiveSuggestion((prev) => (prev + delta + suggestions.length) % suggestions.length);
    } else if (e.key === 'Enter' && activeSuggestion >= 0) {
      e.preventDefault();
      pickCasting(suggestions[activeSuggestion]);
    } else if (e.key === 'Escape') {
      setShowSuggestions(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const itemData: CollectionItem = {
      id: itemToEdit?.id || `c-${Date.now()}`,
      name: name.trim(),
      series_id: seriesId,
      release_year: Number(releaseYear),
      segment_number: Number(segmentNumber),
      color: color.trim() || 'Standard',
      scale: '1:64',
      condition: condition.trim() || 'Carded / Mint',
      tier_badge: tierBadge,
      casting_code: castingCode.trim() || undefined,
      buy_price: Number(buyPrice) || 0,
      sell_price: Number(sellPrice) || 0,
      qty: Math.max(1, Number(qty) || 1),
      is_for_sale: saleStatus === 'For Sale',
      sale_status: saleStatus,
      is_chase: isChase,
      is_favorite: itemToEdit?.is_favorite ?? false,
      image_url: imageUrl || '/cars/erikenstein_rod.png',
      notes: notes.trim(),
      updated_at: new Date().toISOString(),
    };

    onSave(itemData);
    onClose();
  };

  const kindOptions = KIND_OPTIONS.includes(tierBadge) ? KIND_OPTIONS : [tierBadge, ...KIND_OPTIONS];
  const conditionOptions = CONDITION_OPTIONS.includes(condition)
    ? CONDITION_OPTIONS
    : [condition, ...CONDITION_OPTIONS];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/80 backdrop-blur-md animate-in fade-in duration-150">
      <div className="bg-[#12141c] border border-white/[0.08] w-full max-w-3xl rounded-2xl p-5 flex flex-col max-h-[90vh] overflow-y-auto shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-white/[0.06]">
          <div className="flex items-center gap-2">
            {isEditing ? (
              <Edit2 className="w-4 h-4 text-amber-400" />
            ) : (
              <PlusCircle className="w-4 h-4 text-white" />
            )}
            <h2 className="text-white font-semibold text-sm uppercase tracking-wider">
              {isEditing ? 'Edit vehicle & prices' : 'Add new vehicle'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/[0.06] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4">
          <div className="grid gap-4 md:grid-cols-[220px_1fr]">
            {/* Photo column */}
            <div className="flex flex-col gap-2">
              <div className="relative w-full aspect-[4/3] bg-white rounded-xl overflow-hidden border border-[#242735] shadow-inner flex items-center justify-center">
                {imageUrl ? (
                  <Image
                    src={imageUrl}
                    alt="preview"
                    fill
                    className="object-contain p-2"
                    unoptimized
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <ImageIcon className="w-8 h-8 text-slate-400" />
                )}
                {isLoadingDetails && (
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                    <Loader2 className="w-5 h-5 text-white animate-spin" />
                  </div>
                )}
              </div>

              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileUpload}
                accept="image/png,image/jpeg,image/webp,image/jpg"
                className="hidden"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
                className="w-full bg-[#1e222f] hover:bg-[#2b3042] text-white border border-[#2c3144] py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-all disabled:opacity-60"
              >
                {isUploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5 text-blue-400" />}
                <span>{isUploading ? 'Uploading…' : 'Choose photo'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const next = prompt('Enter image URL:', imageUrl);
                  if (next !== null) setImageUrl(next.trim());
                }}
                className="w-full bg-[#16181f] hover:bg-[#1f222e] text-slate-300 border border-[#242735] py-1.5 rounded-lg text-[11px] font-medium transition-colors"
              >
                Paste image URL
              </button>

              <p className="text-[10px] leading-relaxed text-slate-500">
                Photo auto-fills from the Hot Wheels Wiki when you pick a release. Upload your own only if the wiki has none.
              </p>

              {wikiImageFile && (
                <a
                  href={wikiFileUrl(wikiImageFile)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[10px] text-[#ff8a5c] hover:text-[#ff5a1f] underline underline-offset-2 truncate"
                  title={wikiImageFile}
                >
                  Wiki image source
                </a>
              )}

              {uploadError && <p className="text-[10px] text-red-400 font-medium">{uploadError}</p>}
            </div>

            {/* Fields column */}
            <div className="flex flex-col gap-3">
              {/* Name with casting autocomplete */}
              <div className="relative">
                <label className={labelClass}>Model / casting name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  onKeyDown={handleNameKeyDown}
                  onFocus={() => {
                    void loadCastings();
                    if (suggestions.length > 0) setShowSuggestions(true);
                  }}
                  onBlur={() => {
                    blurTimer.current = setTimeout(() => setShowSuggestions(false), 120);
                  }}
                  autoComplete="off"
                  role="combobox"
                  aria-expanded={showSuggestions}
                  aria-controls="casting-suggestions"
                  aria-autocomplete="list"
                  className={fieldClass}
                  placeholder="e.g. Nissan Skyline GT-R"
                />

                {showSuggestions && (
                  <div
                    id="casting-suggestions"
                    role="listbox"
                    className="absolute z-20 mt-1 left-0 right-0 max-h-64 overflow-y-auto bg-[#161822] border border-white/[0.1] rounded-lg shadow-xl divide-y divide-white/[0.04]"
                    onMouseDown={(e) => e.preventDefault()}
                  >
                    {suggestions.length === 0 ? (
                      <div className="px-3 py-2 text-[11px] text-slate-500">
                        Not in the wiki catalog. Fill the series manually.
                      </div>
                    ) : (
                      suggestions.map((casting, i) => (
                        <button
                          key={`${casting.n}-${i}`}
                          type="button"
                          role="option"
                          aria-selected={i === activeSuggestion}
                          onMouseEnter={() => setActiveSuggestion(i)}
                          onClick={() => pickCasting(casting)}
                          className={`w-full text-left px-3 py-2 transition-colors flex items-center justify-between gap-3 ${
                            i === activeSuggestion ? 'bg-white/[0.08]' : 'hover:bg-white/[0.05]'
                          }`}
                        >
                          <span className="text-xs text-white font-medium truncate">{casting.n}</span>
                          <span className="text-[10px] text-slate-400 font-mono shrink-0">
                            {casting.y ? `${casting.y} · ` : ''}
                            {casting.v.length} releases
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>

              {/* Version picker */}
              {selectedCasting && (
                <div className="bg-[#0b0c10] border border-white/[0.06] rounded-xl p-3 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] text-slate-400">
                      {selectedCasting.v.length} releases on the wiki · pick the one you own
                    </span>
                    <input
                      type="text"
                      value={versionFilter}
                      onChange={(e) => setVersionFilter(e.target.value)}
                      placeholder="Filter year / series…"
                      className="w-40 bg-[#161822] border border-white/[0.08] rounded-lg px-2 py-1 text-[10px] text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5a1f]/70"
                    />
                  </div>

                  <div className="max-h-48 overflow-y-auto divide-y divide-white/[0.04] rounded-lg border border-white/[0.05]">
                    {releases.length === 0 ? (
                      <div className="px-3 py-2 text-[11px] text-slate-500">No matching releases.</div>
                    ) : (
                      releases.map(({ v, i }) => (
                        <button
                          key={i}
                          type="button"
                          aria-pressed={pickedVersion === i}
                          onClick={() => pickVersion(i)}
                          className={`w-full text-left px-3 py-1.5 flex items-center gap-2 transition-colors ${
                            pickedVersion === i ? 'bg-[#ff5a1f]/15' : 'hover:bg-white/[0.05]'
                          }`}
                        >
                          <span className="text-[11px] text-white font-mono w-10 shrink-0">{String(v[0] ?? '')}</span>
                          <span className="flex-1 min-w-0">
                            <span className="text-[11px] text-slate-200 block truncate">
                              {String(v[1] ?? '')}
                              {v[7] ? <span className="ml-1 text-[9px] text-slate-400 border border-slate-600 rounded px-1">Silver</span> : null}
                              {v[9] ? (
                                <span className="ml-1 text-[9px] text-amber-300 border border-amber-500/50 rounded px-1">
                                  {v[9] === 2 ? 'STH' : 'TH'}
                                </span>
                              ) : null}
                              {v[8] ? (
                                <span className="ml-1 text-[9px] text-fuchsia-300 border border-fuchsia-500/50 rounded px-1">Chase</span>
                              ) : null}
                            </span>
                            <span className="text-[10px] text-slate-500 block truncate">{String(v[2] ?? '')}</span>
                          </span>
                          <span className="text-[10px] text-slate-500 font-mono shrink-0">{String(v[3] ?? '')}</span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelClass}>Series</label>
                  <input
                    type="text"
                    list="series-options"
                    value={seriesId}
                    onChange={(e) => setSeriesId(e.target.value)}
                    placeholder="e.g. HW J-Imports"
                    className={fieldClass}
                  />
                  <datalist id="series-options">
                    {seriesList.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className={labelClass}>Year</label>
                  <input
                    type="number"
                    value={releaseYear}
                    onChange={(e) => setReleaseYear(Number(e.target.value))}
                    className={`${fieldClass} font-mono`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelClass}>Color</label>
                  <input
                    type="text"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    placeholder="e.g. Spectraflame blue"
                    className={fieldClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Toy code</label>
                  <input
                    type="text"
                    value={castingCode}
                    onChange={(e) => setCastingCode(e.target.value)}
                    placeholder="e.g. HKJ12"
                    className={`${fieldClass} font-mono`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelClass}>Kind</label>
                  <select value={tierBadge} onChange={(e) => setTierBadge(e.target.value)} className={fieldClass}>
                    {kindOptions.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Condition</label>
                  <select value={condition} onChange={(e) => setCondition(e.target.value)} className={fieldClass}>
                    {conditionOptions.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelClass}>Status</label>
                  <select
                    value={saleStatus}
                    onChange={(e) => setSaleStatus(e.target.value as SaleStatus)}
                    className={fieldClass}
                  >
                    {SALE_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Quantity</label>
                  <input
                    type="number"
                    min="1"
                    value={qty}
                    onChange={(e) => setQty(Number(e.target.value))}
                    className={`${fieldClass} font-mono`}
                  />
                </div>
              </div>

              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isChase}
                  onChange={(e) => setIsChase(e.target.checked)}
                  className="w-4 h-4 mt-0.5 rounded accent-[#ff5a1f]"
                />
                <span className="text-xs text-slate-300">
                  <span className="font-semibold text-white">Chase</span> — rare variant within the series
                </span>
              </label>

              <div>
                <label className={labelClass}>Market price / unit</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-xs font-mono">Rp</span>
                  <input
                    type="number"
                    value={sellPrice}
                    onChange={(e) => setSellPrice(Number(e.target.value))}
                    className={`${fieldClass} pl-9 font-mono`}
                  />
                </div>
              </div>

              <div>
                <label className={labelClass}>Notes</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                  placeholder="e.g. Flawless blister card, Real Riders wheels"
                  className={`${fieldClass} resize-none`}
                />
              </div>

              {/* Private cost — kept so editing never zeroes buy_price */}
              <div className="p-2.5 bg-[#0b0c10] rounded-xl border border-white/[0.06] flex items-center gap-2">
                <label className="text-[10px] font-bold text-red-400 uppercase shrink-0">Cost (private)</label>
                <div className="relative flex-1">
                  <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500 text-[11px] font-mono">Rp</span>
                  <input
                    type="number"
                    value={buyPrice}
                    onChange={(e) => setBuyPrice(Number(e.target.value))}
                    className="w-full bg-[#1a1d26] border border-red-900/30 rounded-lg pl-8 pr-2.5 py-1.5 text-xs text-white font-mono focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5a1f]/70 focus:border-red-500"
                  />
                </div>
                <span className="text-[10px] font-mono font-bold text-emerald-400 shrink-0">
                  +Rp {((Number(sellPrice) || 0) - (Number(buyPrice) || 0)).toLocaleString('id-ID')}
                </span>
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="w-full bg-white hover:bg-neutral-200 text-black font-semibold py-2.5 rounded-xl text-xs active:scale-95 transition-all shadow-md uppercase tracking-wider"
          >
            {isEditing ? 'Save changes' : 'Add to garage'}
          </button>
        </form>
      </div>
    </div>
  );
};
