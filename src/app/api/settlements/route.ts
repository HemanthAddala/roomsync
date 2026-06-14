import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

// POST /api/settlements — Mark a settlement as completed
export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { room_id, payer_id, receiver_id, amount } = await request.json();

  const { data: settlement, error } = await supabase
    .from('settlements')
    .insert({
      room_id,
      payer_id,
      receiver_id,
      amount,
      status: 'completed',
      settled_at: new Date().toISOString(),
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Notify both parties
  const { data: payer } = await supabase
    .from('users')
    .select('name')
    .eq('id', payer_id)
    .single();

  const { data: receiver } = await supabase
    .from('users')
    .select('name')
    .eq('id', receiver_id)
    .single();

  const notifyUserId = user.id === payer_id ? receiver_id : payer_id;
  const message =
    user.id === payer_id
      ? `${payer?.name} paid ${receiver?.name} ₹${amount}`
      : `${payer?.name} has marked settling ₹${amount} with you`;

  await supabase.from('notifications').insert({
    user_id: notifyUserId,
    type: 'settlement_completed',
    title: 'Settlement Completed',
    message,
    metadata: { room_id, settlement_id: settlement.id },
  });

  return NextResponse.json({ data: settlement });
}

// GET /api/settlements?room_id=xxx
export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const room_id = searchParams.get('room_id');

  const query = supabase
    .from('settlements')
    .select('*, payer:users!settlements_payer_id_fkey(*), receiver:users!settlements_receiver_id_fkey(*)')
    .eq('status', 'completed')
    .order('settled_at', { ascending: false });

  if (room_id) {
    query.eq('room_id', room_id);
  }

  const { data } = await query;

  return NextResponse.json({ data });
}
