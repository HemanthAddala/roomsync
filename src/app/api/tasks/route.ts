import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

// POST /api/tasks — Create a task
export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { room_id, title, assigned_member_ids, due_date, notes, created_by } = await request.json();

  if (!title?.trim())
    return NextResponse.json({ error: 'Please enter a task name' }, { status: 400 });
  if (!assigned_member_ids?.length)
    return NextResponse.json({ error: 'Please select at least one assignee' }, { status: 400 });

  const { data: task, error } = await supabase
    .from('tasks')
    .insert({
      room_id,
      title: title.trim(),
      status: 'pending',
      due_date: due_date || null,
      notes: notes || null,
      created_by: created_by || user.id,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Add task members
  await supabase.from('task_members').insert(
    assigned_member_ids.map((memberId: string) => ({ task_id: task.id, member_id: memberId }))
  );

  // Notify assigned members (except creator)
  const toNotify = assigned_member_ids.filter((id: string) => id !== user.id);
  if (toNotify.length > 0) {
    const { data: creator } = await supabase.from('users').select('name').eq('id', user.id).single();
    await supabase.from('notifications').insert(
      toNotify.map((memberId: string) => ({
        user_id: memberId,
        type: 'task_assigned',
        title: 'New Task Assigned',
        message: `${creator?.name} assigned you: "${title}"`,
        metadata: { room_id, task_id: task.id },
      }))
    );
  }

  return NextResponse.json({ data: task });
}

// PATCH /api/tasks — Update task (status or full edit)
export async function PATCH(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const { task_id, status, title, due_date, notes, assigned_member_ids } = body;

  if (!task_id) return NextResponse.json({ error: 'task_id required' }, { status: 400 });

  // Build update payload
  const updatePayload: Record<string, unknown> = { updated_at: new Date().toISOString() };

  if (status !== undefined) {
    updatePayload.status = status;
    if (status === 'completed') {
      updatePayload.completed_at = new Date().toISOString();
    } else {
      updatePayload.completed_at = null;
    }
  }
  if (title !== undefined) updatePayload.title = title.trim();
  if (due_date !== undefined) updatePayload.due_date = due_date || null;
  if (notes !== undefined) updatePayload.notes = notes || null;

  const { data, error } = await supabase
    .from('tasks')
    .update(updatePayload)
    .eq('id', task_id)
    .select('*, task_members(*, user:users(*))')
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Update assigned members if provided
  if (assigned_member_ids !== undefined) {
    await supabase.from('task_members').delete().eq('task_id', task_id);
    if (assigned_member_ids.length > 0) {
      await supabase.from('task_members').insert(
        assigned_member_ids.map((mid: string) => ({ task_id, member_id: mid }))
      );
    }
  }

  // Write activity notification for completion
  if (status === 'completed') {
    const { data: taskRow } = await supabase.from('tasks').select('room_id, title').eq('id', task_id).single();
    const { data: completer } = await supabase.from('users').select('name').eq('id', user.id).single();
    if (taskRow) {
      const { data: roomMembers } = await supabase
        .from('room_members')
        .select('user_id')
        .eq('room_id', taskRow.room_id)
        .eq('status', 'active')
        .neq('user_id', user.id);

      if (roomMembers?.length) {
        await supabase.from('notifications').insert(
          roomMembers.map((m: { user_id: string }) => ({
            user_id: m.user_id,
            type: 'task_completed',
            title: 'Task Completed',
            message: `${completer?.name} completed "${taskRow.title}"`,
            metadata: { room_id: taskRow.room_id, task_id },
          }))
        );
      }
    }
  }

  return NextResponse.json({ data });
}

// DELETE /api/tasks?id=xxx — Creator or admin only
export async function DELETE(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Task ID required' }, { status: 400 });

  // Fetch task to verify ownership
  const { data: task } = await supabase.from('tasks').select('room_id, created_by').eq('id', id).single();
  if (!task) return NextResponse.json({ error: 'Task not found' }, { status: 404 });

  // Check if caller is creator or room admin
  const isCreator = task.created_by === user.id;
  const { data: room } = await supabase.from('rooms').select('admin_id').eq('id', task.room_id).single();
  const isAdmin = room?.admin_id === user.id;

  if (!isCreator && !isAdmin) {
    return NextResponse.json({ error: 'Only the creator or admin can delete this task' }, { status: 403 });
  }

  const { error } = await supabase.from('tasks').delete().eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ data: { message: 'Task deleted' } });
}
