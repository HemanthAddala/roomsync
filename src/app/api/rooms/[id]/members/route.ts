import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

// POST /api/rooms/[id]/members — approve/reject/remove a member
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: roomId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Verify admin
  const { data: room } = await supabase
    .from('rooms')
    .select('admin_id, name')
    .eq('id', roomId)
    .single();

  if (!room || room.admin_id !== user.id) {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
  }

  const { action, request_id, user_id } = await request.json();

  if (action === 'approve') {
    // Update join request
    await supabase
      .from('join_requests')
      .update({ status: 'accepted' })
      .eq('id', request_id);

    // Add as member
    await supabase.from('room_members').upsert({
      room_id: roomId,
      user_id,
      status: 'active',
    });

    // Notify user
    await supabase.from('notifications').insert({
      user_id,
      type: 'join_request_accepted',
      title: 'Join Request Accepted!',
      message: `Your request to join ${room.name} was accepted. Welcome!`,
      metadata: { room_id: roomId, room_name: room.name },
    });

    return NextResponse.json({ data: { message: 'Member approved' } });
  }

  if (action === 'reject') {
    await supabase
      .from('join_requests')
      .update({ status: 'rejected' })
      .eq('id', request_id);

    // Notify user
    await supabase.from('notifications').insert({
      user_id,
      type: 'join_request_rejected',
      title: 'Join Request Rejected',
      message: `Your request to join ${room.name} was not approved.`,
      metadata: { room_id: roomId, room_name: room.name },
    });

    return NextResponse.json({ data: { message: 'Request rejected' } });
  }

  if (action === 'remove') {
    await supabase
      .from('room_members')
      .update({ status: 'removed' })
      .eq('room_id', roomId)
      .eq('user_id', user_id);

    await supabase.from('notifications').insert({
      user_id,
      type: 'member_removed',
      title: 'Removed from Room',
      message: `You were removed from ${room.name}.`,
      metadata: { room_id: roomId, room_name: room.name },
    });

    return NextResponse.json({ data: { message: 'Member removed' } });
  }

  return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
}

// GET /api/rooms/[id]/members — get members
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: roomId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { data: members } = await supabase
    .from('room_members')
    .select('*, user:users(*)')
    .eq('room_id', roomId)
    .eq('status', 'active');

  return NextResponse.json({ data: members });
}
