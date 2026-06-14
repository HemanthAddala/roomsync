'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { createClient } from '@/lib/supabase/client';
import { toast } from 'sonner';
import type { TaskWithMembers, TaskStatus } from '@/types';

export function useTasks(roomId: string | null) {
  const [tasks, setTasks] = useState<TaskWithMembers[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const supabase = createClient();
  // Ref to hold a snapshot for undo
  const undoRef = useRef<TaskWithMembers | null>(null);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchTasks = useCallback(async () => {
    if (!roomId) { setLoading(false); return; }
    try {
      setLoading(true);
      const { data, error: taskError } = await supabase
        .from('tasks')
        .select(`*, task_members(*, user:users(*)), created_by_user:users!tasks_created_by_fkey(*)`)
        .eq('room_id', roomId)
        .order('created_at', { ascending: false });
      if (taskError) throw taskError;
      setTasks((data || []) as TaskWithMembers[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch tasks');
    } finally {
      setLoading(false);
    }
  }, [roomId]);

  useEffect(() => { fetchTasks(); }, [fetchTasks]);

  // ── Update status (optimistic + completed_at) ─────────────
  const updateTaskStatus = async (taskId: string, status: TaskStatus) => {
    // Optimistic update
    setTasks(prev => prev.map(t =>
      t.id === taskId
        ? { ...t, status, completed_at: status === 'completed' ? new Date().toISOString() : null }
        : t
    ));

    const res = await fetch('/api/tasks', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ task_id: taskId, status }),
    });
    const data = await res.json();
    if (!res.ok) {
      // Revert
      await fetchTasks();
      return { error: data.error };
    }
    return { error: null };
  };

  // ── Full edit ─────────────────────────────────────────────
  const updateTask = async (
    taskId: string,
    fields: { title?: string; due_date?: string | null; notes?: string | null; assigned_member_ids?: string[] }
  ) => {
    const res = await fetch('/api/tasks', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ task_id: taskId, ...fields }),
    });
    const data = await res.json();
    if (!res.ok) return { error: data.error };
    await fetchTasks(); // re-fetch to get joined data
    return { error: null };
  };

  // ── Delete with undo ──────────────────────────────────────
  const deleteTask = async (taskId: string) => {
    const snapshot = tasks.find(t => t.id === taskId);
    if (!snapshot) return { error: 'Not found' };

    // Optimistic remove
    setTasks(prev => prev.filter(t => t.id !== taskId));

    // Show undo toast
    let undone = false;
    toast('Task deleted', {
      duration: 5000,
      action: {
        label: 'Undo',
        onClick: () => {
          undone = true;
          if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
          setTasks(prev => {
            // Insert back in original position by created_at sort
            const restored = [...prev, snapshot].sort(
              (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
            );
            return restored;
          });
          toast.success('Task restored ✅');
        },
      },
    });

    // Actually delete after 5s if not undone
    undoTimerRef.current = setTimeout(async () => {
      if (!undone) {
        const res = await fetch(`/api/tasks?id=${taskId}`, { method: 'DELETE' });
        if (!res.ok) {
          const d = await res.json();
          toast.error(d.error || 'Failed to delete task');
          setTasks(prev => {
            const restored = [...prev, snapshot].sort(
              (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
            );
            return restored;
          });
        }
      }
    }, 5000);

    return { error: null };
  };

  return { tasks, loading, error, refetch: fetchTasks, updateTaskStatus, updateTask, deleteTask };
}
