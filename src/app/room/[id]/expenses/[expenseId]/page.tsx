'use client';

import { use, useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { 
  Bell, Loader2, Calendar, Tag, AlertCircle
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useRoom } from '@/hooks/useRoom';
import { useExpensePayments } from '@/hooks/useExpensePayments';
import { createClient } from '@/lib/supabase/client';
import { TopBar } from '@/components/layout/TopBar';
import { BottomNav } from '@/components/layout/BottomNav';
import { Avatar } from '@/components/ui/Avatar';
import { CategoryIcon } from '@/components/expenses/CategoryIcon';
import { formatCurrency, formatRelativeDate } from '@/lib/utils';
import { toast } from 'sonner';
import type { ExpenseWithDetails } from '@/types';

export default function ExpenseDetailPage({ params }: { params: Promise<{ id: string; expenseId: string }> }) {
  const { id: roomId, expenseId } = use(params);
  const { user } = useAuth();
  const { room } = useRoom(roomId);
  const supabase = createClient();

  const [expense, setExpense] = useState<ExpenseWithDetails | null>(null);
  const [expenseLoading, setExpenseLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const { 
    payments, 
    loading: paymentsLoading, 
    markPaid, 
    requestPayment, 
    refetch: refetchPayments,
    paidCount, 
    unpaidCount, 
    totalPaid, 
    totalPending 
  } = useExpensePayments(roomId, expenseId);

  const fetchExpenseDetails = useCallback(async () => {
    try {
      setExpenseLoading(true);
      const { data, error } = await supabase
        .from('expenses')
        .select('*, paid_by_user:users!expenses_paid_by_fkey(*)')
        .eq('id', expenseId)
        .single();
      
      if (error) throw error;
      setExpense(data as ExpenseWithDetails);
    } catch (err) {
      console.error('Failed to fetch expense details:', err);
      toast.error('Failed to load expense details');
    } finally {
      setExpenseLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expenseId]);

  useEffect(() => {
    fetchExpenseDetails();
  }, [fetchExpenseDetails]);

  if (expenseLoading || !expense) {
    return (
      <div className="min-h-dvh" style={{ background: 'var(--background)' }}>
        <TopBar title="Loading..." showBack backHref={`/room/${roomId}/expenses`} />
        <div className="flex flex-col items-center justify-center h-[60dvh] gap-3">
          <Loader2 className="animate-spin" size={28} style={{ color: '#4ade80' }} />
          <p style={{ color: 'var(--text-muted)' }} className="text-sm font-medium animate-pulse">
            Fetching details...
          </p>
        </div>
        <BottomNav />
      </div>
    );
  }

  const isPayer = expense.paid_by === user?.id;
  const isAdmin = room?.admin_id === user?.id;
  const canManage = isAdmin || isPayer;

  const handleTogglePayment = async (memberId: string, currentPaid: boolean) => {
    setActionLoading(memberId);
    try {
      const { error, allPaid } = await markPaid(memberId, !currentPaid);
      if (!error) {
        // Update local state for expense settlement status
        setExpense(prev => prev ? { ...prev, settled: allPaid } : null);
        await refetchPayments();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(null);
    }
  };

  const handleRequestAll = async () => {
    await requestPayment();
  };

  const otherPayments = payments.filter(p => p.member_id !== expense.paid_by);
  const otherPaidCount = otherPayments.filter(p => p.is_paid).length;
  const otherTotalCount = otherPayments.length;
  const paidPercent = otherTotalCount > 0 ? Math.round((otherPaidCount / otherTotalCount) * 100) : 100;
  const allPaid = otherTotalCount > 0 ? otherPayments.every(p => p.is_paid) : true;

  return (
    <div className="min-h-dvh" style={{ background: 'var(--background)' }}>
      {/* Ambient backgrounds */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div 
          className="glow-orb w-72 h-72 -top-20 -right-20"
          style={{
            background: allPaid
              ? 'radial-gradient(circle, rgba(34,197,94,0.15) 0%, transparent 70%)'
              : 'radial-gradient(circle, rgba(249,115,22,0.15) 0%, transparent 70%)',
          }}
        />
      </div>

      <div className="relative z-10">
        <TopBar 
          title="Expense Details" 
          subtitle={room?.name || ''} 
          showBack 
          backHref={`/room/${roomId}/expenses`}
        />

        <div className="page-content px-4 py-5 space-y-5">
          {/* ── EXPENSE HERO CARD ─────────────────────────────────── */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-3xl p-6 relative overflow-hidden"
            style={{
              background: 'linear-gradient(135deg, rgba(255,255,255,0.04), rgba(255,255,255,0.01))',
              border: allPaid 
                ? '1px solid rgba(34,197,94,0.25)' 
                : '1px solid rgba(255,255,255,0.08)',
              boxShadow: allPaid ? '0 0 30px rgba(34,197,94,0.05)' : 'none',
            }}
          >
            <div className="flex items-center gap-4">
              <CategoryIcon category={expense.category} size="lg" />
              <div className="flex-1 min-w-0">
                <p className="text-2xl font-black truncate" style={{ color: 'white', fontFamily: 'var(--font-display)' }}>
                  {expense.title}
                </p>
                <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                  <span 
                    className="text-xs font-bold px-2 py-0.5 rounded-full"
                    style={{
                      background: allPaid ? 'rgba(34,197,94,0.12)' : 'rgba(249,115,22,0.12)',
                      color: allPaid ? '#4ade80' : '#fb923c',
                      border: `1px solid ${allPaid ? 'rgba(34,197,94,0.25)' : 'rgba(249,115,22,0.25)'}`
                    }}
                  >
                    {allPaid ? '🟢 Settled' : '🟠 Pending'}
                  </span>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full"
                    style={{
                      background: 'rgba(99,102,241,0.1)',
                      color: '#818cf8',
                      border: '1px solid rgba(99,102,241,0.2)'
                    }}
                  >
                    {expense.expense_type === 'equal' ? '÷ Equal split' : '✓ Custom split'}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-6 border-t pt-5 grid grid-cols-2 gap-4" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
              <div>
                <p className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>Total Amount</p>
                <p className="text-2xl font-black mt-1" style={{ color: 'white', fontFamily: 'var(--font-display)' }}>
                  {formatCurrency(expense.amount)}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>Paid By</p>
                <div className="flex items-center gap-2 mt-1">
                  <Avatar src={expense.paid_by_user?.avatar} name={expense.paid_by_user?.name || '?'} size="xs" />
                  <span className="text-sm font-semibold truncate" style={{ color: 'var(--text-secondary)' }}>
                    {isPayer ? 'You' : expense.paid_by_user?.name}
                  </span>
                </div>
              </div>
            </div>
          </motion.div>

          {/* ── METADATA & NOTES ─────────────────────────────────── */}
          {(expense.notes || expense.created_at) && (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
              className="card p-4 space-y-3"
            >
              <div className="flex items-center gap-3 text-xs" style={{ color: 'var(--text-muted)' }}>
                <div className="flex items-center gap-1">
                  <Calendar size={13} />
                  <span>Added {formatRelativeDate(expense.created_at)}</span>
                </div>
                <span>·</span>
                <div className="flex items-center gap-1">
                  <Tag size={13} />
                  <span className="capitalize">{expense.category}</span>
                </div>
              </div>

              {expense.notes && (
                <div className="p-3 rounded-2xl space-y-1" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)' }}>
                  <p className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Notes</p>
                  <p className="text-xs font-medium leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {expense.notes}
                  </p>
                </div>
              )}
            </motion.div>
          )}

          {/* ── PROGRESS BAR ─────────────────────────────────────── */}
          {payments.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="card p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  Payment Progress
                </p>
                <span className="text-xs font-black" style={{ color: allPaid ? '#4ade80' : '#fb923c' }}>
                  {paidPercent}%
                </span>
              </div>
              
              <div className="h-2.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.08)' }}>
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${paidPercent}%` }}
                  transition={{ type: 'spring', stiffness: 200, damping: 25 }}
                  className="h-full rounded-full"
                  style={{
                    background: allPaid
                      ? 'linear-gradient(90deg, #22c55e, #4ade80)'
                      : 'linear-gradient(90deg, #f97316, #fbbf24)',
                  }}
                />
              </div>

              <div className="flex justify-between text-xs font-semibold">
                <p style={{ color: '#4ade80' }}>
                  ✓ {formatCurrency(totalPaid)} received
                </p>
                <p style={{ color: '#fb923c' }}>
                  ⏳ {formatCurrency(totalPending)} pending
                </p>
              </div>
            </motion.div>
          )}

          {/* ── MEMBERS LIST ─────────────────────────────────────── */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="space-y-3"
          >
            <div className="flex items-center justify-between px-1">
              <p className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                Who Owes What ({payments.length})
              </p>
              {canManage && unpaidCount > 0 && (
                <motion.button
                  whileTap={{ scale: 0.94 }}
                  onClick={handleRequestAll}
                  className="text-xs font-bold flex items-center gap-1 px-3 py-1.5 rounded-xl transition-all"
                  style={{ 
                    background: 'rgba(168,85,247,0.12)', 
                    border: '1px solid rgba(168,85,247,0.3)', 
                    color: '#c4b5fd' 
                  }}
                >
                  <Bell size={11} /> Request Reminders
                </motion.button>
              )}
            </div>

            {paymentsLoading ? (
              <div className="space-y-2">
                {[1, 2, 3].map(i => (
                  <div key={i} className="h-14 rounded-2xl animate-pulse" style={{ background: 'rgba(255,255,255,0.05)' }} />
                ))}
              </div>
            ) : payments.length === 0 ? (
              <div className="card p-6 text-center">
                <p className="text-sm" style={{ color: 'var(--text-muted)' }}>No split members recorded</p>
              </div>
            ) : (
              <div className="space-y-2">
                {payments.map((p, idx) => {
                  const isUserSelf = p.member_id === user?.id;
                  
                  return (
                    <motion.div
                      key={p.member_id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.05 }}
                      className="flex items-center gap-3 py-3.5 px-4 rounded-2xl transition-all"
                      style={{
                        background: p.is_paid ? 'rgba(34,197,94,0.05)' : 'rgba(255,255,255,0.02)',
                        border: `1px solid ${p.is_paid ? 'rgba(34,197,94,0.2)' : 'rgba(255,255,255,0.07)'}`,
                      }}
                    >
                      <Avatar src={p.user?.avatar} name={p.user?.name || '?'} size="sm" />
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="text-sm font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                            {p.user?.name}
                          </p>
                          {isUserSelf && (
                            <span className="badge badge-gray text-[9px] px-1 py-0 scale-90">You</span>
                          )}
                        </div>
                        <p className="text-xs" style={{ color: p.is_paid ? '#4ade80' : 'var(--text-muted)' }}>
                          {p.is_paid 
                            ? `Paid ${p.paid_at ? formatRelativeDate(p.paid_at) : 'recently'}` 
                            : 'Awaiting payment'
                          }
                        </p>
                      </div>

                      <div className="flex items-center gap-2 flex-shrink-0">
                        <p className="text-sm font-black" style={{ color: p.is_paid ? '#4ade80' : '#fb923c' }}>
                          {formatCurrency(p.share_amount)}
                        </p>

                        {canManage ? (
                          <motion.button
                            whileTap={{ scale: 0.9 }}
                            onClick={() => handleTogglePayment(p.member_id, p.is_paid)}
                            disabled={actionLoading === p.member_id}
                            className="flex items-center gap-1 text-[11px] font-bold px-2.5 py-1.5 rounded-xl transition-all"
                            style={{
                              background: p.is_paid ? 'rgba(239,68,68,0.12)' : 'rgba(34,197,94,0.12)',
                              border: `1px solid ${p.is_paid ? 'rgba(239,68,68,0.3)' : 'rgba(34,197,94,0.3)'}`,
                              color: p.is_paid ? '#f87171' : '#4ade80',
                            }}
                          >
                            {actionLoading === p.member_id ? (
                              <Loader2 size={11} className="animate-spin" />
                            ) : p.is_paid ? (
                              'Unpay'
                            ) : (
                              'Paid'
                            )}
                          </motion.button>
                        ) : (
                          <span
                            className="text-xs font-bold px-2.5 py-1 rounded-full"
                            style={{
                              background: p.is_paid ? 'rgba(34,197,94,0.12)' : 'rgba(249,115,22,0.12)',
                              color: p.is_paid ? '#4ade80' : '#fb923c',
                              border: `1px solid ${p.is_paid ? 'rgba(34,197,94,0.25)' : 'rgba(249,115,22,0.25)'}`,
                            }}
                          >
                            {p.is_paid ? '✓ Paid' : '⏳ Pending'}
                          </span>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </motion.div>
        </div>
      </div>
      <BottomNav />
    </div>
  );
}
