'use client';

import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import type { ExpensePaymentStatusWithUser } from '@/types';

export function useExpensePayments(roomId: string, expenseId: string | null) {
  const [payments, setPayments] = useState<ExpensePaymentStatusWithUser[]>([]);
  const [loading, setLoading] = useState(false);

  const fetch = useCallback(async () => {
    if (!expenseId) return;
    try {
      setLoading(true);
      const res = await window.fetch(`/api/rooms/${roomId}/expenses/${expenseId}/payments`);
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      const { data } = await res.json();
      setPayments(data || []);
    } catch (err) {
      console.error('RoomSync: Failed to fetch expense payments:', err);
    } finally {
      setLoading(false);
    }
  }, [roomId, expenseId]);

  useEffect(() => { fetch(); }, [fetch]);

  const markPaid = async (memberId: string, isPaid: boolean) => {
    // Optimistic
    setPayments(prev => prev.map(p =>
      p.member_id === memberId
        ? { ...p, is_paid: isPaid, paid_at: isPaid ? new Date().toISOString() : null }
        : p
    ));

    const res = await window.fetch(`/api/rooms/${roomId}/expenses/${expenseId}/payments`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ member_id: memberId, is_paid: isPaid }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json.error || 'Failed to update payment');
      fetch(); // revert
      return { error: json.error, allPaid: false };
    }
    if (json.all_paid) {
      toast.success('🎉 All paid — expense settled!');
    }
    return { error: null, allPaid: json.all_paid };
  };

  const requestPayment = async () => {
    const res = await window.fetch(`/api/rooms/${roomId}/expenses/${expenseId}/payments`, {
      method: 'POST',
    });
    const json = await res.json();
    if (!res.ok) { toast.error(json.error); return; }
    toast.success(`💬 Reminder sent to ${json.data.requested} member(s)`);
  };

  const paidCount   = payments.filter(p => p.is_paid).length;
  const unpaidCount = payments.filter(p => !p.is_paid).length;
  const totalPaid   = payments.filter(p => p.is_paid).reduce((s, p) => s + p.share_amount, 0);
  const totalPending = payments.filter(p => !p.is_paid).reduce((s, p) => s + p.share_amount, 0);

  return { payments, loading, markPaid, requestPayment, refetch: fetch, paidCount, unpaidCount, totalPaid, totalPending };
}

// Hook for home dashboard — "you owe" items
export function useMyPendingPayments(userId: string | null) {
  const [items, setItems] = useState<{ expense: { title: string; room_id: string }; share_amount: number }[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!userId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    fetch('/api/payments/pending')
      .then(async r => {
        if (!r.ok) throw new Error(`HTTP error! status: ${r.status}`);
        const { data } = await r.json();
        setItems(data || []);
      })
      .catch(err => {
        console.error('RoomSync: Failed to fetch my pending payments:', err);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [userId]);

  return { items, loading };
}
