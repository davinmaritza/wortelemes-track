import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/server';
import { isAdminRequest } from '@/lib/auth';
import { rejectIfWriteRateLimited } from '@/lib/rate-limit';
import { CollectionItem, Series } from '@/types/diecast';

type CollectionRow = {
  id: string;
  series_id: string | null;
  series: Series | null;
  name: string;
  casting_code: string | null;
  release_year: number;
  segment_number: number;
  color: string;
  scale: string;
  condition: string;
  tier_badge: string;
  sell_price: number | string;
  buy_price: number | string | null;
  qty: number;
  is_for_sale: boolean;
  is_chase: boolean | null;
  sale_status: string | null;
  is_favorite: boolean;
  image_url: string;
  wiki_url: string | null;
  notes: string | null;
  created_at?: string;
  updated_at?: string;
};

// GET /api/inventory - Retrieve all diecast collections
export async function GET(req: NextRequest) {
  try {
    const isAdmin = isAdminRequest(req);
    if (!supabaseAdmin) {
      return NextResponse.json({ success: true, data: [], source: 'unconfigured' });
    }

    const { data, error } = await supabaseAdmin
      .from('collections')
      .select(`
        *,
        series:series_id (*)
      `)
      .order('release_year', { ascending: false })
      .order('segment_number', { ascending: true });

    if (error) {
      console.error('Supabase query error in GET /api/inventory:', error);
      return NextResponse.json({ success: true, data: [], error: error.message, source: 'error' });
    }

    // Private fields are included only for an authenticated admin request.
    const items: CollectionItem[] = ((data || []) as CollectionRow[]).map((row) => ({
      id: row.id,
      series_id: row.series_id || undefined,
      series: row.series || undefined,
      name: row.name,
      casting_code: row.casting_code || undefined,
      release_year: row.release_year,
      segment_number: row.segment_number,
      color: row.color,
      scale: row.scale,
      condition: row.condition,
      tier_badge: row.tier_badge,
      sell_price: Number(row.sell_price) || 0,
      qty: Number(row.qty) || 1,
      is_for_sale: Boolean(row.is_for_sale),
      is_chase: Boolean(row.is_chase),
      sale_status: (row.sale_status as CollectionItem['sale_status']) || 'NFS',
      is_favorite: Boolean(row.is_favorite),
      image_url: row.image_url,
      ...(isAdmin
        ? {
            buy_price: row.buy_price !== null ? Number(row.buy_price) : undefined,
            wiki_url: row.wiki_url || undefined,
            notes: row.notes || undefined,
            created_at: row.created_at,
            updated_at: row.updated_at,
          }
        : {}),
    }));

    return NextResponse.json({ success: true, data: items, source: 'supabase' });
  } catch (err: unknown) {
    console.error('Unexpected error in GET /api/inventory:', err);
    return NextResponse.json({ success: true, data: [], source: 'error' });
  }
}

// POST /api/inventory - Upsert one or multiple diecast items
export async function POST(req: NextRequest) {
  try {
    const limited = await rejectIfWriteRateLimited(req);
    if (limited) return limited;
    if (!isAdminRequest(req)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (!supabaseAdmin) {
      return NextResponse.json({ error: 'Database client not configured' }, { status: 503 });
    }

    const body = await req.json();
    const isArray = Array.isArray(body);
    const items: CollectionItem[] = isArray ? body : [body];

    if (items.length === 0) {
      const { error } = await supabaseAdmin.from('collections').delete().neq('id', '');
      if (error) {
        console.error('Supabase clear error in POST /api/inventory:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      return NextResponse.json({ success: true, count: 0, data: [] });
    }

    const records = items.map((item) => {
      const saleStatus = item.sale_status || (item.is_for_sale ? 'For Sale' : 'NFS');
      return {
        id: item.id || `car-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        series_id: item.series_id || null,
        name: item.name,
        casting_code: item.casting_code || null,
        release_year: item.release_year || 2026,
        segment_number: item.segment_number || 1,
        color: item.color || 'Standard',
        scale: item.scale || '1:64',
        condition: item.condition || 'Carded / Mint',
        tier_badge: item.tier_badge || 'Mainline',
        buy_price: item.buy_price !== undefined ? item.buy_price : 0,
        sell_price: item.sell_price || 0,
        qty: item.qty || 1,
        is_for_sale: saleStatus === 'For Sale',
        is_chase: item.is_chase === true,
        sale_status: saleStatus,
        is_favorite: item.is_favorite !== undefined ? item.is_favorite : false,
        image_url: item.image_url,
        wiki_url: item.wiki_url || null,
        notes: item.notes || null,
        updated_at: new Date().toISOString(),
      };
    });

    // `series` is an FK target; create any missing rows so a free-text series survives the write.
    const seriesIds = Array.from(
      new Set(records.map((r) => r.series_id).filter((s): s is string => Boolean(s)))
    );
    if (seriesIds.length > 0) {
      const { error: seriesError } = await supabaseAdmin
        .from('series')
        .upsert(
          seriesIds.map((id) => ({ id, name: id })),
          { onConflict: 'id', ignoreDuplicates: true }
        );
      if (seriesError) {
        console.error('Supabase series upsert error in POST /api/inventory:', seriesError);
        return NextResponse.json({ error: seriesError.message }, { status: 500 });
      }
    }

    const { data, error } = await supabaseAdmin
      .from('collections')
      .upsert(records, { onConflict: 'id' })
      .select();

    if (error) {
      console.error('Supabase upsert error in POST /api/inventory:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, count: data?.length || 0, data });
  } catch (err: unknown) {
    console.error('Error handling POST /api/inventory:', err);
    return NextResponse.json({ error: err instanceof Error ? err.message || 'Failed to upsert item' : 'Failed to upsert item' }, { status: 500 });
  }
}

// DELETE /api/inventory?id=xyz - Remove an item
export async function DELETE(req: NextRequest) {
  try {
    const limited = await rejectIfWriteRateLimited(req);
    if (limited) return limited;
    if (!isAdminRequest(req)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (!supabaseAdmin) {
      return NextResponse.json({ error: 'Database client not configured' }, { status: 503 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Missing item ID parameter' }, { status: 400 });
    }

    const { error } = await supabaseAdmin
      .from('collections')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Supabase delete error in DELETE /api/inventory:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, deletedId: id });
  } catch (err: unknown) {
    console.error('Error handling DELETE /api/inventory:', err);
    return NextResponse.json({ error: err instanceof Error ? err.message || 'Failed to delete item' : 'Failed to delete item' }, { status: 500 });
  }
}
