import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

// POST /api/inventory — Create a new inventory item (purchase)
export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { room_id, name, unit = 'unit', total_purchased, total_cost, paid_by, notes } = await request.json();

  if (!room_id || !name || !total_purchased || !total_cost || !paid_by) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
  }

  // Verify membership
  const { data: membership } = await supabase
    .from('room_members').select('id')
    .eq('room_id', room_id).eq('user_id', user.id).eq('status', 'active').single();
  if (!membership) return NextResponse.json({ error: 'Access denied' }, { status: 403 });

  const { data: item, error } = await supabase
    .from('inventory_items')
    .insert({ room_id, name, unit, total_purchased, total_consumed: 0, total_cost, paid_by, notes: notes || null })
    .select('*, paid_by_user:users!inventory_items_paid_by_fkey(id, name, avatar)')
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data: item });
}

// GET /api/inventory?room_id=xxx — List all inventory items for a room
export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const room_id = searchParams.get('room_id');
  if (!room_id) return NextResponse.json({ error: 'room_id required' }, { status: 400 });

  const { data: items, error } = await supabase
    .from('inventory_items')
    .select('*, paid_by_user:users!inventory_items_paid_by_fkey(id, name, avatar)')
    .eq('room_id', room_id)
    .order('created_at', { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Enrich with cost_per_unit and remaining
  const enriched = (items || []).map(item => ({
    ...item,
    cost_per_unit: item.total_purchased > 0 ? Math.round((item.total_cost / item.total_purchased) * 100) / 100 : 0,
    remaining: Math.max(0, item.total_purchased - item.total_consumed),
  }));

  return NextResponse.json({ data: enriched });
}
