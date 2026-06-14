'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2, Pencil, Trash2, CheckCircle2, XCircle, Bell, CheckCheck, AlertTriangle, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Avatar } from '@/components/ui/Avatar';
import { formatCurrency, formatRelativeDate } from '@/lib/utils';
import { useExpensePayments } from '@/hooks/useExpensePayments';
import { CategoryIcon } from './CategoryIcon';
import { toast } from 'sonner';
import type { ExpenseWithDetails } from '@/types';

interface ExpenseActionsSheetProps {
  isOpen: boolean;
  onClose: () => void;
  expense: ExpenseWithDetails | null;
  roomId: string;
  currentUserId: string;
  isAdmin?: boolean;
  onEdit?: (expense: ExpenseWithDetails) => void;
  onDelete?: (expenseId: string) => Promise<{ error: unknown }>;
}

/* ── Payment row ─────────────────────────────────────────── */
function PaymentRow({
  member,
  shareAmount,
  isPaid,
  paidAt,
  canMark,
  onToggle,
  loading,
}: {
  member: { name: string; avatar?: string | null };
  shareAmount: number;
  isPaid: boolean;
  paidAt: string | null;
  canMark: boolean;
  onToggle: () => void;
  loading: boolean;
}) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      className="flex items-center gap-3 py-3 px-4 rounded-2xl transition-all"
      style={{
        background: isPaid ? 'rgba(34,197,94,0.06)' : 'rgba(255,255,255,0.03)',
        border: `1px solid ${isPaid ? 'rgba(34,197,94,0.2)' : 'rgba(255,255,255,0.07)'}`,
      }}
    >
      <Avatar src={member.avatar} name={member.name} size="sm" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
          {member.name}
        </p>
        {isPaid && paidAt && (
          <p className="text-xs" style={{ color: '#4ade80' }}>
            Paid {formatRelativeDate(paidAt)}
          </p>
        )}
      </div>

      <div className="flex items-center gap-2 flex-shrink-0">
        <p className="text-sm font-bold" style={{ color: isPaid ? '#4ade80' : '#fb923c' }}>
          {formatCurrency(shareAmount)}
        </p>

        {/* Status badge + toggle */}
        {canMark ? (
          <motion.button
            whileTap={{ scale: 0.88 }}
            onClick={onToggle}
            disabled={loading}
            className="flex items-center gap-1 text-xs font-bold px-2.5 py-1.5 rounded-xl transition-all"
            style={{
              background: isPaid ? 'rgba(239,68,68,0.12)' : 'rgba(34,197,94,0.12)',
              border: `1px solid ${isPaid ? 'rgba(239,68,68,0.3)' : 'rgba(34,197,94,0.3)'}`,
              color: isPaid ? '#f87171' : '#4ade80',
            }}
          >
            {loading ? (
              <Loader2 size={11} className="animate-spin" />
            ) : isPaid ? (
              <><XCircle size={11} /> Unpay</>
            ) : (
              <><CheckCircle2 size={11} /> Paid</>
            )}
          </motion.button>
        ) : (
          <span
            className="text-xs font-bold px-2.5 py-1 rounded-full"
            style={{
              background: isPaid ? 'rgba(34,197,94,0.12)' : 'rgba(249,115,22,0.12)',
              color: isPaid ? '#4ade80' : '#fb923c',
              border: `1px solid ${isPaid ? 'rgba(34,197,94,0.25)' : 'rgba(249,115,22,0.25)'}`,
            }}
          >
            {isPaid ? '✓ Paid' : '⏳ Pending'}
          </span>
        )}
      </div>
    </motion.div>
  );
}

