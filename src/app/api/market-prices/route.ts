import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/server';
import { isAdminRequest } from '@/lib/auth';
import { rejectIfWriteRateLimited } from '@/lib/rate-limit';
import { MarketPriceSnapshot } from '@/types/diecast';

type PriceRow = {
  id: string;
  casting_code: string;
  source: string;
  price: number | string;
  note: string | null;
  captured_at: string | null;
};

export async function GET(req: NextRequest) {
  if (!supabaseAdmin) {
    return NextResponse.json({ success: true, data: [], source: 'unconfigured' });
  }

  const casting = new URL(req.url).searchParams.get('casting');
  let query = supabaseAdmin.from('market_price_snapshots').select('*').order('captured_at', { ascending: false });
  if (casting) query = query.eq('casting_code', casting);

  const { data, error } = await query;
  if (error) {
    console.error('Supabase market price query error:', error);
    return NextResponse.json({ success: true, data: [], source: 'error' });
  }

  const items: MarketPriceSnapshot[] = ((data || []) as PriceRow[]).map((row) => ({
    id: row.id,
    casting_code: row.casting_code,
    source: row.source,
    price: Number(row.price) || 0,
    note: row.note || undefined,
    captured_at: row.captured_at || undefined,
  }));

  return NextResponse.json({ success: true, data: items, source: 'supabase' });
}

export async function POST(req: NextRequest) {
  const limited = await rejectIfWriteRateLimited(req);
  if (limited) return limited;
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!supabaseAdmin) {
    return NextResponse.json({ error: 'Database client not configured' }, { status: 503 });
  }

  try {
    const body = await req.json();
    const castingCode = typeof body.casting_code === 'string' ? body.casting_code.trim() : '';
    const source = typeof body.source === 'string' ? body.source.trim() : '';
    const price = Number(body.price);

    if (!castingCode || !source || !Number.isFinite(price) || price <= 0) {
      return NextResponse.json({ error: 'Data harga tidak valid' }, { status: 422 });
    }

    const record = {
      id: `price-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      casting_code: castingCode,
      source,
      price,
      note: typeof body.note === 'string' ? body.note.trim() || null : null,
      captured_at: new Date().toISOString(),
    };

    const { error } = await supabaseAdmin.from('market_price_snapshots').upsert(record, { onConflict: 'id' });
    if (error) {
      console.error('Supabase market price upsert error:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, data: record });
  } catch (error: unknown) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message || 'Failed to save price' : 'Failed to save price' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const limited = await rejectIfWriteRateLimited(req);
  if (limited) return limited;
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!supabaseAdmin) {
    return NextResponse.json({ error: 'Database client not configured' }, { status: 503 });
  }

  const id = new URL(req.url).searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

  const { error } = await supabaseAdmin.from('market_price_snapshots').delete().eq('id', id);
  if (error) {
    console.error('Supabase market price delete error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ success: true, deletedId: id });
}
