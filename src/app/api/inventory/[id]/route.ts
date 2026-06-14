import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

type Params = { params: Promise<{ id: string }> };

// GET /api/inventory/[id] — Get item detail with consumption logs
export async function GET(request: Request, { params }: Params) {
  const { id: itemId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data: item, error } = await supabase
    .from('inventory_items')
    .select('*, paid_by_user:users!inventory_items_paid_by_fkey(id, name, avatar)')
    .eq('id', itemId)
    .single();

  if (error || !item) return NextResponse.json({ error: 'Item not found' }, { status: 404 });

  // Get all consumption logs for this item
  const { data: logs } = await supabase
    .from('consumption_logs')
    .select('*, member:users!consumption_logs_member_id_fkey(id, name, avatar)')
    .eq('item_id', itemId)
    .order('logged_at', { ascending: false });

  const costPerUnit = item.total_purchased > 0 ? item.total_cost / item.total_purchased : 0;
  const remaining = Math.max(0, item.total_purchased - item.total_consumed);

  // Aggregate per-member consumption and cost
  const memberMap: Record<string, { member: any; qty: number; cost: number }> = {};
  for (const log of logs || []) {
    if (!memberMap[log.member_id]) {
      memberMap[log.member_id] = { member: log.member, qty: 0, cost: 0 };
    }
    memberMap[log.member_id].qty += log.quantity;
    memberMap[log.member_id].cost += log.quantity * costPerUnit;
  }

  return NextResponse.json({
    data: {
      ...item,
      cost_per_unit: Math.round(costPerUnit * 100) / 100,
      remaining,
      logs: logs || [],
      member_summary: Object.values(memberMap).map(m => ({
        ...m.member,
        qty_consumed: Math.round(m.qty * 100) / 100,
        cost_share: Math.round(m.cost * 100) / 100,
      })),
    },
  });
}

// PATCH /api/inventory/[id] — Add more stock (new purchase batch)
export async function PATCH(request: Request, { params }: Params) {
  const { id: itemId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { additional_quantity, additional_cost } = await request.json();
  if (!additional_quantity || !additional_cost) {
    return NextResponse.json({ error: 'additional_quantity and additional_cost required' }, { status: 400 });
  }

  // Get current item
  const { data: item } = await supabase
    .from('inventory_items').select('*').eq('id', itemId).single();
  if (!item) return NextResponse.json({ error: 'Item not found' }, { status: 404 });

  const { data: updated, error } = await supabase
    .from('inventory_items')
    .update({
      total_purchased: item.total_purchased + additional_quantity,
      total_cost: item.total_cost + additional_cost,
      updated_at: new Date().toISOString(),
    })
    .eq('id', itemId)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data: updated });
}
