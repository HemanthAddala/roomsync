import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';
import { generateRoomCode } from '@/lib/utils/room-code';

// POST /api/rooms — Create a room
export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();
  const { name, description, max_members } = body;

  if (!name?.trim()) {
    return NextResponse.json({ error: 'Room name is required' }, { status: 400 });
  }

  // Generate unique room code
  let room_code = generateRoomCode();
  let attempts = 0;
  while (attempts < 5) {
    const { data: existing } = await supabase
      .from('rooms')
      .select('id')
      .eq('room_code', room_code)
      .single();
    if (!existing) break;
    room_code = generateRoomCode();
    attempts++;
  }

  // Create room
  const { data: room, error: roomError } = await supabase
    .from('rooms')
    .insert({
      name: name.trim(),
      description: description?.trim() || null,
      room_code,
      max_members: max_members || 10,
      admin_id: user.id,
    })
    .select()
    .single();

  if (roomError) {
    return NextResponse.json({ error: roomError.message }, { status: 500 });
  }

  // Add creator as member
  await supabase.from('room_members').insert({
    room_id: room.id,
    user_id: user.id,
    status: 'active',
  });

  return NextResponse.json({ data: room });
}

// GET /api/rooms — Get user's rooms
export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { data: memberships } = await supabase
    .from('room_members')
    .select('room_id')
    .eq('user_id', user.id)
    .eq('status', 'active');

  const roomIds = memberships?.map(m => m.room_id) || [];

  if (roomIds.length === 0) {
    return NextResponse.json({ data: [] });
  }

  const { data: rooms } = await supabase
    .from('rooms')
    .select('*')
    .in('id', roomIds)
    .order('created_at', { ascending: false });

  return NextResponse.json({ data: rooms });
}
