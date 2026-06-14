'use client';

import { use, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { Loader2, Check, X, Users, Clock, ChevronRight } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useRoom, usePendingJoinRequests } from '@/hooks/useRoom';
import { TopBar } from '@/components/layout/TopBar';
import { BottomNav } from '@/components/layout/BottomNav';
import { Avatar } from '@/components/ui/Avatar';
import { SkeletonList } from '@/components/ui/Skeleton';
import { formatRelativeDate } from '@/lib/utils';
import { useRouter } from 'next/navigation';

export default function JoinRequestsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: roomId } = use(params);
  const { user } = useAuth();
  const { room } = useRoom(roomId);
  const router = useRouter();
  const isAdmin = room?.admin_id === user?.id;
  const { requests, loading, refetch } = usePendingJoinRequests(roomId, isAdmin);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [processed, setProcessed] = useState<Set<string>>(new Set());

  const handleAction = async (
    action: 'approve' | 'reject',
    requestId: string,
    targetUserId: string
  ) => {
    const key = `${action}-${requestId}`;
    setActionLoading(key);
    try {
      const res = await fetch(`/api/rooms/${roomId}/members`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, request_id: requestId, user_id: targetUserId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      toast.success(action === 'approve' ? '✅ Member approved!' : '🚫 Request rejected');
      setProcessed(prev => new Set([...prev, requestId]));
      // Realtime will refetch, but also force it
      setTimeout(refetch, 500);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setActionLoading(null);
    }
  };

  const visibleRequests = requests.filter(r => !processed.has(r.id));

  if (!isAdmin && room) {
    return (
      <div className="min-h-dvh" style={{ background: 'var(--background)' }}>
        <TopBar title="Join Requests" showBack backHref={`/room/${roomId}`} />
        <div className="flex flex-col items-center justify-center py-24 gap-4">
          <div className="text-6xl">🔒</div>
          <p className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>Admin Only</p>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Only the room admin can manage requests</p>
        </div>
        <BottomNav />
      </div>
    );
  }

  return (
    <div className="min-h-dvh" style={{ background: 'var(--background)' }}>
      {/* Ambient orbs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <motion.div
          animate={{ scale: [1, 1.1, 1], opacity: [0.15, 0.25, 0.15] }}
          transition={{ duration: 8, repeat: Infinity }}
          className="glow-orb w-80 h-80 -top-20 -right-20"
          style={{ background: 'radial-gradient(circle, rgba(34,197,94,0.4) 0%, transparent 70%)' }}
        />
        <motion.div
          animate={{ scale: [1, 1.2, 1], opacity: [0.08, 0.15, 0.08] }}
          transition={{ duration: 12, repeat: Infinity, delay: 4 }}
          className="glow-orb w-64 h-64 bottom-40 -left-16"
          style={{ background: 'radial-gradient(circle, rgba(99,102,241,0.4) 0%, transparent 70%)' }}
        />
      </div>

      <div className="relative z-10">
        <TopBar
          title="Join Requests"
          subtitle={room?.name || ''}
          showBack
          backHref={`/room/${roomId}/settings`}
        />

        <div className="page-content px-4 py-5">
          {/* Header stats */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="card p-4 mb-5 flex items-center gap-4"
            style={{ border: '1px solid rgba(34,197,94,0.15)' }}
          >
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center"
              style={{
                background: 'linear-gradient(135deg, rgba(34,197,94,0.2), rgba(34,197,94,0.05))',
                border: '1px solid rgba(34,197,94,0.3)',
                boxShadow: '0 0 20px rgba(34,197,94,0.2)',
              }}
            >
              <Users size={22} style={{ color: '#4ade80' }} />
            </div>
            <div>
              <p className="text-2xl font-black" style={{ color: 'white', fontFamily: 'var(--font-display)' }}>
                {visibleRequests.length}
              </p>
              <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                {visibleRequests.length === 1 ? 'Pending request' : 'Pending requests'}
              </p>
            </div>
            {visibleRequests.length > 0 && (
              <div className="ml-auto">
                <span className="badge badge-yellow">Needs action</span>
              </div>
            )}
          </motion.div>

          {/* Requests list */}
          {loading ? (
            <SkeletonList count={3} />
          ) : visibleRequests.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex flex-col items-center justify-center py-20 gap-4"
            >
              <motion.div
                animate={{ y: [0, -10, 0] }}
                transition={{ duration: 3, repeat: Infinity }}
                className="text-6xl"
              >
                🎉
              </motion.div>
              <p className="text-xl font-bold" style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
                All clear!
              </p>
              <p className="text-sm text-center" style={{ color: 'var(--text-muted)' }}>
                No pending join requests.<br />New requests will appear here instantly.
              </p>
            </motion.div>
          ) : (
            <div className="space-y-3">
              <AnimatePresence mode="popLayout">
                {visibleRequests.map((req, i) => (
                  <div key={req.id} className="relative overflow-hidden rounded-3xl" style={{ background: 'rgba(255,255,255,0.01)', border: '1px solid rgba(255,255,255,0.03)' }}>
                    {/* Swipe background indicators */}
                    <div className="absolute inset-0 flex items-center justify-between px-6 pointer-events-none rounded-3xl">
                      <div className="flex items-center gap-2 text-[#4ade80] font-black text-sm">
                        <Check size={18} />
                        <span>Accept</span>
                      </div>
                      <div className="flex items-center gap-2 text-[#f87171] font-black text-sm">
                        <span>Decline</span>
                        <X size={18} />
                      </div>
                    </div>

                    <motion.div
                      layout
                      drag="x"
                      dragConstraints={{ left: 0, right: 0 }}
                      dragElastic={0.6}
                      onDragEnd={(_e, info) => {
                        const threshold = 100;
                        if (info.offset.x > threshold) {
                          handleAction('approve', req.id, req.user_id);
                        } else if (info.offset.x < -threshold) {
                          handleAction('reject', req.id, req.user_id);
                        }
                      }}
                      initial={{ opacity: 0, y: 20, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, x: -100, scale: 0.9 }}
                      whileDrag={{ scale: 1.02, boxShadow: '0 20px 40px rgba(0,0,0,0.5)' }}
                      transition={{
                        delay: i * 0.06,
                        type: 'spring',
                        stiffness: 280,
                        damping: 25,
                      }}
                      className="join-request-card p-5 cursor-grab active:cursor-grabbing"
                    >
                      {/* User info */}
                      <div className="flex items-center gap-3 mb-4">
                        <div className="relative">
                          <Avatar
                            src={req.user?.avatar}
                            name={req.user?.name || 'U'}
                            size="lg"
                          />
                          {/* Pending indicator */}
                          <motion.div
                            animate={{ scale: [1, 1.2, 1] }}
                            transition={{ duration: 2, repeat: Infinity }}
                            className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center"
                            style={{ background: '#22c55e', boxShadow: '0 0 10px rgba(34,197,94,0.6)' }}
                          >
                            <span className="text-white text-xs font-bold">?</span>
                          </motion.div>
                        </div>

                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-base" style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
                            {req.user?.name}
                          </p>
                          <p className="text-sm truncate" style={{ color: 'var(--text-muted)' }}>
                            {req.user?.email}
                          </p>
                          <div className="flex items-center gap-1.5 mt-1">
                            <Clock size={11} style={{ color: 'var(--text-muted)' }} />
                            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                              {formatRelativeDate(req.created_at)}
                            </span>
                          </div>
                        </div>

                        <span className="badge badge-yellow">Pending</span>
                      </div>

                      {/* Divider */}
                      <div className="mb-3" style={{ height: 1, background: 'rgba(255,255,255,0.06)' }} />

                      {/* Action buttons */}
                      <div className="grid grid-cols-2 gap-3">
                        <motion.button
                          whileTap={{ scale: 0.93 }}
                          whileHover={{ scale: 1.02 }}
                          onClick={() => handleAction('reject', req.id, req.user_id)}
                          disabled={actionLoading !== null}
                          className="btn btn-reject flex items-center justify-center gap-2"
                          style={{ padding: '13px 16px' }}
                        >
                          {actionLoading === `reject-${req.id}` ? (
                            <Loader2 size={15} className="animate-spin" />
                          ) : (
                            <>
                              <X size={16} />
                              <span>Decline</span>
                            </>
                          )}
                        </motion.button>

                        <motion.button
                          whileTap={{ scale: 0.93 }}
                          whileHover={{ scale: 1.02 }}
                          onClick={() => handleAction('approve', req.id, req.user_id)}
                          disabled={actionLoading !== null}
                          className="btn btn-accept flex items-center justify-center gap-2"
                          style={{ padding: '13px 16px' }}
                        >
                          {actionLoading === `approve-${req.id}` ? (
                            <Loader2 size={15} className="animate-spin" />
                          ) : (
                            <>
                              <Check size={16} />
                              <span>Accept</span>
                            </>
                          )}
                        </motion.button>
                      </div>
                    </motion.div>
                  </div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>

      <BottomNav />
    </div>
  );
}
