'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Confetti } from '@/components/ui/Confetti';
import { Play, CheckCircle, Clock, Loader2, MoreVertical, Pencil, Trash2, X, AlertTriangle } from 'lucide-react';
import { AvatarStack } from '@/components/ui/Avatar';
import { formatRelativeDate } from '@/lib/utils';
import type { TaskWithMembers, TaskStatus } from '@/types';
import { cn } from '@/lib/utils';

interface TaskCardProps {
  task: TaskWithMembers;
  onStatusChange: (taskId: string, status: TaskStatus) => Promise<{ error: unknown }>;
  onDelete: (taskId: string) => Promise<{ error: unknown }>;
  onEdit?: (task: TaskWithMembers) => void;
  currentUserId: string;
  isAdmin: boolean;
}

/* ── Due-date color helper ───────────────────────────────────── */
function getDueDateStyle(dueDate: string | null, completed: boolean) {
  if (completed) return { color: '#4ade80', label: '' };
  if (!dueDate) return { color: 'var(--text-muted)', label: '' };
  const now = new Date();
  const due = new Date(dueDate);
  const diffDays = Math.floor((due.getTime() - now.setHours(0, 0, 0, 0)) / 86_400_000);
  if (diffDays < 0)  return { color: '#f87171', label: '⚠ Overdue' };
  if (diffDays === 0) return { color: '#fbbf24', label: 'Due today' };
  if (diffDays === 1) return { color: '#fbbf24', label: 'Due tomorrow' };
  return { color: 'var(--text-muted)', label: '' };
}

/* ── Status config ───────────────────────────────────────────── */
const STATUS: Record<TaskStatus, { label: string; badge: string; borderColor: string }> = {
  pending:     { label: 'Pending',     badge: 'badge-yellow', borderColor: 'rgba(234,179,8,0.25)'   },
  in_progress: { label: 'In Progress', badge: 'badge-blue',   borderColor: 'rgba(99,102,241,0.25)'  },
  completed:   { label: 'Done',        badge: 'badge-green',  borderColor: 'rgba(34,197,94,0.2)'    },
};

/* ── Confirmation modal ──────────────────────────────────────── */
function DeleteConfirm({ onConfirm, onCancel, loading }: {
  onConfirm: () => void; onCancel: () => void; loading: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.92 }}
      className="rounded-2xl p-4 mt-3 space-y-3"
      style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)' }}
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangle size={16} style={{ color: '#f87171', flexShrink: 0, marginTop: 2 }} />
        <div>
          <p className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Delete Task?</p>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>This action cannot be undone (5s to undo).</p>
        </div>
      </div>
      <div className="flex gap-2">
        <motion.button whileTap={{ scale: 0.94 }} onClick={onCancel}
          className="flex-1 py-2 rounded-xl text-sm font-bold"
          style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'var(--text-muted)' }}>
          Cancel
        </motion.button>
        <motion.button whileTap={{ scale: 0.94 }} onClick={onConfirm} disabled={loading}
          className="flex-1 py-2 rounded-xl text-sm font-bold flex items-center justify-center gap-1.5"
          style={{ background: 'rgba(239,68,68,0.2)', border: '1px solid rgba(239,68,68,0.4)', color: '#f87171' }}>
          {loading ? <Loader2 size={14} className="animate-spin" /> : <><Trash2 size={13} /> Delete</>}
        </motion.button>
      </div>
    </motion.div>
  );
}

