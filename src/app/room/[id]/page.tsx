'use client';

import { use, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users, Receipt, CheckSquare, ArrowRight, ShieldCheck,
  Copy, Share2, Settings, TrendingDown, Bell, AlertCircle, TrendingUp, ChevronRight
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { useRoom, usePendingJoinRequests } from '@/hooks/useRoom';
import { useExpenses, useMonthlyExpenses } from '@/hooks/useExpenses';
import { useTasks } from '@/hooks/useTasks';
import { useNotifications } from '@/hooks/useNotifications';
import { useBalances } from '@/hooks/useBalances';
import { TopBar } from '@/components/layout/TopBar';
import { BottomNav } from '@/components/layout/BottomNav';
import { ExpenseCard } from '@/components/expenses/ExpenseCard';
import { TaskCard } from '@/components/tasks/TaskCard';
import { SkeletonDashboard } from '@/components/ui/Skeleton';
import { Avatar, AvatarStack } from '@/components/ui/Avatar';
import { FadeIn, StaggerContainer, StaggerItem } from '@/components/ui/Animations';
import { formatCurrency } from '@/lib/utils';
import Link from 'next/link';

export default function RoomPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: roomId } = use(params);
  const { user } = useAuth();
  const { room, loading: roomLoading } = useRoom(roomId);
  const { expenses, loading: expLoading } = useExpenses(roomId);
  const { tasks, updateTaskStatus: updateStatus, deleteTask: delTask } = useTasks(roomId);
  const { unreadCount } = useNotifications(user?.id || null);
  const monthlyTotal = useMonthlyExpenses(roomId);
  const isAdmin = room?.admin_id === user?.id;
  const { requests } = usePendingJoinRequests(roomId, isAdmin);
  const [codeCopied, setCodeCopied] = useState(false);
  const supabase = createClient();

  // Pending payments "you owe"
  const [pendingOwed, setPendingOwed] = useState<any[]>([]);
  useEffect(() => {
    if (!user?.id) return;
    fetch('/api/payments/pending')
      .then(async r => {
        if (!r.ok) throw new Error(`HTTP error! status: ${r.status}`);
        const { data } = await r.json();
        // Filter to this room
        setPendingOwed((data || []).filter((item: any) => item.expense?.room_id === roomId));
      })
      .catch(err => {
        console.error('RoomSync: Failed to fetch pending owed payments on RoomPage:', err);
      });
  }, [user?.id, roomId]);

  // Pending receivables (you are the creator/payer)
  const [receivables, setReceivables] = useState<any[]>([]);
  useEffect(() => {
    if (!user?.id || !roomId) return;
    async function fetchReceivables() {
      try {
        const { data, error } = await supabase
          .from('expense_payment_status')
          .select(`
            share_amount,
            is_paid,
            user:users(name, avatar),
            expense:expenses!inner(id, title, room_id, paid_by)
          `)
          .eq('is_paid', false)
          .eq('expense.room_id', roomId)
          .eq('expense.paid_by', user!.id);

        if (error) throw error;
        setReceivables(data || []);
      } catch (err) {
        console.error('RoomSync: Failed to fetch receivables on RoomPage:', err);
      }
    }
    fetchReceivables();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, roomId]);

  const members = room?.members?.map(m => m.user).filter(Boolean) || [];
  const allPaymentStatuses = expenses.flatMap((e: any) => e.expense_payment_status || []);

  const { myBalance, settlements } = useBalances(
    members as any[],
    expenses,
    allPaymentStatuses,
    user?.id || null
  );

  const recentExpenses = expenses.slice(0, 3);
  const recentTasks = tasks.slice(0, 3);
  const pendingSettlements = settlements.filter(
    s => s.payer_id === user?.id || s.receiver_id === user?.id
  );

  const balanceDisplay = myBalance?.net_balance ?? 0;
  const isPositive = balanceDisplay >= 0;

  const copyCode = () => {
    if (!room?.room_code) return;
    navigator.clipboard.writeText(room.room_code);
    setCodeCopied(true);
    toast.success('Room code copied!');
    setTimeout(() => setCodeCopied(false), 2000);
  };

  const shareRoom = () => {
    const text = `Join ${room?.name} on RoomSync! Code: ${room?.room_code}`;
    navigator.share?.({ title: 'Join my room!', text }) ?? copyCode();
  };

  if (roomLoading) {
    return (
      <div className="min-h-dvh" style={{ background: 'var(--background)' }}>
        <div className="h-14" style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }} />
        <div className="px-4 py-4"><SkeletonDashboard /></div>
        <BottomNav />
      </div>
    );
  }

  if (!room) {
    return (
      <div className="min-h-dvh flex items-center justify-center" style={{ background: 'var(--background)' }}>
        <p style={{ color: 'var(--text-muted)' }}>Room not found</p>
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
          className="glow-orb w-72 h-72 -top-20 -right-20"
          style={{
            background: isPositive
              ? 'radial-gradient(circle, rgba(34,197,94,0.5) 0%, transparent 70%)'
              : 'radial-gradient(circle, rgba(239,68,68,0.4) 0%, transparent 70%)',
          }}
        />
        <motion.div
          animate={{ scale: [1, 1.15, 1], opacity: [0.08, 0.15, 0.08] }}
          transition={{ duration: 12, repeat: Infinity, delay: 4 }}
          className="glow-orb w-56 h-56 bottom-40 -left-16"
          style={{ background: 'radial-gradient(circle, rgba(99,102,241,0.4) 0%, transparent 70%)' }}
        />
      </div>

      <div className="relative z-10">
        <TopBar
          title={room.name}
          subtitle={`${room.member_count} members`}
          showBack
          backHref="/dashboard"
          notificationHref="/notifications"
          notificationCount={unreadCount}
          rightElement={
            <Link href={`/room/${roomId}/settings`}>
              <motion.div
                whileTap={{ scale: 0.88 }}
                className="w-9 h-9 rounded-xl flex items-center justify-center"
                style={{
                  background: isAdmin ? 'rgba(34,197,94,0.15)' : 'rgba(255,255,255,0.06)',
                  border: isAdmin ? '1px solid rgba(34,197,94,0.3)' : '1px solid rgba(255,255,255,0.1)',
                }}
              >
                {isAdmin
                  ? <ShieldCheck size={17} style={{ color: '#4ade80' }} />
                  : <Settings size={17} style={{ color: 'var(--text-muted)' }} />
                }
              </motion.div>
            </Link>
          }
        />

        <div className="page-content px-4 py-5 space-y-5">

          {/* ── BALANCE HERO ──────────────────────────────────────── */}
          <FadeIn>
            <motion.div
              whileTap={{ scale: 0.99 }}
              className="rounded-3xl p-6 relative overflow-hidden"
              style={{
                background: isPositive
                  ? 'linear-gradient(135deg, rgba(34,197,94,0.18), rgba(34,197,94,0.04))'
                  : 'linear-gradient(135deg, rgba(239,68,68,0.18), rgba(239,68,68,0.04))',
                border: `1px solid ${isPositive ? 'rgba(34,197,94,0.3)' : 'rgba(239,68,68,0.3)'}`,
                boxShadow: isPositive ? '0 0 40px rgba(34,197,94,0.1)' : '0 0 40px rgba(239,68,68,0.1)',
              }}
            >
              {/* Decorative rings */}
              <div className="absolute -top-12 -right-12 w-40 h-40 rounded-full opacity-10"
                style={{ border: `2px solid ${isPositive ? '#22c55e' : '#ef4444'}` }} />
              <div className="absolute -top-6 -right-6 w-28 h-28 rounded-full opacity-10"
                style={{ border: `2px solid ${isPositive ? '#22c55e' : '#ef4444'}` }} />

              <div className="relative z-10 flex items-end justify-between">
                <div>
                  <p className="text-sm font-semibold mb-1" style={{ color: isPositive ? '#4ade80' : '#f87171' }}>
                    {isPositive ? '↑ You receive' : '↓ You owe'}
                  </p>
                  <p className="text-5xl font-black" style={{
                    color: 'white',
                    fontFamily: 'var(--font-display)',
                    textShadow: isPositive ? '0 0 30px rgba(34,197,94,0.5)' : '0 0 30px rgba(239,68,68,0.5)',
                  }}>
                    {formatCurrency(Math.abs(balanceDisplay))}
                  </p>
                  <p className="text-sm mt-2" style={{ color: 'rgba(255,255,255,0.5)' }}>
                    {isPositive
                      ? pendingSettlements.filter(s => s.receiver_id === user?.id).length > 0
                        ? `${pendingSettlements.filter(s => s.receiver_id === user?.id).length} pending payments incoming`
                        : '🎉 All settled up!'
                      : `${pendingSettlements.filter(s => s.payer_id === user?.id).length} payment${pendingSettlements.length !== 1 ? 's' : ''} pending`}
                  </p>
                </div>
                <Link href={`/room/${roomId}/balances`}>
                  <motion.div
                    whileTap={{ scale: 0.9 }}
                    className="w-11 h-11 rounded-2xl flex items-center justify-center"
                    style={{ background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.2)' }}
                  >
                    <ArrowRight size={18} style={{ color: 'white' }} />
                  </motion.div>
                </Link>
              </div>
            </motion.div>
          </FadeIn>

          {/* ── YOU OWE SECTION ───────────────────────────────────── */}
          <AnimatePresence>
            {pendingOwed.length > 0 && (
              <FadeIn delay={0.06}>
                <div className="card p-4 space-y-3"
                  style={{ border: '1px solid rgba(249,115,22,0.2)', background: 'rgba(249,115,22,0.04)' }}>
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-xl flex items-center justify-center"
                      style={{ background: 'rgba(249,115,22,0.15)', border: '1px solid rgba(249,115,22,0.3)' }}>
                      <AlertCircle size={14} style={{ color: '#fb923c' }} />
                    </div>
                    <p className="text-sm font-bold" style={{ color: '#fb923c' }}>
                      You owe in {pendingOwed.length} expense{pendingOwed.length !== 1 ? 's' : ''}
                    </p>
                  </div>
                  <div className="space-y-2">
                    {pendingOwed.map((item: any, i: number) => (
                      <motion.div key={i}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.05 }}
                        className="flex items-center justify-between"
                      >
                        <div className="flex items-center gap-2">
                          <Avatar
                            src={item.expense?.paid_by_user?.avatar}
                            name={item.expense?.paid_by_user?.name || '?'}
                            size="xs"
                          />
                          <p className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                            {item.expense?.title}
                          </p>
                        </div>
                        <p className="text-xs font-bold" style={{ color: '#f87171' }}>
                          −{formatCurrency(item.share_amount)}
                        </p>
                      </motion.div>
                    ))}
                  </div>
                </div>
              </FadeIn>
            )}
          </AnimatePresence>

          {/* ── EXPENSE CREATOR DASHBOARD (PENDING RECEIVABLES) ── */}
          <AnimatePresence>
            {receivables.length > 0 && (
              <FadeIn delay={0.07}>
                <div className="card p-4 space-y-3"
                  style={{ border: '1px solid rgba(34,197,94,0.25)', background: 'rgba(34,197,94,0.03)' }}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-xl flex items-center justify-center"
                        style={{ background: 'rgba(34,197,94,0.15)', border: '1px solid rgba(34,197,94,0.3)' }}>
                        <TrendingUp size={14} style={{ color: '#4ade80' }} />
                      </div>
                      <div>
                        <p className="text-sm font-bold" style={{ color: '#4ade80' }}>
                          Pending Receivables
                        </p>
                        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                          From expenses you created
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>Total Pending</p>
                      <p className="text-sm font-black" style={{ color: '#4ade80', fontFamily: 'var(--font-display)' }}>
                        {formatCurrency(receivables.reduce((sum, item) => sum + Number(item.share_amount), 0))}
                      </p>
                    </div>
                  </div>
                  
                  <div className="border-t pt-2.5" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
                    <p className="text-xs font-bold uppercase tracking-wider mb-2" style={{ color: 'var(--text-muted)' }}>
                      Who Owes You
                    </p>
                    <div className="space-y-2 max-h-48 overflow-y-auto no-scrollbar">
                      {receivables.map((item: any, i: number) => (
                        <Link key={i} href={`/room/${roomId}/expenses/${item.expense?.id}`}>
                          <motion.div
                            whileTap={{ scale: 0.98 }}
                            className="flex items-center justify-between py-1.5 hover:opacity-80 transition-opacity"
                          >
                            <div className="flex items-center gap-2">
                              <Avatar
                                src={item.user?.avatar}
                                name={item.user?.name || '?'}
                                size="xs"
                              />
                              <div>
                                <p className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                                  {item.user?.name}
                                </p>
                                <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                                  for {item.expense?.title}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-1">
                              <p className="text-xs font-bold" style={{ color: '#4ade80' }}>
                                +{formatCurrency(item.share_amount)}
                              </p>
                              <ChevronRight size={11} style={{ color: 'var(--text-muted)' }} />
                            </div>
                          </motion.div>
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              </FadeIn>
            )}
          </AnimatePresence>

          {/* ── STATS GRID ───────────────────────────────────────── */}
          <FadeIn delay={0.08}>
            <div className="grid grid-cols-3 gap-3">
              {[
                { icon: Receipt,      label: 'This Month', value: formatCurrency(monthlyTotal), color: '#4ade80' },
                { icon: Users,        label: 'Members',    value: String(room.member_count),     color: '#818cf8' },
                { icon: TrendingDown, label: 'Pending',    value: String(pendingOwed.length), color: '#fb923c' },
              ].map(({ icon: Icon, label, value, color }) => (
                <motion.div
                  key={label}
                  whileTap={{ scale: 0.95 }}
                  className="card p-3 text-center"
                >
                  <div className="w-8 h-8 rounded-xl mx-auto mb-2 flex items-center justify-center"
                    style={{ background: `${color}18`, border: `1px solid ${color}30` }}>
                    <Icon size={15} style={{ color }} />
                  </div>
                  <p className="text-base font-black" style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
                    {value}
                  </p>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{label}</p>
                </motion.div>
              ))}
            </div>
          </FadeIn>

          {/* ── MEMBERS SECTION ──────────────────────────────────── */}
          <FadeIn delay={0.12}>
            <div className="card p-4" style={{ border: '1px solid rgba(255,255,255,0.07)' }}>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Members</p>
                  <span className="badge badge-gray">{room.member_count}</span>
                </div>
                <Link href={`/room/${roomId}/settings`}
                  className="text-xs font-semibold flex items-center gap-1"
                  style={{ color: 'var(--text-muted)' }}>
                  Manage <ArrowRight size={11} />
                </Link>
              </div>

              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                {room.members?.slice(0, 8).map((member, i) => {
                  const isRoomAdmin = member.user_id === room.admin_id;
                  const isSelf = member.user_id === user?.id;
                  return (
                    <motion.div
                      key={member.id}
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: i * 0.06 }}
                      className="flex flex-col items-center gap-1.5 flex-shrink-0"
                    >
                      <div className="relative">
                        <Avatar src={member.user?.avatar} name={member.user?.name || 'U'} size="md" />
                        {isRoomAdmin && (
                          <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center"
                            style={{ background: 'linear-gradient(135deg, #22c55e, #16a34a)', boxShadow: '0 0 8px rgba(34,197,94,0.6)' }}>
                            <ShieldCheck size={8} className="text-white" />
                          </div>
                        )}
                      </div>
                      <p className="text-xs font-medium text-center truncate" style={{ color: 'var(--text-muted)', maxWidth: 52 }}>
                        {isSelf ? 'You' : member.user?.name?.split(' ')[0]}
                      </p>
                    </motion.div>
                  );
                })}
                {(room.member_count ?? 0) > 8 && (
                  <div className="flex flex-col items-center gap-1.5 flex-shrink-0">
                    <div className="w-11 h-11 rounded-full flex items-center justify-center text-sm font-bold"
                      style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)', color: 'var(--text-muted)' }}>
                      +{(room.member_count ?? 0) - 8}
                    </div>
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>more</p>
                  </div>
                )}
              </div>
            </div>
          </FadeIn>

          {/* ── INVITE SECTION ───────────────────────────────────── */}
          <FadeIn delay={0.16}>
            <div className="card p-4" style={{ border: '1px solid rgba(34,197,94,0.12)' }}>
              <div className="flex items-center gap-3 mb-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
                    Room Code
                  </p>
                  <p className="text-3xl font-black tracking-widest font-mono mt-0.5"
                    style={{ color: '#4ade80', textShadow: '0 0 20px rgba(34,197,94,0.4)' }}>
                    {room.room_code}
                  </p>
                </div>
                <div className="ml-auto flex gap-2">
                  <motion.button
                    whileTap={{ scale: 0.88 }}
                    onClick={copyCode}
                    className="w-10 h-10 rounded-xl flex items-center justify-center transition-all"
                    style={{
                      background: codeCopied ? 'rgba(34,197,94,0.2)' : 'rgba(255,255,255,0.06)',
                      border: codeCopied ? '1px solid rgba(34,197,94,0.4)' : '1px solid rgba(255,255,255,0.1)',
                    }}
                  >
                    <Copy size={16} style={{ color: codeCopied ? '#4ade80' : 'var(--text-secondary)' }} />
                  </motion.button>
                  <motion.button
                    whileTap={{ scale: 0.88 }}
                    onClick={shareRoom}
                    className="w-10 h-10 rounded-xl flex items-center justify-center"
                    style={{ background: 'rgba(34,197,94,0.12)', border: '1px solid rgba(34,197,94,0.25)' }}
                  >
                    <Share2 size={16} style={{ color: '#4ade80' }} />
                  </motion.button>
                </div>
              </div>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Share this code with roommates to let them request to join
              </p>
            </div>
          </FadeIn>

          {/* ── PENDING JOIN REQUESTS (admin only) ───────────────── */}
          <AnimatePresence>
            {isAdmin && requests.length > 0 && (
              <FadeIn delay={0.18}>
                <Link href={`/room/${roomId}/join-requests`}>
                  <motion.div
                    whileTap={{ scale: 0.97 }}
                    className="join-request-card p-4 flex items-center gap-3"
                  >
                    <div className="relative">
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                        style={{ background: 'rgba(34,197,94,0.15)', border: '1px solid rgba(34,197,94,0.3)' }}>
                        <Bell size={18} style={{ color: '#4ade80' }} />
                      </div>
                      {/* Red badge */}
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="absolute -top-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center text-xs font-black text-white"
                        style={{ background: '#ef4444', boxShadow: '0 0 8px rgba(239,68,68,0.6)' }}
                      >
                        {requests.length}
                      </motion.div>
                    </div>
                    <div className="flex-1">
                      <p className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>
                        Pending Join Requests
                      </p>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        {requests.length} member{requests.length !== 1 ? 's' : ''} waiting for approval
                      </p>
                    </div>
                    <motion.span
                      animate={{ scale: [1, 1.15, 1] }}
                      transition={{ duration: 1.5, repeat: Infinity }}
                      className="badge badge-green"
                    >
                      {requests.length} new
                    </motion.span>
                    <ArrowRight size={16} style={{ color: 'var(--text-muted)' }} />
                  </motion.div>
                </Link>
              </FadeIn>
            )}
          </AnimatePresence>

          {/* ── RECENT EXPENSES ──────────────────────────────────── */}
          <FadeIn delay={0.2}>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-bold" style={{ fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}>
                Recent Expenses
              </h2>
              <Link href={`/room/${roomId}/expenses`} className="flex items-center gap-1 text-sm font-semibold"
                style={{ color: '#4ade80' }}>
                See all <ArrowRight size={14} />
              </Link>
            </div>
            {recentExpenses.length === 0 ? (
              <div className="card p-6 text-center">
                <p className="text-3xl mb-2">💸</p>
                <p className="text-sm" style={{ color: 'var(--text-muted)' }}>No expenses yet</p>
              </div>
            ) : (
              <StaggerContainer>
                <div className="space-y-2">
                  {recentExpenses.map((expense: any) => (
                    <StaggerItem key={expense.id}>
                      <ExpenseCard expense={expense} currentUserId={user?.id || ''} roomId={roomId} />
                    </StaggerItem>
                  ))}
                </div>
              </StaggerContainer>
            )}
          </FadeIn>

          {/* ── RECENT TASKS ─────────────────────────────────────── */}
          <FadeIn delay={0.24}>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-bold" style={{ fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}>
                Recent Tasks
              </h2>
              <Link href={`/room/${roomId}/tasks`} className="flex items-center gap-1 text-sm font-semibold"
                style={{ color: '#4ade80' }}>
                See all <ArrowRight size={14} />
              </Link>
            </div>
            {recentTasks.length === 0 ? (
              <div className="card p-6 text-center">
                <p className="text-3xl mb-2">✅</p>
                <p className="text-sm" style={{ color: 'var(--text-muted)' }}>No tasks yet</p>
              </div>
            ) : (
              <StaggerContainer>
                <div className="space-y-2">
                  {recentTasks.map(task => (
                    <StaggerItem key={task.id}>
                      <TaskCard task={task} onStatusChange={updateStatus} onDelete={delTask}
                        currentUserId={user?.id || ''} isAdmin={isAdmin} />
                    </StaggerItem>
                  ))}
                </div>
              </StaggerContainer>
            )}
          </FadeIn>
        </div>
      </div>

      <BottomNav />
    </div>
  );
}
