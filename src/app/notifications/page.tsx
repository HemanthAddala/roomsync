'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useNotifications } from '@/hooks/useNotifications';
import { TopBar } from '@/components/layout/TopBar';
import { BottomNav } from '@/components/layout/BottomNav';
import { SkeletonList } from '@/components/ui/Skeleton';
import { motion, AnimatePresence } from 'framer-motion';
import { formatRelativeDate } from '@/lib/utils';
import { CheckCheck, Check, X, ArrowRight, Bell, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import type { NotificationType } from '@/types';

/* ── Notification metadata ──────────────────────────────────── */
const META: Record<NotificationType, { icon: string; color: string; glow: string; label: string }> = {
  join_request_received:  { icon: '👋', color: 'from-emerald-500/20 to-teal-500/10',    glow: 'rgba(34,197,94,0.3)',   label: 'Join Request'   },
  join_request_accepted:  { icon: '✅', color: 'from-green-500/20 to-emerald-500/10',   glow: 'rgba(34,197,94,0.3)',   label: 'Accepted'       },
  join_request_rejected:  { icon: '❌', color: 'from-red-500/20 to-rose-500/10',        glow: 'rgba(239,68,68,0.3)',   label: 'Rejected'       },
  expense_added:          { icon: '💸', color: 'from-yellow-500/20 to-amber-500/10',    glow: 'rgba(234,179,8,0.3)',   label: 'Expense'        },
  task_assigned:          { icon: '📋', color: 'from-purple-500/20 to-violet-500/10',   glow: 'rgba(168,85,247,0.3)',  label: 'Task'           },
  task_completed:         { icon: '✅', color: 'from-green-500/20 to-emerald-500/10',   glow: 'rgba(34,197,94,0.3)',   label: 'Completed'      },
  payment_pending:        { icon: '💰', color: 'from-orange-500/20 to-amber-500/10',    glow: 'rgba(249,115,22,0.3)', label: 'Payment Due'    },
  payment_received:       { icon: '🤝', color: 'from-green-500/20 to-emerald-500/10',   glow: 'rgba(34,197,94,0.3)',   label: 'Paid'           },
  settlement_completed:   { icon: '🤝', color: 'from-blue-500/20 to-indigo-500/10',     glow: 'rgba(99,102,241,0.3)', label: 'Settlement'     },
  member_removed:         { icon: '👋', color: 'from-orange-500/20 to-red-500/10',      glow: 'rgba(249,115,22,0.3)', label: 'Member'         },
};

export default function NotificationsPage() {
  const { user } = useAuth();
  const router = useRouter();
  const { notifications, unreadCount, loading, markAsRead, markAllAsRead } =
    useNotifications(user?.id || null);

  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());

  /* ── Handle join request accept / reject ─────────────────── */
  const handleJoinAction = async (
    action: 'approve' | 'reject',
    notif: (typeof notifications)[0]
  ) => {
    const meta = notif.metadata as Record<string, string> | undefined;
    const roomId    = meta?.room_id;
    const requestId = meta?.request_id;
    const userId    = meta?.requester_id;

    if (!roomId || !requestId || !userId) {
      toast.error('Missing request info — please manage via Room Settings');
      return;
    }

    const key = `${action}-${notif.id}`;
    setActionLoading(key);
    try {
      const res = await fetch(`/api/rooms/${roomId}/members`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, request_id: requestId, user_id: userId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      toast.success(action === 'approve' ? '✅ Member approved!' : '🚫 Request rejected');
      await markAsRead(notif.id);
      setDismissed(prev => new Set([...prev, notif.id]));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setActionLoading(null);
    }
  };

  const visibleNotifications = notifications.filter(n => !dismissed.has(n.id));

  return (
    <div className="min-h-dvh" style={{ background: 'var(--background)' }}>

      {/* Ambient orbs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="glow-orb w-80 h-80 -top-20 -right-20 opacity-30"
          style={{ background: 'radial-gradient(circle, rgba(34,197,94,0.4) 0%, transparent 70%)' }} />
        <div className="glow-orb w-64 h-64 bottom-40 -left-20 opacity-20"
          style={{ background: 'radial-gradient(circle, rgba(99,102,241,0.5) 0%, transparent 70%)' }} />
      </div>

      <div className="relative z-10">
        <TopBar
          title="Notifications"
          subtitle={unreadCount > 0 ? `${unreadCount} unread` : 'All caught up!'}
          showBack
          backHref="/dashboard"
          rightElement={
            unreadCount > 0 ? (
              <motion.button
                whileTap={{ scale: 0.94 }}
                onClick={markAllAsRead}
                className="flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full"
                style={{
                  background: 'rgba(34,197,94,0.15)',
                  border: '1px solid rgba(34,197,94,0.3)',
                  color: '#4ade80',
                }}
              >
                <CheckCheck size={13} />
                Mark all read
              </motion.button>
            ) : undefined
          }
        />

        <div className="page-content px-4 py-4">
          {loading ? (
            <SkeletonList count={5} />
          ) : visibleNotifications.length === 0 ? (
            /* ── Empty state ─────────────────────────────────── */
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: 'spring', stiffness: 200, damping: 20 }}
              className="flex flex-col items-center justify-center py-24 gap-4"
            >
              <motion.div
                animate={{ rotate: [0, -10, 10, -10, 0], y: [0, -8, 0] }}
                transition={{ duration: 3, repeat: Infinity, repeatDelay: 2 }}
                className="text-7xl"
              >
                🔔
              </motion.div>
              <div className="text-center">
                <p className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
                  You're all caught up!
                </p>
                <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
                  New join requests and expenses will appear here
                </p>
              </div>
            </motion.div>
          ) : (
            <div className="space-y-3">
              <AnimatePresence mode="popLayout">
                {visibleNotifications.map((notif, i) => {
                  const type = notif.type as NotificationType;
                  const meta = META[type] ?? META.expense_added;
                  const isJoinRequest = type === 'join_request_received';
                  const notifMeta = notif.metadata as Record<string, string> | undefined;

                  return (
                    <motion.div
                      key={notif.id}
                      layout
                      initial={{ opacity: 0, y: 20, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, x: -100, scale: 0.9 }}
                      transition={{
                        delay: i * 0.05,
                        type: 'spring',
                        stiffness: 300,
                        damping: 30,
                      }}
                      style={{ transformStyle: 'preserve-3d' }}
                    >
                      {isJoinRequest && !notif.read ? (
                        /* ── Join Request Card ─────────────────────────── */
                        <div className="join-request-card p-4">
                          {/* Header */}
                          <div className="flex items-start gap-3 mb-4">
                            {/* Avatar with glow */}
                            <div className="relative flex-shrink-0">
                              <div
                                className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl"
                                style={{
                                  background: `linear-gradient(135deg, ${meta.color.split(' ')[0].replace('from-', 'rgba(34,197,94,0.2)')}, rgba(34,197,94,0.05))`,
                                  boxShadow: `0 0 20px ${meta.glow}`,
                                }}
                              >
                                {meta.icon}
                              </div>
                              <div
                                className="absolute -top-1 -right-1 w-4 h-4 rounded-full border-2 flex items-center justify-center"
                                style={{ background: 'var(--background)', borderColor: 'var(--background)' }}
                              >
                                <div className="notif-dot w-2 h-2" />
                              </div>
                            </div>

                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-0.5">
                                <span className="badge badge-green text-xs">{meta.label}</span>
                              </div>
                              <p className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>
                                {notif.title}
                              </p>
                              <p className="text-xs mt-0.5 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                                {notif.message}
                              </p>
                              <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                                {formatRelativeDate(notif.created_at)}
                              </p>
                            </div>
                          </div>

                          {/* Action buttons */}
                          <div className="grid grid-cols-2 gap-2">
                            <motion.button
                              whileTap={{ scale: 0.95 }}
                              whileHover={{ scale: 1.02 }}
                              onClick={() => handleJoinAction('reject', notif)}
                              disabled={actionLoading !== null}
                              className="btn btn-reject flex items-center justify-center gap-2"
                            >
                              {actionLoading === `reject-${notif.id}` ? (
                                <Loader2 size={14} className="animate-spin" />
                              ) : (
                                <>
                                  <X size={15} />
                                  Decline
                                </>
                              )}
                            </motion.button>

                            <motion.button
                              whileTap={{ scale: 0.95 }}
                              whileHover={{ scale: 1.02 }}
                              onClick={() => handleJoinAction('approve', notif)}
                              disabled={actionLoading !== null}
                              className="btn btn-accept flex items-center justify-center gap-2"
                            >
                              {actionLoading === `approve-${notif.id}` ? (
                                <Loader2 size={14} className="animate-spin" />
                              ) : (
                                <>
                                  <Check size={15} />
                                  Accept
                                </>
                              )}
                            </motion.button>
                          </div>

                          {/* Manage link */}
                          {notifMeta?.room_id && (
                            <button
                              onClick={() => router.push(`/room/${notifMeta.room_id}/settings`)}
                              className="mt-2 w-full text-center text-xs flex items-center justify-center gap-1"
                              style={{ color: 'var(--text-muted)' }}
                            >
                              Manage in Room Settings
                              <ArrowRight size={11} />
                            </button>
                          )}
                        </div>
                      ) : (
                        /* ── Regular Notification Card ─────────────────── */
                        <motion.div
                          whileTap={{ scale: 0.98 }}
                          onClick={() => {
                            if (!notif.read) markAsRead(notif.id);
                            // Navigate based on type
                            const m = notif.metadata as Record<string, string> | undefined;
                            if (m?.room_id) {
                              if (type === 'expense_added') router.push(`/room/${m.room_id}/expenses`);
                              else if (type === 'task_assigned') router.push(`/room/${m.room_id}/tasks`);
                              else if (type === 'settlement_completed') router.push(`/room/${m.room_id}/balances`);
                              else router.push(`/room/${m.room_id}`);
                            }
                          }}
                          className="card p-4 cursor-pointer"
                          style={{
                            borderLeft: !notif.read ? '3px solid #22c55e' : undefined,
                          }}
                        >
                          <div className="flex items-start gap-3">
                            <motion.div
                              whileHover={{ scale: 1.1, rotate: 5 }}
                              className="w-10 h-10 rounded-xl flex items-center justify-center text-xl flex-shrink-0"
                              style={{
                                background: `linear-gradient(135deg, ${meta.color})`,
                                boxShadow: !notif.read ? `0 0 15px ${meta.glow}` : 'none',
                              }}
                            >
                              {meta.icon}
                            </motion.div>

                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <p className="font-semibold text-sm truncate" style={{ color: 'var(--text-primary)' }}>
                                  {notif.title}
                                </p>
                                {!notif.read && <div className="notif-dot flex-shrink-0" />}
                              </div>
                              <p className="text-xs mt-0.5 leading-relaxed line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
                                {notif.message}
                              </p>
                              <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                                {formatRelativeDate(notif.created_at)}
                              </p>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>

      <BottomNav />
    </div>
  );
}
