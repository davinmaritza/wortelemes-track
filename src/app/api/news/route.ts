import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/server';
import { isAdminRequest } from '@/lib/auth';
import { rejectIfWriteRateLimited } from '@/lib/rate-limit';
import { ArticleItem, UpcomingDropItem } from '@/types/diecast';

type ArticleRow = {
  id: string;
  category: string;
  title: string;
  excerpt: string | null;
  content: string | null;
  date: string | null;
  read_time: string | null;
  tag: string | null;
};

type DropRow = {
  id: string;
  month: string;
  date: string;
  model: string;
  series: string | null;
  status: string | null;
};

// GET /api/news - Retrieve articles and drops
export async function GET() {
  try {
    if (!supabaseAdmin) {
      return NextResponse.json({
        success: true,
        articles: [],
        drops: [],
        source: 'unconfigured',
      });
    }

    const [articlesRes, dropsRes] = await Promise.all([
      supabaseAdmin.from('news_articles').select('*').order('created_at', { ascending: false }),
      supabaseAdmin.from('upcoming_drops').select('*').order('created_at', { ascending: true }),
    ]);

    const articles: ArticleItem[] = ((articlesRes.data || []) as ArticleRow[]).map((r) => ({
          id: r.id,
          category: r.category,
          title: r.title,
          excerpt: r.excerpt || '',
          content: r.content || '',
          date: r.date || '',
          readTime: r.read_time || '3 min read',
          tag: r.tag || 'News',
        }));

    const drops: UpcomingDropItem[] = ((dropsRes.data || []) as DropRow[]).map((r) => ({
          id: r.id,
          month: r.month,
          date: r.date,
          model: r.model,
          series: r.series || '',
          status: r.status || 'Upcoming',
        }));

    return NextResponse.json({
      success: true,
      articles,
      drops,
      source: 'supabase',
    });
  } catch (err: unknown) {
    console.error('Error in GET /api/news:', err);
    return NextResponse.json({
      success: true,
      articles: [],
      drops: [],
      source: 'error',
    });
  }
}

// POST /api/news - Upsert article or drop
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
    const type = body.type; // 'article' | 'drop'

    if (type === 'article') {
      const art: ArticleItem = body.data;
      const record = {
        id: art.id || `art-${Date.now()}`,
        category: art.category,
        title: art.title,
        excerpt: art.excerpt,
        content: art.content,
        date: art.date,
        read_time: art.readTime,
        tag: art.tag,
      };

      const { data, error } = await supabaseAdmin
        .from('news_articles')
        .upsert(record, { onConflict: 'id' })
        .select();

      if (error) throw error;
      return NextResponse.json({ success: true, data });
    } else if (type === 'drop') {
      const drop: UpcomingDropItem = body.data;
      const record = {
        id: drop.id || `drop-${Date.now()}`,
        month: drop.month,
        date: drop.date,
        model: drop.model,
        series: drop.series || null,
        status: drop.status || 'Upcoming',
      };

      const { data, error } = await supabaseAdmin
        .from('upcoming_drops')
        .upsert(record, { onConflict: 'id' })
        .select();

      if (error) throw error;
      return NextResponse.json({ success: true, data });
    }

    return NextResponse.json({ error: 'Invalid type parameter (expected article or drop)' }, { status: 400 });
  } catch (err: unknown) {
    console.error('Error handling POST /api/news:', err);
    return NextResponse.json({ error: err instanceof Error ? err.message || 'Failed to update news' : 'Failed to update news' }, { status: 500 });
  }
}

// DELETE /api/news?type=article&id=xyz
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
    const type = searchParams.get('type');
    const id = searchParams.get('id');

    if (!id || !type) {
      return NextResponse.json({ error: 'Missing required parameters id and type' }, { status: 400 });
    }

    const table = type === 'article' ? 'news_articles' : 'upcoming_drops';
    const { error } = await supabaseAdmin.from(table).delete().eq('id', id);

    if (error) throw error;

    return NextResponse.json({ success: true, deletedId: id, type });
  } catch (err: unknown) {
    console.error('Error handling DELETE /api/news:', err);
    return NextResponse.json({ error: err instanceof Error ? err.message || 'Failed to delete' : 'Failed to delete' }, { status: 500 });
  }
}