/* ── Delete confirm inside sheet ────────────────────────── */
function DeleteSection({ onConfirm, onCancel, loading }: {
  onConfirm: () => void; onCancel: () => void; loading: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      className="rounded-2xl p-4 space-y-3"
      style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.22)' }}
    >
      <div className="flex items-start gap-2">
        <AlertTriangle size={16} style={{ color: '#f87171', flexShrink: 0, marginTop: 1 }} />
        <div>
          <p className="text-sm font-bold" style={{ color: 'white' }}>Delete this expense?</p>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>You have 5 seconds to undo after deleting.</p>
        </div>
      </div>
      <div className="flex gap-2">
        <motion.button whileTap={{ scale: 0.94 }} onClick={onCancel}
          className="flex-1 py-2.5 rounded-xl text-sm font-bold"
          style={{ background: 'rgba(255,255,255,0.05)', color: 'var(--text-muted)', border: '1px solid rgba(255,255,255,0.1)' }}>
          Cancel
        </motion.button>
        <motion.button whileTap={{ scale: 0.94 }} onClick={onConfirm} disabled={loading}
          className="flex-1 py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-1.5"
          style={{ background: 'rgba(239,68,68,0.2)', color: '#f87171', border: '1px solid rgba(239,68,68,0.4)' }}>
          {loading ? <Loader2 size={14} className="animate-spin" /> : <><Trash2 size={13} /> Delete</>}
        </motion.button>
      </div>
    </motion.div>
  );
}

