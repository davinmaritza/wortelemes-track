import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/server';
import { isAdminRequest } from '@/lib/auth';
import { rejectIfWriteRateLimited } from '@/lib/rate-limit';
import { CollectorProfile } from '@/types/diecast';

const emptyProfile: CollectorProfile = {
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

// GET /api/profile
export async function GET() {
  try {
    if (!supabaseAdmin) {
      return NextResponse.json({ success: true, profile: emptyProfile, source: 'unconfigured' });
    }

    const { data, error } = await supabaseAdmin
      .from('collector_profile')
      .select('data')
      .eq('id', 'default')
      .single();

    if (error || !data?.data) {
      return NextResponse.json({ success: true, profile: emptyProfile, source: 'empty' });
    }

    return NextResponse.json({ success: true, profile: data.data, source: 'supabase' });
  } catch (err: unknown) {
    console.error('Error in GET /api/profile:', err);
    return NextResponse.json({ success: true, profile: emptyProfile, source: 'error' });
  }
}

// POST /api/profile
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

    const profile: CollectorProfile = await req.json();

    const { data, error } = await supabaseAdmin
      .from('collector_profile')
      .upsert(
        {
          id: 'default',
          data: profile,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'id' }
      )
      .select();

    if (error) throw error;

    return NextResponse.json({ success: true, data });
  } catch (err: unknown) {
    console.error('Error handling POST /api/profile:', err);
    return NextResponse.json({ error: err instanceof Error ? err.message || 'Failed to update profile' : 'Failed to update profile' }, { status: 500 });
  }
}
