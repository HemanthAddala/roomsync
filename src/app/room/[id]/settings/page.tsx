'use client';

import { use, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { Loader2, Trash2, UserMinus, Copy, Share2, AlertTriangle, Check, X, ShieldCheck, Users, ArrowRight, Bell } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useRoom, usePendingJoinRequests } from '@/hooks/useRoom';
import { TopBar } from '@/components/layout/TopBar';
import { BottomNav } from '@/components/layout/BottomNav';
import { Avatar } from '@/components/ui/Avatar';
import { FadeIn, StaggerContainer, StaggerItem } from '@/components/ui/Animations';
import { SkeletonList } from '@/components/ui/Skeleton';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import Link from 'next/link';

export default function RoomSettingsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: roomId } = use(params);
  const { user } = useAuth();
  const { room, loading, refetch } = useRoom(roomId);
  const router = useRouter();
  const isAdmin = room?.admin_id === user?.id;
  const { requests, refetch: refetchRequests } = usePendingJoinRequests(roomId, isAdmin);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const supabase = createClient();

  const handleMemberAction = async (
    action: 'approve' | 'reject' | 'remove',
    requestId: string | undefined,
    targetUserId: string
  ) => {
    setActionLoading(`${action}-${targetUserId}`);
    try {
      const res = await fetch(`/api/rooms/${roomId}/members`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, request_id: requestId, user_id: targetUserId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success(
        action === 'approve' ? '✅ Member approved!' :
        action === 'reject'  ? '🚫 Request rejected' :
                               '👋 Member removed'
      );
      refetch();
      refetchRequests();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setActionLoading(null);
    }
  };

  const handleDeleteRoom = async () => {
    setActionLoading('delete');
    try {
      const { error } = await supabase.from('rooms').delete().eq('id', roomId);
      if (error) throw error;
      toast.success('Room deleted');
      router.replace('/dashboard');
    } catch {
      toast.error('Failed to delete room');
    } finally {
      setActionLoading(null);
    }
  };

  const copyRoomCode = () => {
    if (room?.room_code) {
      navigator.clipboard.writeText(room.room_code);
      toast.success('Room code copied!');
    }
  };

  if (!isAdmin) {
    return (
      <div className="min-h-dvh" style={{ background: 'var(--background)' }}>
        <TopBar title="Room Settings" showBack backHref={`/room/${roomId}`} />
        <div className="flex flex-col items-center justify-center py-24 gap-4">
          <motion.div animate={{ rotate: [0, -5, 5, 0] }} transition={{ duration: 3, repeat: Infinity }}>
            <div className="w-20 h-20 rounded-3xl flex items-center justify-center text-4xl"
              style={{ background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.3)' }}>
              🔒
            </div>
          </motion.div>
          <p className="text-xl font-black" style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
            Admin Only
          </p>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            Only the room admin can access settings.
          </p>
        </div>
        <BottomNav />
      </div>
    );
  }

  return (
    <div className="min-h-dvh" style={{ background: 'var(--background)' }}>
      {/* Ambient orbs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="glow-orb w-72 h-72 -top-16 -right-16 opacity-20"
          style={{ background: 'radial-gradient(circle, rgba(34,197,94,0.5) 0%, transparent 70%)' }} />
        <div className="glow-orb w-56 h-56 bottom-32 -left-16 opacity-15"
          style={{ background: 'radial-gradient(circle, rgba(99,102,241,0.5) 0%, transparent 70%)' }} />
      </div>

      <div className="relative z-10">
        <TopBar title="Room Settings" subtitle={room?.name || ''} showBack backHref={`/room/${roomId}`} />

        <div className="page-content px-4 py-5 space-y-5">

          {/* Join Requests Quick Access */}
          <FadeIn>
            <Link href={`/room/${roomId}/join-requests`}>
              <motion.div
                whileTap={{ scale: 0.97 }}
                className="join-request-card p-4 flex items-center gap-3"
              >
                <div className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0"
                  style={{
                    background: requests.length > 0 ? 'rgba(34,197,94,0.2)' : 'rgba(255,255,255,0.06)',
                    border: requests.length > 0 ? '1px solid rgba(34,197,94,0.4)' : '1px solid rgba(255,255,255,0.1)',
                    boxShadow: requests.length > 0 ? '0 0 16px rgba(34,197,94,0.2)' : 'none',
                  }}>
                  <Bell size={18} style={{ color: requests.length > 0 ? '#4ade80' : 'var(--text-muted)' }} />
                </div>
                <div className="flex-1">
                  <p className="font-bold" style={{ color: 'var(--text-primary)' }}>Join Requests</p>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {requests.length > 0
                      ? `${requests.length} pending — tap to review`
                      : 'No pending requests'}
                  </p>
                </div>
                {requests.length > 0 && (
                  <motion.span
                    animate={{ scale: [1, 1.15, 1] }}
                    transition={{ duration: 1.5, repeat: Infinity }}
                    className="badge badge-green"
                  >
                    {requests.length}
                  </motion.span>
                )}
                <ArrowRight size={16} style={{ color: 'var(--text-muted)' }} />
              </motion.div>
            </Link>
          </FadeIn>

          {/* Room Code Card */}
          <FadeIn>
            <div className="card p-5" style={{ border: '1px solid rgba(34,197,94,0.15)' }}>
              <div className="flex items-center gap-2 mb-4">
                <ShieldCheck size={16} style={{ color: '#4ade80' }} />
                <p className="text-sm font-bold" style={{ color: 'var(--text-secondary)' }}>Room Code</p>
              </div>
              <div className="rounded-2xl p-4 mb-3"
                style={{ background: 'rgba(34,197,94,0.06)', border: '1px solid rgba(34,197,94,0.15)' }}>
                <p className="text-4xl font-black font-mono tracking-widest text-center"
                  style={{ color: '#4ade80', textShadow: '0 0 20px rgba(34,197,94,0.4)' }}>
                  {room?.room_code}
                </p>
              </div>
              <div className="flex gap-2">
                <button onClick={copyRoomCode}
                  className="btn btn-secondary flex-1 text-sm flex items-center justify-center gap-2">
                  <Copy size={14} />
                  Copy
                </button>
                <button
                  onClick={() => navigator.share?.({
                    title: 'Join my RoomSync room!',
                    text: `Join ${room?.name} on RoomSync. Code: ${room?.room_code}`,
                  }) ?? copyRoomCode()}
                  className="btn btn-primary flex-1 text-sm flex items-center justify-center gap-2">
                  <Share2 size={14} />
                  Share
                </button>
              </div>
              <p className="text-xs text-center mt-3" style={{ color: 'var(--text-muted)' }}>
                {room?.member_count}/{room?.max_members} members
              </p>
            </div>
          </FadeIn>

          {/* Pending Join Requests */}
          <AnimatePresence>
            {requests.length > 0 && (
              <FadeIn delay={0.1}>
                <div className="flex items-center gap-2 mb-3">
                  <h2 className="text-base font-bold" style={{ fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}>
                    Join Requests
                  </h2>
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="badge badge-green"
                  >
                    {requests.length} pending
                  </motion.span>
                </div>
                <div className="space-y-3">
                  {requests.map((req, i) => (
                    <motion.div
                      key={req.id}
                      initial={{ opacity: 0, y: 12, rotateX: -8 }}
                      animate={{ opacity: 1, y: 0, rotateX: 0 }}
                      exit={{ opacity: 0, x: -80, scale: 0.9 }}
                      transition={{ delay: i * 0.08, type: 'spring', stiffness: 280, damping: 25 }}
                      className="join-request-card p-4"
                    >
                      {/* User info */}
                      <div className="flex items-center gap-3 mb-4">
                        <div className="relative">
                          <Avatar src={req.user?.avatar} name={req.user?.name || 'U'} size="md" />
                          <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center"
                            style={{ background: '#22c55e', boxShadow: '0 0 8px rgba(34,197,94,0.6)' }}>
                            <span className="text-white text-xs">?</span>
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-bold" style={{ color: 'var(--text-primary)' }}>{req.user?.name}</p>
                          <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>{req.user?.email}</p>
                        </div>
                        <span className="badge badge-yellow text-xs">Pending</span>
                      </div>

                      {/* Action buttons */}
                      <div className="grid grid-cols-2 gap-2">
                        <motion.button
                          whileTap={{ scale: 0.94 }}
                          whileHover={{ scale: 1.02 }}
                          onClick={() => handleMemberAction('reject', req.id, req.user_id)}
                          disabled={actionLoading !== null}
                          className="btn btn-reject flex items-center justify-center gap-2"
                        >
                          {actionLoading === `reject-${req.user_id}` ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : (
                            <><X size={14} /> Decline</>
                          )}
                        </motion.button>

                        <motion.button
                          whileTap={{ scale: 0.94 }}
                          whileHover={{ scale: 1.02 }}
                          onClick={() => handleMemberAction('approve', req.id, req.user_id)}
                          disabled={actionLoading !== null}
                          className="btn btn-accept flex items-center justify-center gap-2"
                        >
                          {actionLoading === `approve-${req.user_id}` ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : (
                            <><Check size={14} /> Accept</>
                          )}
                        </motion.button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </FadeIn>
            )}
          </AnimatePresence>

          {/* Members list */}
          <FadeIn delay={0.2}>
            <div className="flex items-center gap-2 mb-3">
              <h2 className="text-base font-bold" style={{ fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}>
                Members
              </h2>
              <span className="badge badge-gray">{room?.member_count}</span>
            </div>

            {loading ? (
              <SkeletonList count={3} />
            ) : (
              <StaggerContainer>
                <div className="space-y-2">
                  {room?.members?.map((member, i) => {
                    const isRoomAdmin = member.user_id === room.admin_id;
                    const isSelf = member.user_id === user?.id;

                    return (
                      <StaggerItem key={member.id}>
                        <div className="card p-4 flex items-center gap-3"
                          style={{ border: isRoomAdmin ? '1px solid rgba(34,197,94,0.2)' : '1px solid rgba(255,255,255,0.06)' }}>
                          <div className="relative">
                            <Avatar src={member.user?.avatar} name={member.user?.name || 'U'} size="md" />
                            {isRoomAdmin && (
                              <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center"
                                style={{ background: 'linear-gradient(135deg, #22c55e, #16a34a)', boxShadow: '0 0 8px rgba(34,197,94,0.5)' }}>
                                <ShieldCheck size={10} className="text-white" />
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                              {isSelf ? 'You' : member.user?.name}
                            </p>
                            <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                              {member.user?.email}
                            </p>
                          </div>
                          {isRoomAdmin ? (
                            <span className="badge badge-green">Admin</span>
                          ) : !isSelf ? (
                            <motion.button
                              whileTap={{ scale: 0.88 }}
                              onClick={() => handleMemberAction('remove', undefined, member.user_id)}
                              disabled={actionLoading === `remove-${member.user_id}`}
                              className="w-9 h-9 rounded-xl flex items-center justify-center transition-all"
                              style={{
                                background: 'rgba(239,68,68,0.1)',
                                border: '1px solid rgba(239,68,68,0.2)',
                              }}
                            >
                              {actionLoading === `remove-${member.user_id}` ? (
                                <Loader2 size={14} className="animate-spin" style={{ color: '#f87171' }} />
                              ) : (
                                <UserMinus size={15} style={{ color: '#f87171' }} />
                              )}
                            </motion.button>
                          ) : null}
                        </div>
                      </StaggerItem>
                    );
                  })}
                </div>
              </StaggerContainer>
            )}
          </FadeIn>

          {/* Danger Zone */}
          <FadeIn delay={0.3}>
            <div className="rounded-2xl p-4" style={{ background: 'rgba(239,68,68,0.05)', border: '1px solid rgba(239,68,68,0.15)' }}>
              <h2 className="text-sm font-bold mb-3 flex items-center gap-2" style={{ color: '#f87171' }}>
                <AlertTriangle size={15} />
                Danger Zone
              </h2>
              <AnimatePresence mode="wait">
                {showDeleteConfirm ? (
                  <motion.div
                    key="confirm"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="space-y-3"
                  >
                    <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                      This will permanently delete all expenses, tasks, and settlements. Cannot be undone.
                    </p>
                    <div className="flex gap-2">
                      <button onClick={() => setShowDeleteConfirm(false)} className="btn btn-secondary flex-1 text-sm">
                        Cancel
                      </button>
                      <button onClick={handleDeleteRoom} disabled={actionLoading === 'delete'}
                        className="btn btn-danger flex-1 text-sm">
                        {actionLoading === 'delete' ? <Loader2 size={14} className="animate-spin" /> : 'Delete Forever'}
                      </button>
                    </div>
                  </motion.div>
                ) : (
                  <motion.button
                    key="delete-btn"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => setShowDeleteConfirm(true)}
                    className="btn btn-danger w-full text-sm flex items-center gap-2 justify-center"
                  >
                    <Trash2 size={15} />
                    Delete Room
                  </motion.button>
                )}
              </AnimatePresence>
            </div>
          </FadeIn>
        </div>
      </div>

      <BottomNav />
    </div>
  );
}
