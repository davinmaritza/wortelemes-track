-- Wortelemes Collections - Comprehensive Database Schema Migration
-- Run this in Supabase SQL Editor

-- 1. Create Series Table
CREATE TABLE IF NOT EXISTS public.series (
    id TEXT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    year INT DEFAULT 2026,
    category VARCHAR(100) DEFAULT 'Mainline',
    pantone_code VARCHAR(50),
    total_in_set INT DEFAULT 6,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Create Collections (Diecast Inventory) Table
CREATE TABLE IF NOT EXISTS public.collections (
    id TEXT PRIMARY KEY,
    series_id TEXT REFERENCES public.series(id) ON DELETE SET NULL,
    name VARCHAR(255) NOT NULL,
    casting_code VARCHAR(50),
    release_year INT DEFAULT 2026,
    segment_number INT DEFAULT 1,
    color VARCHAR(100) DEFAULT 'Standard',
    scale VARCHAR(20) DEFAULT '1:64',
    condition VARCHAR(50) DEFAULT 'Carded / Mint',
    tier_badge VARCHAR(50) DEFAULT 'Mainline',
    buy_price NUMERIC(12, 2) DEFAULT 0,
    sell_price NUMERIC(12, 2) DEFAULT 0,
    qty INT DEFAULT 1,
    is_for_sale BOOLEAN DEFAULT false,
    is_favorite BOOLEAN DEFAULT false,
    image_url TEXT,
    wiki_url TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 3. Create News / Journal Articles Table
CREATE TABLE IF NOT EXISTS public.news_articles (
    id TEXT PRIMARY KEY,
    category VARCHAR(100) NOT NULL,
    title TEXT NOT NULL,
    excerpt TEXT,
    content TEXT,
    date VARCHAR(50),
    read_time VARCHAR(50),
    tag VARCHAR(50),
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 4. Create Upcoming Drops Table
CREATE TABLE IF NOT EXISTS public.upcoming_drops (
    id TEXT PRIMARY KEY,
    month VARCHAR(50) NOT NULL,
    date VARCHAR(50) NOT NULL,
    model TEXT NOT NULL,
    series TEXT,
    status VARCHAR(50) DEFAULT 'Upcoming',
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 5. Create Collector Profile Table (Single row key-value / json store)
CREATE TABLE IF NOT EXISTS public.collector_profile (
    id TEXT PRIMARY KEY DEFAULT 'default',
    data JSONB NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 6. Enable Row Level Security (RLS) & Set Permissive Public Access
ALTER TABLE public.series ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.news_articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.upcoming_drops ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.collector_profile ENABLE ROW LEVEL SECURITY;

-- Series Policies
DROP POLICY IF EXISTS "Public read series" ON public.series;
CREATE POLICY "Public read series" ON public.series FOR SELECT USING (true);
DROP POLICY IF EXISTS "Public write series" ON public.series;
CREATE POLICY "Public write series" ON public.series FOR ALL USING (true);

-- Collections Policies
DROP POLICY IF EXISTS "Public read collections" ON public.collections;
CREATE POLICY "Public read collections" ON public.collections FOR SELECT USING (true);
DROP POLICY IF EXISTS "Public write collections" ON public.collections;
CREATE POLICY "Public write collections" ON public.collections FOR ALL USING (true);

-- News Articles Policies
DROP POLICY IF EXISTS "Public read news_articles" ON public.news_articles;
CREATE POLICY "Public read news_articles" ON public.news_articles FOR SELECT USING (true);
DROP POLICY IF EXISTS "Public write news_articles" ON public.news_articles;
CREATE POLICY "Public write news_articles" ON public.news_articles FOR ALL USING (true);

-- Upcoming Drops Policies
DROP POLICY IF EXISTS "Public read upcoming_drops" ON public.upcoming_drops;
CREATE POLICY "Public read upcoming_drops" ON public.upcoming_drops FOR SELECT USING (true);
DROP POLICY IF EXISTS "Public write upcoming_drops" ON public.upcoming_drops;
CREATE POLICY "Public write upcoming_drops" ON public.upcoming_drops FOR ALL USING (true);

-- Collector Profile Policies
DROP POLICY IF EXISTS "Public read collector_profile" ON public.collector_profile;
CREATE POLICY "Public read collector_profile" ON public.collector_profile FOR SELECT USING (true);
DROP POLICY IF EXISTS "Public write collector_profile" ON public.collector_profile;
CREATE POLICY "Public write collector_profile" ON public.collector_profile FOR ALL USING (true);
