-- Run once in the Wortelemes Supabase SQL editor, after schema.sql.
-- Learning is isolated from the existing collections tables. No sample data is inserted.
BEGIN;

CREATE TABLE IF NOT EXISTS public.learning_modules (
    id TEXT PRIMARY KEY,
    data JSONB NOT NULL CHECK (jsonb_typeof(data) = 'object' AND data->>'id' = id),
    sort_order INTEGER NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.learning_media (
    id TEXT PRIMARY KEY,
    data JSONB NOT NULL CHECK (jsonb_typeof(data) = 'object' AND data->>'id' = id),
    bytes BIGINT NOT NULL CHECK (bytes > 0 AND bytes <= 536870912),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.learning_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_media ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.learning_modules, public.learning_media FROM anon, authenticated;
GRANT ALL ON public.learning_modules, public.learning_media TO service_role;

-- All attachment/quota mutations share a transaction lock, including across server instances.
CREATE OR REPLACE FUNCTION public.reserve_learning_media(p_media JSONB)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE total BIGINT;
BEGIN
    PERFORM pg_advisory_xact_lock(824621);
    SELECT COALESCE(sum(bytes), 0) INTO total FROM public.learning_media;
    IF total + (p_media->>'size')::BIGINT > 1073741824 THEN RAISE EXCEPTION 'quota_exceeded'; END IF;
    IF p_media->>'status' <> 'pending' THEN RAISE EXCEPTION 'invalid_media'; END IF;
    INSERT INTO public.learning_media (id, data, bytes) VALUES (p_media->>'id', p_media, (p_media->>'size')::BIGINT);
END;
$$;

CREATE OR REPLACE FUNCTION public.save_learning_module(p_module JSONB)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    PERFORM pg_advisory_xact_lock(824621);
    IF EXISTS (
        SELECT 1 FROM jsonb_array_elements_text(p_module->'mediaIds') AS item(id)
        WHERE NOT EXISTS (SELECT 1 FROM public.learning_media m WHERE m.id = item.id AND m.data->>'status' = 'ready')
    ) THEN RAISE EXCEPTION 'invalid_media'; END IF;
    INSERT INTO public.learning_modules (id, data, sort_order)
    VALUES (p_module->>'id', p_module, (p_module->>'order')::INTEGER)
    ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, sort_order = EXCLUDED.sort_order, updated_at = now();
END;
$$;

CREATE OR REPLACE FUNCTION public.complete_learning_media(p_id TEXT)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    PERFORM pg_advisory_xact_lock(824621);
    IF NOT EXISTS (SELECT 1 FROM public.learning_media WHERE id = p_id AND data->>'status' IN ('pending','ready')) THEN RAISE EXCEPTION 'invalid_media'; END IF;
    UPDATE public.learning_media SET data = jsonb_set(data, '{status}', '"ready"') WHERE id = p_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.begin_learning_media_delete(p_id TEXT)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    PERFORM pg_advisory_xact_lock(824621);
    IF EXISTS (SELECT 1 FROM public.learning_modules WHERE data->'mediaIds' ? p_id) THEN RAISE EXCEPTION 'media_in_use'; END IF;
    UPDATE public.learning_media SET data = jsonb_set(data, '{status}', '"deleting"') WHERE id = p_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.remove_learning_media(p_id TEXT)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    PERFORM pg_advisory_xact_lock(824621);
    IF EXISTS (SELECT 1 FROM public.learning_modules WHERE data->'mediaIds' ? p_id) THEN RAISE EXCEPTION 'media_in_use'; END IF;
    DELETE FROM public.learning_media WHERE id = p_id;
END;
$$;

REVOKE ALL ON FUNCTION public.reserve_learning_media(JSONB), public.save_learning_module(JSONB), public.complete_learning_media(TEXT), public.begin_learning_media_delete(TEXT), public.remove_learning_media(TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_learning_media(JSONB), public.save_learning_module(JSONB), public.complete_learning_media(TEXT), public.begin_learning_media_delete(TEXT), public.remove_learning_media(TEXT) TO service_role;
COMMIT;
