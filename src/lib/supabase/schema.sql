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
    is_chase BOOLEAN DEFAULT false,
    sale_status VARCHAR(20) DEFAULT 'NFS',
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

-- Read-only public policies. Writes go through server routes with the service-role key.
DROP POLICY IF EXISTS "Public read series" ON public.series;
CREATE POLICY "Public read series" ON public.series FOR SELECT USING (true);
DROP POLICY IF EXISTS "Public read collections" ON public.collections;
CREATE POLICY "Public read collections" ON public.collections FOR SELECT USING (true);
DROP POLICY IF EXISTS "Public read news_articles" ON public.news_articles;
CREATE POLICY "Public read news_articles" ON public.news_articles FOR SELECT USING (true);
DROP POLICY IF EXISTS "Public read upcoming_drops" ON public.upcoming_drops;
CREATE POLICY "Public read upcoming_drops" ON public.upcoming_drops FOR SELECT USING (true);
DROP POLICY IF EXISTS "Public read collector_profile" ON public.collector_profile;
CREATE POLICY "Public read collector_profile" ON public.collector_profile FOR SELECT USING (true);

-- Market price reference snapshots (admin-entered, no external scraping)
CREATE TABLE IF NOT EXISTS public.market_price_snapshots (
    id TEXT PRIMARY KEY,
    casting_code TEXT NOT NULL,
    source TEXT NOT NULL,
    price NUMERIC(12, 2) NOT NULL,
    note TEXT,
    captured_at TIMESTAMPTZ DEFAULT now(),
    created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS market_price_snapshots_casting_code_idx ON public.market_price_snapshots (casting_code);
ALTER TABLE public.market_price_snapshots ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public read market prices" ON public.market_price_snapshots;
CREATE POLICY "Public read market prices" ON public.market_price_snapshots FOR SELECT USING (true);

-- Shared rate limit counters for auth and write endpoints
CREATE TABLE IF NOT EXISTS public.rate_limit_counters (
    key TEXT PRIMARY KEY,
    attempts INTEGER NOT NULL DEFAULT 0,
    window_start TIMESTAMPTZ NOT NULL DEFAULT now()
);
REVOKE ALL ON public.rate_limit_counters FROM anon, authenticated;
CREATE OR REPLACE FUNCTION public.consume_rate_limit(p_key TEXT, p_max INTEGER, p_window_ms BIGINT)
RETURNS TABLE(allowed BOOLEAN, remaining INTEGER, reset_at TIMESTAMPTZ)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_row public.rate_limit_counters%ROWTYPE;
    v_now TIMESTAMPTZ := now();
    v_interval INTERVAL := (p_window_ms || ' milliseconds')::INTERVAL;
BEGIN
    SELECT * INTO v_row FROM public.rate_limit_counters WHERE key = p_key FOR UPDATE;
    IF NOT FOUND THEN
        INSERT INTO public.rate_limit_counters (key, attempts, window_start) VALUES (p_key, 1, v_now);
        RETURN QUERY SELECT TRUE, p_max - 1, v_now + v_interval;
        RETURN;
    END IF;
    IF v_row.window_start + v_interval < v_now THEN
        UPDATE public.rate_limit_counters SET attempts = 1, window_start = v_now WHERE key = p_key;
        RETURN QUERY SELECT TRUE, p_max - 1, v_now + v_interval;
    ELSIF v_row.attempts >= p_max THEN
        RETURN QUERY SELECT FALSE, 0, v_row.window_start + v_interval;
    ELSE
        UPDATE public.rate_limit_counters SET attempts = v_row.attempts + 1 WHERE key = p_key;
        RETURN QUERY SELECT TRUE, p_max - v_row.attempts - 1, v_row.window_start + v_interval;
    END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.consume_rate_limit(TEXT, INTEGER, BIGINT) FROM anon, public;

-- Realtime publication
DO $$
DECLARE t TEXT;
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
        CREATE PUBLICATION supabase_realtime;
    END IF;
    FOREACH t IN ARRAY ARRAY['collections','market_price_snapshots','news_articles','upcoming_drops','collector_profile'] LOOP
        IF NOT EXISTS (
            SELECT 1 FROM pg_publication_tables
            WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = t
        ) THEN
            EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', t);
        END IF;
    END LOOP;
END $$;
