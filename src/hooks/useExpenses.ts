'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { createClient } from '@/lib/supabase/client';
import { toast } from 'sonner';
import type { ExpenseWithDetails } from '@/types';

export function useExpenses(roomId: string | null) {
  const [expenses, setExpenses] = useState<ExpenseWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const supabase = createClient();
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchExpenses = useCallback(async () => {
    if (!roomId) { setLoading(false); return; }
    try {
      setLoading(true);
      const { data: expensesData, error: expError } = await supabase
        .from('expenses')
        .select(`*, paid_by_user:users!expenses_paid_by_fkey(*), expense_members(*, user:users(*)), expense_payment_status(*, user:users(*))`)
        .eq('room_id', roomId)
        .order('created_at', { ascending: false });
      if (expError) throw expError;
      setExpenses((expensesData || []) as ExpenseWithDetails[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch expenses');
    } finally {
      setLoading(false);
    }
  }, [roomId]);

  useEffect(() => { fetchExpenses(); }, [fetchExpenses]);

  // ── Delete with 5-second undo ─────────────────────────────
  const deleteExpense = async (expenseId: string) => {
    const snapshot = expenses.find(e => e.id === expenseId);
    if (!snapshot) return { error: 'Not found' };

    // Optimistic remove
    setExpenses(prev => prev.filter(e => e.id !== expenseId));

    let undone = false;
    toast('Expense deleted', {
      duration: 5000,
      action: {
        label: 'Undo',
        onClick: () => {
          undone = true;
          if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
          setExpenses(prev => {
            const restored = [...prev, snapshot].sort(
              (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
            );
            return restored;
          });
          toast.success('Expense restored ✅');
        },
      },
    });

    undoTimerRef.current = setTimeout(async () => {
      if (!undone) {
        const res = await fetch(`/api/expenses?id=${expenseId}`, { method: 'DELETE' });
        if (!res.ok) {
          const d = await res.json();
          toast.error(d.error || 'Failed to delete expense');
          setExpenses(prev => {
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

  // ── Edit expense ──────────────────────────────────────────
  const updateExpense = async (
    expenseId: string,
    fields: { title?: string; amount?: number; notes?: string | null; selected_members?: string[]; member_ids?: string[] }
  ) => {
    const res = await fetch('/api/expenses', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ expense_id: expenseId, ...fields }),
    });
    const data = await res.json();
    if (!res.ok) return { error: data.error };
    await fetchExpenses();
    return { error: null };
  };

  // ── Mark settled ──────────────────────────────────────────
  const toggleSettled = async (expenseId: string, settled: boolean) => {
    setExpenses(prev => prev.map(e => e.id === expenseId ? { ...e, settled } : e));
    await fetch('/api/expenses', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ expense_id: expenseId, settled }),
    });
  };

  return { expenses, loading, error, refetch: fetchExpenses, deleteExpense, updateExpense, toggleSettled };
}


export function useMonthlyExpenses(roomId: string | null) {
  const [total, setTotal] = useState(0);
  const supabase = createClient();

  useEffect(() => {
    if (!roomId) return;
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

    async function fetchMonthly() {
      try {
        const { data, error } = await supabase
          .from('expenses')
          .select('amount')
          .eq('room_id', roomId)
          .gte('created_at', startOfMonth);

        if (error) throw error;
        const sum = (data || []).reduce((acc: number, e: any) => acc + Number(e.amount), 0);
        setTotal(sum);
      } catch (err) {
        console.error('RoomSync: Failed to fetch monthly expenses:', err);
      }
    }

    fetchMonthly();
  }, [roomId]);

  return total;
}
