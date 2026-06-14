'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { MoreHorizontal } from 'lucide-react';
import { formatCurrency, formatRelativeDate } from '@/lib/utils';
import { CategoryIcon } from './CategoryIcon';
import { Avatar } from '@/components/ui/Avatar';
import { ExpenseActionsSheet } from './ExpenseActionsSheet';
import type { ExpenseWithDetails } from '@/types';

interface ExpenseCardProps {
  expense: ExpenseWithDetails;
  currentUserId: string;
  roomId?: string;
  isAdmin?: boolean;
  onEdit?: (expense: ExpenseWithDetails) => void;
  onDelete?: (expenseId: string) => Promise<{ error: unknown }>;
  onToggleSettled?: (expenseId: string, settled: boolean) => void;
}

/* ── Settlement badge ────────────────────────────────────── */
function SettlementBadge({ settled }: { settled: boolean }) {
  return (
    <motion.span
      layout
      className="text-xs font-bold px-2 py-0.5 rounded-full"
      style={{
        background: settled ? 'rgba(34,197,94,0.12)' : 'rgba(249,115,22,0.12)',
        color: settled ? '#4ade80' : '#fb923c',
        border: `1px solid ${settled ? 'rgba(34,197,94,0.25)' : 'rgba(249,115,22,0.25)'}`,
      }}
    >
      {settled ? '🟢 Settled' : '🟠 Pending'}
    </motion.span>
  );
}

const SPLIT_TYPE: Record<string, { label: string; bg: string; color: string }> = {
  equal:  { label: '÷ Equal',  bg: 'rgba(34,197,94,0.1)',  color: '#4ade80' },
  custom: { label: '✓ Custom', bg: 'rgba(99,102,241,0.1)', color: '#818cf8' },
};

export function ExpenseCard({
  expense, currentUserId, roomId = '', isAdmin, onEdit, onDelete, onToggleSettled,
}: ExpenseCardProps) {
  const [sheetOpen, setSheetOpen] = useState(false);

  const myShare = expense.expense_members?.find(em => em.member_id === currentUserId)?.share_amount ?? 0;
  const isPayer = expense.paid_by === currentUserId;
  const type = SPLIT_TYPE[expense.expense_type] ?? SPLIT_TYPE.equal;

  return (
    <>
      <motion.div
        layout
        whileHover={{ x: 2 }}
        whileTap={{ scale: 0.99 }}
        className="card p-4 cursor-pointer"
        style={{
          border: expense.settled
            ? '1px solid rgba(34,197,94,0.18)'
            : '1px solid rgba(255,255,255,0.07)',
          opacity: expense.settled ? 0.82 : 1,
        }}
        onClick={() => setSheetOpen(true)}
      >
        <div className="flex items-center gap-3">
          {/* Category Icon */}
          <CategoryIcon category={expense.category} size="md" />

          {/* Details */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <p className="font-semibold text-sm truncate"
                style={{ color: expense.settled ? 'var(--text-muted)' : 'var(--text-primary)' }}>
                {expense.title}
              </p>
              <span className="text-xs font-bold px-2 py-0.5 rounded-full flex-shrink-0"
                style={{ background: type.bg, color: type.color }}>
                {type.label}
              </span>
            </div>

            <div className="flex items-center gap-1.5 mt-1">
              <Avatar src={expense.paid_by_user?.avatar} name={expense.paid_by_user?.name || '?'} size="xs" />
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {isPayer ? 'You paid' : `${expense.paid_by_user?.name} paid`}
              </span>
              <span style={{ color: 'var(--text-muted)' }}>·</span>
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {formatRelativeDate(expense.created_at)}
              </span>
            </div>

            <div className="mt-1.5">
              <SettlementBadge settled={expense.settled ?? false} />
            </div>
          </div>

          {/* Amount + chevron */}
          <div className="flex flex-col items-end gap-1 flex-shrink-0">
            <p className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>
              {formatCurrency(expense.amount)}
            </p>
            {myShare > 0 && (
              <p className="text-xs font-semibold"
                style={{ color: isPayer ? '#4ade80' : '#f87171' }}>
                {isPayer
                  ? `+${formatCurrency(expense.amount - myShare)}`
                  : `-${formatCurrency(myShare)}`}
              </p>
            )}
            <div className="w-6 h-6 rounded-lg flex items-center justify-center mt-0.5"
              style={{ background: 'rgba(255,255,255,0.06)' }}>
              <MoreHorizontal size={13} style={{ color: 'var(--text-muted)' }} />
            </div>
          </div>
        </div>
      </motion.div>

      {/* Bottom Sheet — opens on tap */}
      <ExpenseActionsSheet
        isOpen={sheetOpen}
        onClose={() => setSheetOpen(false)}
        expense={expense}
        roomId={roomId}
        currentUserId={currentUserId}
        isAdmin={isAdmin}
        onEdit={onEdit}
        onDelete={onDelete}
      />
    </>
  );
}