export function ExpenseActionsSheet({
  isOpen, onClose, expense, roomId, currentUserId, isAdmin, onEdit, onDelete,
}: ExpenseActionsSheetProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [loadingMember, setLoadingMember] = useState<string | null>(null);

  const { payments, loading: payLoading, markPaid, requestPayment, paidCount, unpaidCount, totalPaid, totalPending } =
    useExpensePayments(roomId, isOpen && expense ? expense.id : null);

  const isPayer = expense?.paid_by === currentUserId;
  const canManage = isAdmin || isPayer;

  const handleDelete = async () => {
    if (!expense || !onDelete) return;
    setDeleting(true);
    await onDelete(expense.id);
    setDeleting(false);
    onClose();
  };

  const handleToggle = async (memberId: string, currentPaid: boolean) => {
    setLoadingMember(memberId);
    await markPaid(memberId, !currentPaid);
    setLoadingMember(null);
  };

  const handleRequestAll = async () => {
    await requestPayment();
  };

  if (!expense) return null;

  const otherPayments = payments.filter(p => p.member_id !== expense.paid_by);
  const otherPaidCount = otherPayments.filter(p => p.is_paid).length;
  const otherTotalCount = otherPayments.length;
  const paidPercent = otherTotalCount > 0 ? Math.round((otherPaidCount / otherTotalCount) * 100) : 100;
  const allPaid = otherTotalCount > 0 ? otherPayments.every(p => p.is_paid) : true;

  return (
    <BottomSheet isOpen={isOpen} onClose={() => { onClose(); setConfirmDelete(false); }} title={expense.title}>
      <div className="space-y-4 pb-8">

        {/* ── Expense summary ───────────────────────────────── */}
        <div className="flex items-center gap-3 py-3 px-4 rounded-2xl"
          style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
          <CategoryIcon category={expense.category} size="md" />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
              Paid by {isPayer ? 'You' : expense.paid_by_user?.name}
              {' · '}{formatRelativeDate(expense.created_at)}
            </p>
            <div className="flex items-center gap-2 mt-0.5">
              <p className="text-lg font-black" style={{ color: 'white', fontFamily: 'var(--font-display)' }}>
                {formatCurrency(expense.amount)}
              </p>
              <span
                className="text-xs font-bold px-2 py-0.5 rounded-full"
                style={{
                  background: allPaid ? 'rgba(34,197,94,0.12)' : 'rgba(249,115,22,0.12)',
                  color: allPaid ? '#4ade80' : '#fb923c',
                  border: `1px solid ${allPaid ? 'rgba(34,197,94,0.25)' : 'rgba(249,115,22,0.25)'}`,
                }}
              >
                {allPaid ? '🟢 Settled' : '🟠 Pending'}
              </span>
            </div>
          </div>
        </div>

        {/* ── Progress bar ──────────────────────────────────── */}
        {payments.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <p className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                {otherPaidCount} of {otherTotalCount} roommates paid
              </p>
              <p className="text-xs font-bold" style={{ color: allPaid ? '#4ade80' : '#fb923c' }}>
                {paidPercent}%
              </p>
            </div>
            <div className="h-2 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.08)' }}>
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${paidPercent}%` }}
                transition={{ type: 'spring', stiffness: 200, damping: 25 }}
                className="h-full rounded-full"
                style={{ background: allPaid ? 'linear-gradient(90deg, #22c55e, #4ade80)' : 'linear-gradient(90deg, #f97316, #fbbf24)' }}
              />
            </div>
            <div className="flex justify-between mt-1.5">
              <p className="text-xs font-semibold" style={{ color: '#4ade80' }}>
                ✓ {formatCurrency(totalPaid)} received
              </p>
              <p className="text-xs font-semibold" style={{ color: '#fb923c' }}>
                ⏳ {formatCurrency(totalPending)} pending
              </p>
            </div>
          </div>
        )}

        {/* ── Members payment list ───────────────────────────── */}
        <div>
          <p className="text-xs font-bold uppercase tracking-wider mb-2" style={{ color: 'var(--text-muted)' }}>
            Payment Status
          </p>
          {payLoading ? (
            <div className="space-y-2">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-14 rounded-2xl animate-pulse"
                  style={{ background: 'rgba(255,255,255,0.05)' }} />
              ))}
            </div>
          ) : payments.length === 0 ? (
            <p className="text-sm text-center py-4" style={{ color: 'var(--text-muted)' }}>
              No payment records yet. Run SQL migration 006 first.
            </p>
          ) : (
            <div className="space-y-2">
              <AnimatePresence mode="popLayout">
                {payments.map(p => (
                  <PaymentRow
                    key={p.member_id}
                    member={p.user || { name: 'Unknown' }}
                    shareAmount={p.share_amount}
                    isPaid={p.is_paid}
                    paidAt={p.paid_at}
                    canMark={canManage}
                    onToggle={() => handleToggle(p.member_id, p.is_paid)}
                    loading={loadingMember === p.member_id}
                  />
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>

        {/* ── Action buttons ─────────────────────────────────── */}
        <div className="space-y-2 border-t pt-4" style={{ borderColor: 'rgba(255,255,255,0.07)' }}>
          {/* Link to Details page */}
          <Link href={`/room/${roomId}/expenses/${expense.id}`}>
            <motion.div whileTap={{ scale: 0.97 }}
              className="flex items-center justify-between p-3 rounded-2xl mb-2 hover:bg-white/5 transition-all cursor-pointer"
              style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
              <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>Go to Expense Details Page</span>
              <ChevronRight size={14} style={{ color: 'var(--text-muted)' }} />
            </motion.div>
          </Link>
          {/* Request all */}
          {canManage && unpaidCount > 0 && (
            <motion.button whileTap={{ scale: 0.97 }}
              onClick={handleRequestAll}
              className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl text-sm font-bold"
              style={{ background: 'rgba(168,85,247,0.12)', border: '1px solid rgba(168,85,247,0.3)', color: '#c4b5fd' }}>
              <Bell size={15} />
              Request Payment from {unpaidCount} member{unpaidCount !== 1 ? 's' : ''}
            </motion.button>
          )}

          {/* Mark all paid */}
          {canManage && !allPaid && (
            <motion.button whileTap={{ scale: 0.97 }}
              onClick={async () => {
                for (const p of payments.filter(p => !p.is_paid)) {
                  await markPaid(p.member_id, true);
                }
                toast.success('All members marked as paid 🎉');
              }}
              className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl text-sm font-bold"
              style={{ background: 'rgba(34,197,94,0.12)', border: '1px solid rgba(34,197,94,0.3)', color: '#4ade80' }}>
              <CheckCheck size={15} />
              Mark All Paid
            </motion.button>
          )}

          {/* Edit */}
          {onEdit && canManage && (
            <motion.button whileTap={{ scale: 0.97 }}
              onClick={() => { onClose(); onEdit(expense); }}
              className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl text-sm font-bold"
              style={{ background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.3)', color: '#818cf8' }}>
              <Pencil size={15} />
              Edit Expense
            </motion.button>
          )}

          {/* Delete */}
          {onDelete && canManage && !confirmDelete && (
            <motion.button whileTap={{ scale: 0.97 }}
              onClick={() => setConfirmDelete(true)}
              className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl text-sm font-bold"
              style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', color: '#f87171' }}>
              <Trash2 size={15} />
              Delete Expense
            </motion.button>
          )}

          <AnimatePresence>
            {confirmDelete && (
              <DeleteSection
                onConfirm={handleDelete}
                onCancel={() => setConfirmDelete(false)}
                loading={deleting}
              />
            )}
          </AnimatePresence>
        </div>
      </div>
    </BottomSheet>
  );
}
