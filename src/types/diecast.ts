export interface Series {
  id: string;
  name: string;
  year: number;
  category: string;
  pantone_code?: string;
  total_in_set: number;
  created_at?: string;
}

export interface CollectionItem {
  id: string;
  series_id?: string;
  series?: Series;
  name: string;
  casting_code?: string;
  release_year: number;
  segment_number: number;
  color: string;
  scale: string;
  condition: string;
  tier_badge: string; // e.g., 'RLC', 'STH', 'TH', 'Silver Series', 'Hot Wheels XL', 'Mainline'
  
  // Public visible
  sell_price: number;
  qty: number;
  is_for_sale: boolean;
  is_chase?: boolean;
  sale_status?: 'NFS' | 'For Sale' | 'Sold';
  is_favorite: boolean;
  image_url: string;
  wiki_url?: string;

  // Sensitive Admin fields (Stripped for public users)
  buy_price?: number;
  notes?: string;
  created_at?: string;
  updated_at?: string;
}

export interface WikiSearchResult {
  title: string;
  url: string;
  thumbnail?: string;
}

export interface ArticleItem {
  id: string;
  category: string;
  title: string;
  excerpt: string;
  content?: string;
  date: string;
  readTime: string;
  tag: string;
}

export interface UpcomingDropItem {
  id: string;
  month: string;
  date: string;
  model: string;
  series: string;
  status: string;
}

export interface ProfileFaqItem {
  id: string;
  q: string;
  a: string;
}

export interface ProfilePillarItem {
  id: string;
  icon: 'award' | 'package' | 'truck' | 'shield';
  title: string;
  description: string;
}

export interface MarketPriceSnapshot {
  id: string;
  casting_code: string;
  source: string;
  price: number;
  note?: string;
  captured_at?: string;
}

export interface CollectorProfile {
  garageName: string;
  collectorBadge: string;
  bio: string;
  whatsappNumber: string;
  isWhatsAppOrderEnabled?: boolean;
  location: string;
  avatarUrl: string;
  instagramHandle?: string;
  bannerUrl?: string;
  bannerHeadline?: string;
  bannerTagline?: string;
  pillars: ProfilePillarItem[];
  faqs: ProfileFaqItem[];
}

