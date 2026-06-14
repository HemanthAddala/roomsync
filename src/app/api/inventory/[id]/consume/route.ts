import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

type Params = { params: Promise<{ id: string }> };

// POST /api/inventory/[id]/consume — Log a consumption event
export async function POST(request: Request, { params }: Params) {
  const { id: itemId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { member_id, quantity, notes } = await request.json();
  if (!member_id || !quantity || quantity <= 0) {
    return NextResponse.json({ error: 'member_id and quantity > 0 required' }, { status: 400 });
  }

  // Get current item to check remaining
  const { data: item, error: itemError } = await supabase
    .from('inventory_items').select('*').eq('id', itemId).single();
  if (itemError || !item) return NextResponse.json({ error: 'Item not found' }, { status: 404 });

  const remaining = Math.max(0, item.total_purchased - item.total_consumed);
  if (quantity > remaining) {
    return NextResponse.json({ error: `Only ${remaining} ${item.unit}(s) remaining` }, { status: 400 });
  }

  // Insert consumption log
  const { data: log, error: logError } = await supabase
    .from('consumption_logs')
    .insert({ item_id: itemId, room_id: item.room_id, member_id, quantity, notes: notes || null })
    .select('*, member:users!consumption_logs_member_id_fkey(id, name, avatar)')
    .single();

  if (logError) return NextResponse.json({ error: logError.message }, { status: 500 });

  // Update item's total_consumed
  await supabase
    .from('inventory_items')
    .update({ total_consumed: item.total_consumed + quantity, updated_at: new Date().toISOString() })
    .eq('id', itemId);

  return NextResponse.json({ data: log });
}
