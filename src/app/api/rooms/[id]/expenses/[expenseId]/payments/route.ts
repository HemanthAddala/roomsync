import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

type Params = { params: Promise<{ id: string; expenseId: string }> };

// GET /api/rooms/[id]/expenses/[expenseId]/payments
export async function GET(_req: Request, { params }: Params) {
  const { expenseId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data, error } = await supabase
    .from('expense_payment_status')
    .select('*, user:users(*)')
    .eq('expense_id', expenseId)
    .order('is_paid', { ascending: true }); // unpaid first

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data });
}

// PATCH /api/rooms/[id]/expenses/[expenseId]/payments
// Body: { member_id, is_paid }
export async function PATCH(req: Request, { params }: Params) {
  const { id: roomId, expenseId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { member_id, is_paid } = await req.json();

  // Only expense creator or room admin can mark payments
  const { data: expense } = await supabase
    .from('expenses')
    .select('paid_by, room_id, title, amount')
    .eq('id', expenseId).single();
  const { data: room } = await supabase
    .from('rooms').select('admin_id').eq('id', roomId).single();

  if (!expense || (expense.paid_by !== user.id && room?.admin_id !== user.id)) {
    return NextResponse.json({ error: 'Only the expense creator or admin can mark payments' }, { status: 403 });
  }

  const { data, error } = await supabase
    .from('expense_payment_status')
    .update({
      is_paid,
      paid_at: is_paid ? new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
    })
    .eq('expense_id', expenseId)
    .eq('member_id', member_id)
    .select('*, user:users(*)')
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Check if ALL members are paid → auto-settle the expense
  const { data: allPayments } = await supabase
    .from('expense_payment_status')
    .select('is_paid')
    .eq('expense_id', expenseId);

  const allPaid = allPayments?.every(p => p.is_paid) ?? false;

  if (allPaid) {
    await supabase.from('expenses').update({ settled: true }).eq('id', expenseId);
  } else if (!is_paid) {
    // If someone is marked unpaid, unsettle the expense
    await supabase.from('expenses').update({ settled: false }).eq('id', expenseId);
  }

  // Send notification to the member about payment status
  const { data: actor } = await supabase.from('users').select('name').eq('id', user.id).single();
  await supabase.from('notifications').insert({
    user_id: member_id,
    type: is_paid ? 'payment_received' : 'payment_pending',
    title: is_paid ? 'Payment Marked ✅' : 'Payment Reminder',
    message: is_paid
      ? `${actor?.name} marked your share for "${expense.title}" as paid`
      : `${actor?.name} is requesting payment for "${expense.title}"`,
    metadata: { room_id: roomId, expense_id: expenseId },
    room_id: roomId,
  });

  return NextResponse.json({ data, all_paid: allPaid });
}

// POST /api/rooms/[id]/expenses/[expenseId]/payments — Request payment from all unpaid members
export async function POST(req: Request, { params }: Params) {
  const { id: roomId, expenseId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data: expense } = await supabase
    .from('expenses').select('paid_by, title').eq('id', expenseId).single();

  if (!expense || expense.paid_by !== user.id) {
    return NextResponse.json({ error: 'Only the expense creator can request payments' }, { status: 403 });
  }

  const { data: unpaid } = await supabase
    .from('expense_payment_status')
    .select('member_id, share_amount')
    .eq('expense_id', expenseId)
    .eq('is_paid', false)
    .neq('member_id', user.id);

  const { data: actor } = await supabase.from('users').select('name').eq('id', user.id).single();

  if (unpaid && unpaid.length > 0) {
    await supabase.from('notifications').insert(
      unpaid.map(p => ({
        user_id: p.member_id,
        type: 'payment_pending',
        title: '💰 Payment Reminder',
        message: `${actor?.name} is requesting ₹${p.share_amount} for "${expense.title}"`,
        metadata: { room_id: roomId, expense_id: expenseId },
        room_id: roomId,
      }))
    );
  }

  return NextResponse.json({ data: { requested: unpaid?.length ?? 0 } });
}
