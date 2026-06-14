'use client';

import { use, useState } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '@/contexts/AuthContext';
import { useRoom } from '@/hooks/useRoom';
import { useExpenses } from '@/hooks/useExpenses';
import { useBalances } from '@/hooks/useBalances';
import { TopBar } from '@/components/layout/TopBar';
import { BottomNav } from '@/components/layout/BottomNav';
import { SettlementCard } from '@/components/expenses/SettlementCard';
import { Avatar } from '@/components/ui/Avatar';
import { SkeletonList } from '@/components/ui/Skeleton';
import { FadeIn, StaggerContainer, StaggerItem } from '@/components/ui/Animations';
import { formatCurrency } from '@/lib/utils';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

export default function BalancesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: roomId } = use(params);
  const { user } = useAuth();
  const { room, loading: roomLoading } = useRoom(roomId);
  const { expenses, loading: expLoading } = useExpenses(roomId);
  const [refetchKey, setRefetchKey] = useState(0);

  const members = room?.members?.map(m => m.user).filter(Boolean) || [];
  const allExpenseMembers = expenses.flatMap((e: any) => e.expense_members || []);

  const { balances, settlements, myBalance } = useBalances(
    members as any[],
    expenses,
    allExpenseMembers,
    user?.id || null
  );

  const loading = roomLoading || expLoading;

  const isPositive = (myBalance?.net_balance ?? 0) >= 0;

  return (
    <div className="min-h-dvh" style={{ background: 'var(--background)' }}>
      {/* Ambient */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="glow-orb w-64 h-64 -top-16 -right-16 opacity-20"
          style={{ background: `radial-gradient(circle, ${isPositive ? 'rgba(34,197,94,0.5)' : 'rgba(239,68,68,0.5)'} 0%, transparent 70%)` }} />
      </div>

      <div className="relative z-10">
        <TopBar title="Balances" subtitle={room?.name || ''} showBack backHref={`/room/${roomId}`} />

        <div className="page-content px-4 py-4 space-y-5">
          {/* My Balance Hero */}
          {myBalance && (
            <FadeIn>
              <motion.div
                whileTap={{ scale: 0.99 }}
                className="rounded-3xl p-6 relative overflow-hidden"
                style={{
                  background: isPositive
                    ? 'linear-gradient(135deg, rgba(34,197,94,0.2), rgba(34,197,94,0.05))'
                    : 'linear-gradient(135deg, rgba(239,68,68,0.2), rgba(239,68,68,0.05))',
                  border: `1px solid ${isPositive ? 'rgba(34,197,94,0.3)' : 'rgba(239,68,68,0.3)'}`,
                  boxShadow: isPositive ? '0 0 40px rgba(34,197,94,0.1)' : '0 0 40px rgba(239,68,68,0.1)',
                }}
              >
                <p className="text-sm font-semibold mb-1"
                  style={{ color: isPositive ? '#4ade80' : '#f87171' }}>
                  {isPositive ? '↑ You receive' : '↓ You owe'}
                </p>
                <p className="text-5xl font-black" style={{ color: 'white', fontFamily: 'var(--font-display)' }}>
                  {formatCurrency(Math.abs(myBalance.net_balance))}
                </p>
                <div className="flex gap-4 mt-3 text-xs" style={{ color: 'rgba(255,255,255,0.5)' }}>
                  <span>Paid: {formatCurrency(myBalance.total_paid)}</span>
                  <span>·</span>
                  <span>Share: {formatCurrency(myBalance.total_share)}</span>
                </div>
              </motion.div>
            </FadeIn>
          )}

          {/* All Balances */}
          <FadeIn delay={0.1}>
            <h2 className="text-base font-bold mb-3" style={{ fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}>
              All Balances
            </h2>
            {loading ? (
              <SkeletonList count={4} />
            ) : balances.length === 0 ? (
              <div className="card p-6 text-center">
                <p className="text-sm" style={{ color: 'var(--text-muted)' }}>No balance data yet</p>
              </div>
            ) : (
              <StaggerContainer>
                <div className="space-y-2">
                  {balances
                    .sort((a, b) => b.net_balance - a.net_balance)
                    .map(balance => {
                      const isMe = balance.user_id === user?.id;
                      const pos = balance.net_balance >= 0;
                      const zero = Math.abs(balance.net_balance) < 0.01;
                      const maxBal = Math.max(...balances.map(b => Math.abs(b.net_balance)));

                      return (
                        <StaggerItem key={balance.user_id}>
                          <div
                            className="card p-4"
                            style={{
                              border: isMe
                                ? `1.5px solid ${pos ? 'rgba(34,197,94,0.3)' : 'rgba(239,68,68,0.3)'}`
                                : '1px solid rgba(255,255,255,0.06)',
                            }}
                          >
                            <div className="flex items-center gap-3">
                              <Avatar src={balance.user?.avatar} name={balance.user?.name || '?'} size="sm" />
                              <div className="flex-1 min-w-0">
                                <p className="font-semibold text-sm truncate" style={{ color: 'var(--text-primary)' }}>
                                  {isMe ? 'You' : balance.user?.name}
                                  {isMe && (
                                    <span className="ml-1.5 text-xs font-medium" style={{ color: pos ? '#4ade80' : '#f87171' }}>
                                      (you)
                                    </span>
                                  )}
                                </p>
                                <div className="flex gap-3 text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                                  <span>Paid {formatCurrency(balance.total_paid)}</span>
                                  <span>·</span>
                                  <span>Share {formatCurrency(balance.total_share)}</span>
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5">
                                {zero ? <Minus size={13} style={{ color: 'var(--text-muted)' }} />
                                  : pos ? <TrendingUp size={13} style={{ color: '#4ade80' }} />
                                  : <TrendingDown size={13} style={{ color: '#f87171' }} />}
                                <span
                                  className="font-black text-sm"
                                  style={{ color: zero ? 'var(--text-muted)' : pos ? '#4ade80' : '#f87171' }}
                                >
                                  {zero ? 'Settled' : `${pos ? '+' : '-'}${formatCurrency(Math.abs(balance.net_balance))}`}
                                </span>
                              </div>
                            </div>

                            {/* Progress bar */}
                            {!zero && (
                              <div className="mt-3 progress-bar">
                                <motion.div
                                  className="progress-fill"
                                  initial={{ width: 0 }}
                                  animate={{ width: `${Math.min(100, (Math.abs(balance.net_balance) / maxBal) * 100)}%` }}
                                  transition={{ duration: 0.7, delay: 0.2, ease: 'easeOut' }}
                                  style={{
                                    background: pos
                                      ? 'linear-gradient(90deg, #22c55e, #4ade80)'
                                      : 'linear-gradient(90deg, #ef4444, #f87171)',
                                  }}
                                />
                              </div>
                            )}
                          </div>
                        </StaggerItem>
                      );
                    })}
                </div>
              </StaggerContainer>
            )}
          </FadeIn>

          {/* Settlements */}
          <FadeIn delay={0.2}>
            <h2 className="text-base font-bold mb-3" style={{ fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}>
              Suggested Settlements
            </h2>
            {settlements.length === 0 ? (
              <div className="card p-8 text-center"
                style={{ border: '1px solid rgba(34,197,94,0.15)', background: 'rgba(34,197,94,0.04)' }}>
                <p className="text-4xl mb-2">🎉</p>
                <p className="font-bold" style={{ color: 'var(--text-primary)' }}>All settled up!</p>
                <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
                  No outstanding balances between members.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {settlements.map((settlement, i) => (
                  <SettlementCard
                    key={i}
                    settlement={settlement}
                    currentUserId={user?.id || ''}
                    roomId={roomId}
                    onSettled={() => setRefetchKey(k => k + 1)}
                  />
                ))}
              </div>
            )}
          </FadeIn>
        </div>
      </div>

      <BottomNav />
    </div>
  );
}