export function TaskCard({ task, onStatusChange, onDelete, onEdit, currentUserId, isAdmin }: TaskCardProps) {
  const [loading, setLoading] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);

  const s = STATUS[task.status];
  const isDone = task.status === 'completed';
  const assignedUsers = task.task_members?.map(tm => tm.user) || [];
  const isAssigned = task.task_members?.some(tm => tm.member_id === currentUserId);
  const isCreator = task.created_by === currentUserId;
  const canModify = isAdmin || isAssigned;
  const canManage = isAdmin || isCreator;

  const dueStyle = getDueDateStyle(task.due_date, isDone);

  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

  const handleStart = async () => {
    setLoading('start');
    await onStatusChange(task.id, 'in_progress');
    setLoading(null);
  };

  const handleComplete = async () => {
    setLoading('complete');
    const res = await onStatusChange(task.id, 'completed');
    setLoading(null);
    if (res && !(res as any).error) {
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 4500);
    }
  };

  const handleDelete = async () => {
    setLoading('delete');
    await onDelete(task.id);
    setLoading(null);
    setConfirmDelete(false);
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: isDone ? 0.7 : 1, y: 0 }}
      exit={{ opacity: 0, x: -30, height: 0 }}
      className="card p-4"
      style={{ border: `1px solid ${s.borderColor}` }}
    >
      {/* ── Header ─────────────────────────────────────── */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <h3
            className={cn('font-semibold text-sm', isDone && 'line-through')}
            style={{ color: isDone ? 'var(--text-muted)' : 'var(--text-primary)' }}
          >
            {task.title}
          </h3>

          {/* Due date */}
          {task.due_date && !isDone && (
            <p className="text-xs mt-0.5 flex items-center gap-1" style={{ color: dueStyle.color }}>
              <Clock size={10} />
              {dueStyle.label || `Due ${formatDate(task.due_date)}`}
              {!dueStyle.label && ` · ${formatDate(task.due_date)}`}
            </p>
          )}

          {/* Completed at */}
          {isDone && task.completed_at && (
            <p className="text-xs mt-0.5 flex items-center gap-1" style={{ color: '#4ade80' }}>
              <CheckCircle size={10} />
              Completed {formatRelativeDate(task.completed_at)}
            </p>
          )}

          {task.notes && (
            <p className="text-xs mt-1 line-clamp-2" style={{ color: 'var(--text-muted)' }}>
              {task.notes}
            </p>
          )}
        </div>

        <div className="flex items-center gap-1.5 flex-shrink-0">
          <span className={`badge ${s.badge}`}>{s.label}</span>

          {/* ⋮ Menu */}
          {canManage && (
            <div className="relative">
              <motion.button
                whileTap={{ scale: 0.88 }}
                onClick={() => { setMenuOpen(v => !v); setConfirmDelete(false); }}
                className="w-7 h-7 rounded-lg flex items-center justify-center"
                style={{ background: menuOpen ? 'rgba(255,255,255,0.08)' : 'transparent' }}
              >
                <MoreVertical size={14} style={{ color: 'var(--text-muted)' }} />
              </motion.button>

              <AnimatePresence>
                {menuOpen && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9, y: -8 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9, y: -8 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 25 }}
                    className="absolute right-0 top-8 z-20 rounded-2xl overflow-hidden py-1 min-w-[140px]"
                    style={{ background: '#1a2235', border: '1px solid rgba(255,255,255,0.1)', boxShadow: '0 16px 40px rgba(0,0,0,0.4)' }}
                  >
                    {onEdit && (
                      <button
                        onClick={() => { setMenuOpen(false); onEdit(task); }}
                        className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-left transition-colors hover:bg-white/5"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        <Pencil size={13} style={{ color: '#818cf8' }} /> Edit Task
                      </button>
                    )}
                    <button
                      onClick={() => { setMenuOpen(false); setConfirmDelete(true); }}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-left transition-colors hover:bg-red-500/10"
                      style={{ color: '#f87171' }}
                    >
                      <Trash2 size={13} /> Delete Task
                    </button>
                    <button
                      onClick={() => setMenuOpen(false)}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-left transition-colors hover:bg-white/5"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      <X size={13} /> Cancel
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>

      {/* ── Assignees ──────────────────────────────────── */}
      {assignedUsers.length > 0 && (
        <div className="flex items-center gap-2 mt-2.5">
          <AvatarStack
            users={assignedUsers.map(u => ({ name: u?.name || '', avatar: u?.avatar }))}
            maxVisible={4}
            size="xs"
          />
          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
            {assignedUsers.length === 1 ? assignedUsers[0]?.name : `${assignedUsers.length} members`}
          </span>
        </div>
      )}

      {/* ── Action buttons ─────────────────────────────── */}
      <AnimatePresence>
        {canModify && !isDone && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            className="flex gap-2 mt-3 pt-3 border-t"
            style={{ borderColor: 'rgba(255,255,255,0.06)' }}
          >
            {task.status === 'pending' && (
              <motion.button
                whileTap={{ scale: 0.94 }}
                onClick={handleStart}
                disabled={loading === 'start'}
                className="flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-xl flex-1 justify-center"
                style={{ background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.25)', color: '#818cf8' }}
              >
                {loading === 'start' ? <Loader2 size={12} className="animate-spin" /> : <><Play size={12} /> Start</>}
              </motion.button>
            )}
            <motion.button
              whileTap={{ scale: 0.94 }}
              onClick={handleComplete}
              disabled={loading === 'complete'}
              className="flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-xl flex-1 justify-center"
              style={{ background: 'rgba(34,197,94,0.12)', border: '1px solid rgba(34,197,94,0.25)', color: '#4ade80' }}
            >
              {loading === 'complete' ? <Loader2 size={12} className="animate-spin" /> : <><CheckCircle size={12} /> Mark Done</>}
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Delete confirmation ─────────────────────────── */}
      <AnimatePresence>
        {confirmDelete && (
          <DeleteConfirm
            onConfirm={handleDelete}
            onCancel={() => setConfirmDelete(false)}
            loading={loading === 'delete'}
          />
        )}
      </AnimatePresence>
      {/* Confetti celebration */}
      <Confetti active={showConfetti} />
    </motion.div>
  );
}
