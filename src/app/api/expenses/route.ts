import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';
import { calculateExpenseShares } from '@/lib/utils/expense-calculator';
import type { CreateExpenseForm } from '@/types';

// POST /api/expenses — Create expense with all split types
export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body: CreateExpenseForm & {
    room_id: string;
    total_quantity?: number;
    consumption?: Record<string, number>;
  } = await request.json();

  const {
    room_id,
    title,
    category,
    amount,
    expense_type,
    paid_by,
    notes,
    member_ids = [],
    selected_members = [],
    total_quantity,
    consumption = {},
  } = body;

  // Verify member access
  const { data: membership } = await supabase
    .from('room_members')
    .select('id')
    .eq('room_id', room_id)
    .eq('user_id', user.id)
    .eq('status', 'active')
    .single();

  if (!membership) {
    return NextResponse.json({ error: 'Access denied' }, { status: 403 });
  }

  // Create expense
  const { data: expense, error: expError } = await supabase
    .from('expenses')
    .insert({
      room_id,
      title,
      category: category || 'other',
      amount,
      expense_type,
      paid_by,
      notes: notes || null,
    })
    .select()
    .single();

  if (expError) {
    return NextResponse.json({ error: expError.message }, { status: 500 });
  }

  // Calculate shares
  const shares = calculateExpenseShares(
    { title, category, amount, expense_type, paid_by, member_ids, selected_members, total_quantity, consumption },
    member_ids
  );

  // Insert expense members
  if (shares.length > 0) {
    await supabase.from('expense_members').insert(
      shares.map(s => ({
        expense_id: expense.id,
        member_id: s.member_id,
        share_amount: s.share_amount,
      }))
    );
  }

  // For consumption split, store consumption data
  if (expense_type === 'consumption' && total_quantity) {
    const { data: consumptionItem } = await supabase
      .from('consumption_items')
      .insert({
        expense_id: expense.id,
        total_quantity,
        total_cost: amount,
      })
      .select()
      .single();

    if (consumptionItem && Object.keys(consumption).length > 0) {
      await supabase.from('consumption_records').insert(
        Object.entries(consumption)
          .filter(([, qty]) => qty > 0)
          .map(([memberId, qty]) => ({
            consumption_item_id: consumptionItem.id,
            member_id: memberId,
            quantity_consumed: qty,
          }))
      );
    }
  }

  // Notify all room members
  const roomMembers = member_ids.filter(id => id !== paid_by);
  const { data: payer } = await supabase
    .from('users')
    .select('name')
    .eq('id', paid_by)
    .single();

  if (roomMembers.length > 0) {
    await supabase.from('notifications').insert(
      roomMembers.map(memberId => ({
        user_id: memberId,
        type: 'expense_added',
        title: 'New Expense Added',
        message: `${payer?.name} added "${title}" — ₹${amount}`,
        metadata: { room_id, expense_id: expense.id },
      }))
    );
  }

  return NextResponse.json({ data: expense });
}

// GET /api/expenses?room_id=xxx
export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const room_id = searchParams.get('room_id');

  if (!room_id) {
    return NextResponse.json({ error: 'room_id required' }, { status: 400 });
  }

  const { data: expenses } = await supabase
    .from('expenses')
    .select(`
      *,
      paid_by_user:users!expenses_paid_by_fkey(*),
      expense_members(*, user:users(*))
    `)
    .eq('room_id', room_id)
    .order('created_at', { ascending: false });

  return NextResponse.json({ data: expenses });
}

// PATCH /api/expenses — Edit an expense
export async function PATCH(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { expense_id, title, amount, notes, settled, selected_members, member_ids } = await request.json();
  if (!expense_id) return NextResponse.json({ error: 'expense_id required' }, { status: 400 });

  // Build update payload
  const payload: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (title !== undefined) payload.title = title.trim();
  if (amount !== undefined) payload.amount = Number(amount);
  if (notes !== undefined) payload.notes = notes || null;
  if (settled !== undefined) payload.settled = settled;

  const { data, error } = await supabase
    .from('expenses')
    .update(payload)
    .eq('id', expense_id)
    .select('*, paid_by_user:users!expenses_paid_by_fkey(*), expense_members(*, user:users(*))')
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Update members if provided
  if (selected_members !== undefined && member_ids !== undefined) {
    await supabase.from('expense_members').delete().eq('expense_id', expense_id);
    const participantIds: string[] = selected_members.length > 0 ? selected_members : member_ids;
    const shareAmount = Number(amount ?? data.amount) / participantIds.length;
    await supabase.from('expense_members').insert(
      participantIds.map((mid: string) => ({
        expense_id, member_id: mid, share_amount: shareAmount,
      }))
    );
  }

  return NextResponse.json({ data });
}

// DELETE /api/expenses?id=xxx — Creator or admin only
export async function DELETE(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Expense ID required' }, { status: 400 });

  // Fetch expense to verify ownership
  const { data: expense } = await supabase.from('expenses').select('room_id, paid_by').eq('id', id).single();
  if (!expense) return NextResponse.json({ error: 'Expense not found' }, { status: 404 });

  const isCreator = expense.paid_by === user.id;
  const { data: room } = await supabase.from('rooms').select('admin_id').eq('id', expense.room_id).single();
  const isAdmin = room?.admin_id === user.id;

  if (!isCreator && !isAdmin) {
    return NextResponse.json({ error: 'Only the payer or admin can delete this expense' }, { status: 403 });
  }

  const { error } = await supabase.from('expenses').delete().eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ data: { message: 'Expense deleted' } });
}
