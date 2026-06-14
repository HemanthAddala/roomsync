'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { Loader2, Plus, Users, Package, Check, X, ChevronRight, Bell, AlertCircle, ArrowRight } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { useUserRooms, useAdminPendingRequests } from '@/hooks/useRoom';
import { useNotifications } from '@/hooks/useNotifications';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Avatar } from '@/components/ui/Avatar';
import { SkeletonList } from '@/components/ui/Skeleton';
import { StaggerContainer, StaggerItem } from '@/components/ui/Animations';
import { TopBar } from '@/components/layout/TopBar';
import { BottomNav } from '@/components/layout/BottomNav';
import Link from 'next/link';

export default function DashboardPage() {
  const { user, signOut } = useAuth();
  const { rooms, loading, refetch } = useUserRooms(user?.id || null);
  const { unreadCount } = useNotifications(user?.id || null);
  const { requestsByRoom, totalPending, refetch: refetchRequests } = useAdminPendingRequests(user?.id || null);
  const router = useRouter();

  const [showCreateSheet, setShowCreateSheet] = useState(false);
  const [showJoinSheet, setShowJoinSheet] = useState(false);
  const [createForm, setCreateForm] = useState({ name: '', description: '', max_members: '6' });
  const [createLoading, setCreateLoading] = useState(false);
  const [createdRoom, setCreatedRoom] = useState<{ room_code: string; name: string } | null>(null);
  const [joinCode, setJoinCode] = useState('');
  const [joinLoading, setJoinLoading] = useState(false);
  const [previewRoom, setPreviewRoom] = useState<{
    id: string; name: string; admin: { name: string }; current_members: number; max_members: number;
  } | null>(null);
  const [joinRequested, setJoinRequested] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const [pendingPayments, setPendingPayments] = useState<any[]>([]);
  const [paymentsLoading, setPaymentsLoading] = useState(false);

  useEffect(() => {
    if (!user?.id) return;
    setPaymentsLoading(true);
    fetch('/api/payments/pending')
      .then(r => r.json())
      .then(({ data }) => {
        setPendingPayments(data || []);
      })
      .catch(err => console.error(err))
      .finally(() => setPaymentsLoading(false));
  }, [user?.id]);

  const handleCreateRoom = async () => {
    if (!createForm.name.trim()) return;
    setCreateLoading(true);
    try {
      const res = await fetch('/api/rooms', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: createForm.name, description: createForm.description, max_members: Number(createForm.max_members) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setCreatedRoom(data.data);
      refetch();
    } catch (err) { toast.error(err instanceof Error ? err.message : 'Failed to create room'); }
    finally { setCreateLoading(false); }
  };

  const handlePreviewRoom = async () => {
    if (!joinCode.trim()) return;
    setJoinLoading(true);
    try {
      const res = await fetch(`/api/rooms/join?code=${joinCode.toUpperCase()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setPreviewRoom(data.data);
    } catch (err) { toast.error(err instanceof Error ? err.message : 'Room not found'); }
    finally { setJoinLoading(false); }
  };

  const handleJoinRoom = async () => {
    if (!joinCode.trim()) return;
    setJoinLoading(true);
    try {
      const res = await fetch('/api/rooms/join', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ room_code: joinCode }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setJoinRequested(true);
      toast.success('Join request sent!');
    } catch (err) { toast.error(err instanceof Error ? err.message : 'Failed to join'); }
    finally { setJoinLoading(false); }
  };

  const handleJoinAction = async (action: 'approve' | 'reject', roomId: string, requestId: string, userId: string) => {
    const key = `${action}-${requestId}`;
    setActionLoading(key);
    try {
      const res = await fetch(`/api/rooms/${roomId}/members`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, request_id: requestId, user_id: userId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success(action === 'approve' ? '✅ Member approved!' : '🚫 Request rejected');
      refetchRequests();
      refetch();
    } catch (err) { toast.error(err instanceof Error ? err.message : 'Action failed'); }
    finally { setActionLoading(null); }
  };

  const copyRoomCode = (code: string) => { navigator.clipboard.writeText(code); toast.success('Room code copied!'); };

  const roomGradients = [
    'linear-gradient(135deg, #22c55e, #16a34a)',
    'linear-gradient(135deg, #6366f1, #4f46e5)',
    'linear-gradient(135deg, #f59e0b, #d97706)',
    'linear-gradient(135deg, #ec4899, #db2777)',
    'linear-gradient(135deg, #14b8a6, #0d9488)',
  ];

  const pendingRooms = Object.values(requestsByRoom);

  return (
    <div className="min-h-dvh" style={{ background: 'var(--background)' }}>
      {/* Ambient orbs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <motion.div animate={{ scale: [1, 1.1, 1], opacity: [0.15, 0.25, 0.15] }}
          transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
          className="glow-orb w-96 h-96 -top-32 -right-32"
          style={{ background: 'radial-gradient(circle, rgba(34,197,94,0.5) 0%, transparent 70%)' }} />
        <motion.div animate={{ scale: [1, 1.15, 1], opacity: [0.1, 0.2, 0.1] }}
          transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut', delay: 3 }}
          className="glow-orb w-80 h-80 bottom-20 -left-24"
          style={{ background: 'radial-gradient(circle, rgba(99,102,241,0.5) 0%, transparent 70%)' }} />
      </div>

      <div className="relative z-10">
        <TopBar
          title="RoomSync"
          subtitle={`Hey ${user?.name?.split(' ')[0] || 'there'} 👋`}
          notificationHref="/notifications"
          notificationCount={unreadCount}
          rightElement={
            <motion.button whileTap={{ scale: 0.88 }} onClick={signOut}
              className="w-9 h-9 rounded-full overflow-hidden"
              style={{ border: '2px solid rgba(34,197,94,0.4)', boxShadow: '0 0 12px rgba(34,197,94,0.3)' }}>
              <Avatar src={user?.avatar} name={user?.name || 'U'} size="xs" />
            </motion.button>
          }
        />

        <div className="page-content px-4 py-5 space-y-5">

          {/* ── Hero card ────────────────────────── */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 200, damping: 25 }}
            className="hero-gradient rounded-3xl p-6 relative overflow-hidden"
            style={{ minHeight: 140 }}>
            {/* Animated gradient mesh bubbles */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-25">
              <motion.div
                animate={{
                  x: [0, 40, -20, 0],
                  y: [0, -35, 20, 0],
                  scale: [1, 1.25, 0.9, 1],
                }}
                transition={{
                  duration: 14,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                className="absolute -top-12 -left-12 w-56 h-56 rounded-full blur-2xl"
                style={{ background: 'radial-gradient(circle, rgba(34,197,94,0.6) 0%, transparent 70%)' }}
              />
              <motion.div
                animate={{
                  x: [0, -30, 30, 0],
                  y: [0, 45, -25, 0],
                  scale: [1, 0.85, 1.2, 1],
                }}
                transition={{
                  duration: 16,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: 2,
                }}
                className="absolute -bottom-16 -right-16 w-64 h-64 rounded-full blur-2xl"
                style={{ background: 'radial-gradient(circle, rgba(99,102,241,0.6) 0%, transparent 70%)' }}
              />
            </div>
            <div className="relative z-10">
              <p className="text-xs font-semibold uppercase tracking-widest mb-1" style={{ color: 'rgba(34,197,94,0.8)' }}>
                Welcome back
              </p>
              <h2 className="text-3xl font-black" style={{ fontFamily: 'var(--font-display)', color: 'white' }}>
                {user?.name?.split(' ')[0] || 'Roomie'}!
              </h2>
              <p className="text-sm mt-2" style={{ color: 'rgba(255,255,255,0.6)' }}>
                {rooms.length === 0 ? 'Create or join a room to get started 🚀'
                  : `You're in ${rooms.length} room${rooms.length !== 1 ? 's' : ''} · Everything tracked`}
              </p>
              {totalPending > 0 && (
                <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }}
                  className="inline-flex items-center gap-1.5 mt-3 py-1 px-3 rounded-full text-xs font-bold"
                  style={{ background: 'rgba(239,68,68,0.2)', border: '1px solid rgba(239,68,68,0.4)' }}>
                  <motion.span animate={{ scale: [1, 1.2, 1] }} transition={{ duration: 1.5, repeat: Infinity }}>🔔</motion.span>
                  {totalPending} join request{totalPending !== 1 ? 's' : ''} need your attention
                </motion.div>
              )}
            </div>
          </motion.div>

          {/* ── Pending Payments (You Owe) ── */}
          <AnimatePresence>
            {pendingPayments.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-3"
              >
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full" style={{ background: '#f97316', boxShadow: '0 0 8px #f97316' }} />
                  <h2 className="text-sm font-bold" style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
                    Pending Payments
                  </h2>
                </div>

                <div className="space-y-2.5">
                  {pendingPayments.map((item: any, i: number) => {
                    const roomId = item.expense?.room_id;
                    const expenseId = item.expense?.id;
                    return (
                      <Link key={i} href={roomId && expenseId ? `/room/${roomId}/expenses/${expenseId}` : '#'}>
                        <motion.div
                          whileTap={{ scale: 0.98 }}
                          whileHover={{ x: 2 }}
                          className="card p-4 flex items-center justify-between transition-all"
                          style={{ 
                            border: '1px solid rgba(249,115,22,0.2)', 
                            background: 'rgba(249,115,22,0.04)',
                            marginTop: i > 0 ? '8px' : '0px'
                          }}
                        >
                          <div className="flex items-center gap-3">
                            <Avatar
                              src={item.expense?.paid_by_user?.avatar}
                              name={item.expense?.paid_by_user?.name || '?'}
                              size="sm"
                            />
                            <div>
                              <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                                You owe {item.expense?.paid_by_user?.name || 'roommate'}
                              </p>
                              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                                for "{item.expense?.title}"
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <p className="text-sm font-black" style={{ color: '#f87171' }}>
                              −{formatCurrency(item.share_amount)}
                            </p>
                            <ArrowRight size={13} style={{ color: 'var(--text-muted)' }} />
                          </div>
                        </motion.div>
                      </Link>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ── Pending Join Requests cards (admin) ── */}
          <AnimatePresence>
            {pendingRooms.length > 0 && (
              <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
                className="space-y-3">
                <div className="flex items-center gap-2">
                  <motion.div animate={{ scale: [1, 1.15, 1] }} transition={{ duration: 1.5, repeat: Infinity }}
                    className="w-2 h-2 rounded-full" style={{ background: '#ef4444', boxShadow: '0 0 8px #ef4444' }} />
                  <h2 className="text-sm font-bold" style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
                    Pending Join Requests
                  </h2>
                </div>

                {pendingRooms.map(roomGroup => (
                  <motion.div key={roomGroup.room_id} layout
                    className="join-request-card p-4"
                    style={{ borderColor: 'rgba(239,68,68,0.25)' }}>
                    {/* Room header */}
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full" style={{ background: '#ef4444', boxShadow: '0 0 6px #ef4444' }} />
                        <p className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>
                          {roomGroup.room_name}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="badge badge-red">{roomGroup.count} pending</span>
                        <Link href={`/room/${roomGroup.room_id}/join-requests`}>
                          <motion.span whileTap={{ scale: 0.9 }} className="text-xs font-semibold flex items-center gap-0.5"
                            style={{ color: '#4ade80' }}>
                            View all <ChevronRight size={12} />
                          </motion.span>
                        </Link>
                      </div>
                    </div>

                    {/* Show up to 2 requests inline */}
                    <div className="space-y-2">
                      {roomGroup.requests.slice(0, 2).map(req => (
                        <div key={req.id} className="flex items-center gap-3">
                          <Avatar src={req.user?.avatar} name={req.user?.name || 'U'} size="sm" />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                              {req.user?.name}
                            </p>
                            <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                              {req.user?.email}
                            </p>
                          </div>
                          <div className="flex gap-1.5 flex-shrink-0">
                            <motion.button whileTap={{ scale: 0.88 }}
                              onClick={() => handleJoinAction('reject', roomGroup.room_id, req.id, req.user_id)}
                              disabled={actionLoading !== null}
                              className="w-8 h-8 rounded-xl flex items-center justify-center transition-all"
                              style={{ background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.3)' }}>
                              {actionLoading === `reject-${req.id}` ? <Loader2 size={13} className="animate-spin" style={{ color: '#f87171' }} />
                                : <X size={14} style={{ color: '#f87171' }} />}
                            </motion.button>
                            <motion.button whileTap={{ scale: 0.88 }}
                              onClick={() => handleJoinAction('approve', roomGroup.room_id, req.id, req.user_id)}
                              disabled={actionLoading !== null}
                              className="w-8 h-8 rounded-xl flex items-center justify-center transition-all"
                              style={{ background: 'rgba(34,197,94,0.15)', border: '1px solid rgba(34,197,94,0.35)', boxShadow: '0 0 10px rgba(34,197,94,0.2)' }}>
                              {actionLoading === `approve-${req.id}` ? <Loader2 size={13} className="animate-spin" style={{ color: '#4ade80' }} />
                                : <Check size={14} style={{ color: '#4ade80' }} />}
                            </motion.button>
                          </div>
                        </div>
                      ))}
                      {roomGroup.count > 2 && (
                        <Link href={`/room/${roomGroup.room_id}/join-requests`}>
                          <p className="text-xs text-center font-semibold py-1" style={{ color: 'var(--text-muted)' }}>
                            +{roomGroup.count - 2} more → tap to review
                          </p>
                        </Link>
                      )}
                    </div>
                  </motion.div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          {/* ── Action Cards ─────────────────────── */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08, type: 'spring', stiffness: 200 }}
            className="grid grid-cols-2 gap-3">
            <motion.button whileTap={{ scale: 0.94 }} whileHover={{ scale: 1.02, y: -2 }}
              onClick={() => { setCreatedRoom(null); setCreateForm({ name: '', description: '', max_members: '6' }); setShowCreateSheet(true); }}
              className="card p-5 flex flex-col items-center gap-3 text-center relative overflow-hidden"
              style={{ border: '1px solid rgba(34,197,94,0.2)' }}>
              <div className="absolute inset-0 opacity-0 hover:opacity-100 transition-opacity"
                style={{ background: 'radial-gradient(circle at center, rgba(34,197,94,0.06), transparent)' }} />
              <motion.div whileHover={{ rotate: 90 }} transition={{ type: 'spring', stiffness: 300 }}
                className="w-12 h-12 rounded-2xl flex items-center justify-center"
                style={{ background: 'linear-gradient(135deg, rgba(34,197,94,0.2), rgba(34,197,94,0.05))', border: '1px solid rgba(34,197,94,0.3)', boxShadow: '0 0 20px rgba(34,197,94,0.2)' }}>
                <Plus style={{ color: '#4ade80' }} size={24} strokeWidth={2.5} />
              </motion.div>
              <div>
                <p className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>Create Room</p>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>Start fresh</p>
              </div>
            </motion.button>

            <motion.button whileTap={{ scale: 0.94 }} whileHover={{ scale: 1.02, y: -2 }}
              onClick={() => { setPreviewRoom(null); setJoinCode(''); setJoinRequested(false); setShowJoinSheet(true); }}
              className="card p-5 flex flex-col items-center gap-3 text-center relative overflow-hidden"
              style={{ border: '1px solid rgba(99,102,241,0.2)' }}>
              <motion.div whileHover={{ scale: 1.15 }}
                className="w-12 h-12 rounded-2xl flex items-center justify-center"
                style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.2), rgba(99,102,241,0.05))', border: '1px solid rgba(99,102,241,0.3)', boxShadow: '0 0 20px rgba(99,102,241,0.2)' }}>
                <Users style={{ color: '#818cf8' }} size={22} />
              </motion.div>
              <div>
                <p className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>Join Room</p>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>Enter code</p>
              </div>
            </motion.button>
          </motion.div>

          {/* ── My Rooms ─────────────────────────── */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.16 }}>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-bold" style={{ fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}>
                My Rooms
              </h2>
              {rooms.length > 0 && <span className="badge badge-green">{rooms.length}</span>}
            </div>

            {loading ? (
              <SkeletonList count={2} />
            ) : rooms.length === 0 ? (
              <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                className="card p-10 text-center">
                <motion.div animate={{ y: [0, -8, 0] }} transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                  className="text-5xl mb-4">🏠</motion.div>
                <p className="font-bold" style={{ color: 'var(--text-primary)' }}>No rooms yet</p>
                <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>Create or join a room above</p>
              </motion.div>
            ) : (
              <StaggerContainer>
                <div className="space-y-3">
                  {rooms.map((room, index) => {
                    const hasPending = !!requestsByRoom[room.id];
                    const pendingCount = requestsByRoom[room.id]?.count || 0;
                    const isAdmin = room.admin_id === user?.id;

                    return (
                      <StaggerItem key={room.id}>
                        <Link href={`/room/${room.id}`}>
                          <motion.div whileTap={{ scale: 0.97 }} whileHover={{ x: 4, scale: 1.01 }}
                            className="card p-4 flex items-center gap-4"
                            style={{ border: hasPending ? '1px solid rgba(239,68,68,0.2)' : '1px solid rgba(255,255,255,0.06)' }}>
                            {/* Room icon with pending dot */}
                            <div className="relative">
                              <div className="w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0 text-xl font-black"
                                style={{ background: roomGradients[index % roomGradients.length], color: 'white' }}>
                                {room.name[0].toUpperCase()}
                              </div>
                              {hasPending && (
                                <motion.div animate={{ scale: [1, 1.3, 1] }} transition={{ duration: 1.5, repeat: Infinity }}
                                  className="absolute -top-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center text-xs font-black"
                                  style={{ background: '#ef4444', color: 'white', boxShadow: '0 0 10px rgba(239,68,68,0.7)', fontSize: 9 }}>
                                  {pendingCount}
                                </motion.div>
                              )}
                            </div>

                            {/* Room info */}
                            <div className="flex-1 min-w-0">
                              <p className="font-bold truncate" style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
                                {room.name}
                              </p>
                              <div className="flex items-center gap-2 mt-0.5">
                                <Users size={12} style={{ color: 'var(--text-muted)' }} />
                                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                                  {room.member_count}/{room.max_members}
                                </span>
                                {isAdmin && <span className="badge badge-green">Admin</span>}
                              </div>
                            </div>

                            {/* Right side */}
                            <div className="text-right flex-shrink-0">
                              <p className="text-xs font-mono font-bold tracking-widest" style={{ color: 'var(--text-muted)' }}>
                                {room.room_code}
                              </p>
                              <div className="w-2 h-2 rounded-full ml-auto mt-1.5"
                                style={{ background: hasPending ? '#ef4444' : '#22c55e', boxShadow: `0 0 6px ${hasPending ? '#ef4444' : '#22c55e'}` }} />
                            </div>
                          </motion.div>
                        </Link>

                        {/* Inventory quick link */}
                        <Link href={`/room/${room.id}/inventory`}>
                          <motion.div whileTap={{ scale: 0.97 }}
                            className="flex items-center gap-2 px-4 py-2 rounded-xl mt-1.5 transition-all"
                            style={{ background: 'rgba(99,102,241,0.06)', border: '1px solid rgba(99,102,241,0.12)' }}>
                            <Package size={13} style={{ color: '#818cf8' }} />
                            <span className="text-xs font-semibold flex-1" style={{ color: 'var(--text-muted)' }}>
                              Inventory Tracker
                            </span>
                            <ChevronRight size={12} style={{ color: 'var(--text-muted)' }} />
                          </motion.div>
                        </Link>
                      </StaggerItem>
                    );
                  })}
                </div>
              </StaggerContainer>
            )}
          </motion.div>
        </div>
      </div>

      <BottomNav />

      {/* CREATE ROOM SHEET */}
      <BottomSheet isOpen={showCreateSheet} onClose={() => setShowCreateSheet(false)}
        title={createdRoom ? '🎉 Room Created!' : 'Create Room'}>
        {createdRoom ? (
          <div className="space-y-5 text-center">
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 300, damping: 20 }}
              className="w-20 h-20 rounded-3xl mx-auto flex items-center justify-center text-4xl"
              style={{ background: 'linear-gradient(135deg, rgba(34,197,94,0.2), rgba(34,197,94,0.05))', border: '1px solid rgba(34,197,94,0.3)', boxShadow: '0 0 30px rgba(34,197,94,0.2)' }}>
              🏠
            </motion.div>
            <div>
              <h3 className="text-xl font-black" style={{ color: 'var(--text-primary)' }}>{createdRoom.name}</h3>
              <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>Your room is live!</p>
            </div>
            <div className="rounded-2xl p-5" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
              <p className="text-xs font-bold uppercase tracking-widest mb-2" style={{ color: 'var(--text-muted)' }}>Room Code</p>
              <p className="text-4xl font-black tracking-widest font-mono" style={{ color: '#4ade80', textShadow: '0 0 20px rgba(34,197,94,0.4)' }}>
                {createdRoom.room_code}
              </p>
              <p className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>Share with your roommates</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button onClick={() => copyRoomCode(createdRoom.room_code)} className="btn btn-secondary">Copy Code</button>
              <button onClick={() => navigator.share?.({ title: 'Join my room!', text: `Code: ${createdRoom.room_code}` }) ?? copyRoomCode(createdRoom.room_code)} className="btn btn-primary">Share</button>
            </div>
            <button onClick={() => setShowCreateSheet(false)} className="btn btn-ghost w-full">Done</button>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>Room Name *</label>
              <input type="text" className="input" placeholder="e.g., Boys Flat 301"
                value={createForm.name} onChange={e => setCreateForm(p => ({ ...p, name: e.target.value }))} autoFocus />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>Description (optional)</label>
              <input type="text" className="input" placeholder="e.g., 3rd floor, Block A"
                value={createForm.description} onChange={e => setCreateForm(p => ({ ...p, description: e.target.value }))} />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-secondary)' }}>Max Members</label>
              <div className="grid grid-cols-4 gap-2">
                {['2', '4', '6', '8', '10', '12', '15', '20'].map(n => (
                  <button key={n} type="button" onClick={() => setCreateForm(p => ({ ...p, max_members: n }))}
                    className="py-2.5 rounded-xl text-sm font-bold transition-all"
                    style={{
                      background: createForm.max_members === n ? 'rgba(34,197,94,0.15)' : 'rgba(255,255,255,0.04)',
                      border: createForm.max_members === n ? '1.5px solid rgba(34,197,94,0.5)' : '1px solid rgba(255,255,255,0.08)',
                      color: createForm.max_members === n ? '#4ade80' : 'var(--text-secondary)',
                    }}>
                    {n}
                  </button>
                ))}
              </div>
            </div>
            <button onClick={handleCreateRoom} disabled={createLoading || !createForm.name.trim()} className="btn btn-primary w-full">
              {createLoading ? <Loader2 size={18} className="animate-spin" /> : 'Create Room'}
            </button>
          </div>
        )}
      </BottomSheet>

      {/* JOIN ROOM SHEET */}
      <BottomSheet isOpen={showJoinSheet} onClose={() => setShowJoinSheet(false)} title="Join a Room">
        {joinRequested ? (
          <div className="text-center py-8 space-y-4">
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 300 }}
              className="text-6xl">✅</motion.div>
            <h3 className="text-xl font-black" style={{ color: 'var(--text-primary)' }}>Request Sent!</h3>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              Waiting for admin to approve you to <span className="font-bold" style={{ color: 'var(--text-secondary)' }}>{previewRoom?.name}</span>
            </p>
            <button onClick={() => setShowJoinSheet(false)} className="btn btn-primary w-full mt-4">Got it!</button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex gap-2">
              <input type="text" className="input font-mono text-lg tracking-widest uppercase"
                placeholder="ABCXYZ" value={joinCode}
                onChange={e => { setJoinCode(e.target.value.toUpperCase().slice(0, 6)); setPreviewRoom(null); }}
                maxLength={6} autoFocus />
              <button onClick={handlePreviewRoom} disabled={joinCode.length < 6 || joinLoading} className="btn btn-secondary px-5 flex-shrink-0">
                {joinLoading ? <Loader2 size={16} className="animate-spin" /> : 'Find'}
              </button>
            </div>
            <AnimatePresence>
              {previewRoom && (
                <motion.div initial={{ opacity: 0, y: 10, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="rounded-2xl p-4 space-y-2"
                  style={{ background: 'rgba(34,197,94,0.06)', border: '1px solid rgba(34,197,94,0.2)' }}>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl"
                      style={{ background: 'rgba(34,197,94,0.15)' }}>🏠</div>
                    <div>
                      <p className="font-bold" style={{ color: 'var(--text-primary)' }}>{previewRoom.name}</p>
                      <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Admin: {previewRoom.admin?.name}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Users size={14} style={{ color: 'var(--text-muted)' }} />
                    <span style={{ color: 'var(--text-secondary)' }}>{previewRoom.current_members}/{previewRoom.max_members} members</span>
                    {previewRoom.current_members >= previewRoom.max_members && <span className="badge badge-red ml-auto">Full</span>}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
            <button onClick={handleJoinRoom}
              disabled={!previewRoom || joinLoading || (previewRoom?.current_members ?? 0) >= (previewRoom?.max_members ?? 0)}
              className="btn btn-primary w-full">
              {joinLoading ? <Loader2 size={18} className="animate-spin" /> : 'Request to Join'}
            </button>
          </div>
        )}
      </BottomSheet>
    </div>
  );
}
