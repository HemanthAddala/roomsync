import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

// POST /api/rooms/join — Submit a join request
export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { room_code } = await request.json();

  if (!room_code?.trim()) {
    return NextResponse.json({ error: 'Room code is required' }, { status: 400 });
  }

  // Find room
  const { data: room, error: roomError } = await supabase
    .from('rooms')
    .select('*')
    .eq('room_code', room_code.toUpperCase().trim())
    .single();

  if (roomError || !room) {
    return NextResponse.json({ error: 'Room not found. Check the code.' }, { status: 404 });
  }

  // Check if already a member
  const { data: existingMember } = await supabase
    .from('room_members')
    .select('id')
    .eq('room_id', room.id)
    .eq('user_id', user.id)
    .eq('status', 'active')
    .single();

  if (existingMember) {
    return NextResponse.json({ error: 'You are already a member of this room' }, { status: 400 });
  }

  // Check max members
  const { count } = await supabase
    .from('room_members')
    .select('id', { count: 'exact' })
    .eq('room_id', room.id)
    .eq('status', 'active');

  if ((count || 0) >= room.max_members) {
    return NextResponse.json({ error: 'Room is full' }, { status: 400 });
  }

  // Check if already has a pending request
  const { data: existingRequest } = await supabase
    .from('join_requests')
    .select('id, status')
    .eq('room_id', room.id)
    .eq('user_id', user.id)
    .single();

  let joinRequestId: string | null = null;

  if (existingRequest) {
    if (existingRequest.status === 'pending') {
      return NextResponse.json({ error: 'Join request already pending' }, { status: 400 });
    }
    // Re-request if previously rejected
    await supabase
      .from('join_requests')
      .update({ status: 'pending' })
      .eq('id', existingRequest.id);
    joinRequestId = existingRequest.id;
  } else {
    // Create join request and capture the new ID
    const { data: newRequest } = await supabase
      .from('join_requests')
      .insert({
        room_id: room.id,
        user_id: user.id,
        status: 'pending',
      })
      .select('id')
      .single();
    joinRequestId = newRequest?.id ?? null;
  }

  // Notify admin — include request_id so the admin can act directly from notifications
  const { data: requester } = await supabase
    .from('users')
    .select('name, email')
    .eq('id', user.id)
    .single();

  await supabase.from('notifications').insert({
    user_id: room.admin_id,
    type: 'join_request_received',
    title: 'New Join Request',
    message: `${requester?.name || 'Someone'} wants to join ${room.name}`,
    metadata: {
      room_id: room.id,
      room_name: room.name,
      request_id: joinRequestId,       // ← needed for approve/reject API
      requester_id: user.id,
      requester_name: requester?.name,
      requester_email: requester?.email,
    },
  });

  return NextResponse.json({
    data: {
      room: {
        id: room.id,
        name: room.name,
        admin_id: room.admin_id,
        max_members: room.max_members,
        current_members: count,
      },
      message: 'Join request sent! Waiting for admin approval.',
    },
  });
}

// GET /api/rooms/join?code=ABCXYZ — Preview room info
export async function GET(request: Request) {
  const supabase = await createClient();
  const { searchParams } = new URL(request.url);
  const room_code = searchParams.get('code');

  if (!room_code) {
    return NextResponse.json({ error: 'Room code required' }, { status: 400 });
  }

  const { data: room, error } = await supabase
    .from('rooms')
    .select('*, admin:users!rooms_admin_id_fkey(name, avatar)')
    .eq('room_code', room_code.toUpperCase().trim())
    .single();

  if (error || !room) {
    return NextResponse.json({ error: 'Room not found' }, { status: 404 });
  }

  const { count } = await supabase
    .from('room_members')
    .select('id', { count: 'exact' })
    .eq('room_id', room.id)
    .eq('status', 'active');

  return NextResponse.json({
    data: {
      id: room.id,
      name: room.name,
      description: room.description,
      admin: room.admin,
      current_members: count || 0,
      max_members: room.max_members,
    },
  });
}
