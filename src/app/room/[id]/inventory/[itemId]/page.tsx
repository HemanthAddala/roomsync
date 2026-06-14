'use client';

import { use, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { Loader2, Plus, Clock, ShoppingCart, Users, ChevronRight, AlertTriangle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useRoom } from '@/hooks/useRoom';
import { useInventoryItem } from '@/hooks/useInventory';
import { TopBar } from '@/components/layout/TopBar';
import { BottomNav } from '@/components/layout/BottomNav';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Avatar } from '@/components/ui/Avatar';
import { SkeletonList } from '@/components/ui/Skeleton';
import { SuccessCheckmark } from '@/components/ui/Animations';
import { formatCurrency, formatRelativeDate } from '@/lib/utils';

/* ── Stock ring ───────────────────────────────────────────── */
function StockRing({ pct }: { pct: number }) {
  const r = 44; const circ = 2 * Math.PI * r;
  const color = pct > 40 ? '#22c55e' : pct > 15 ? '#f59e0b' : '#ef4444';
  return (
    <svg width="110" height="110" className="mx-auto">
      <circle cx="55" cy="55" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="8" />
      <motion.circle cx="55" cy="55" r={r} fill="none" stroke={color} strokeWidth="8"
        strokeLinecap="round" strokeDasharray={circ}
        initial={{ strokeDashoffset: circ }}
        animate={{ strokeDashoffset: circ * (1 - pct / 100) }}
        transition={{ duration: 1.2, type: 'spring', stiffness: 80 }}
        transform="rotate(-90 55 55)"
        style={{ filter: `drop-shadow(0 0 6px ${color})` }}
      />
      <text x="55" y="50" textAnchor="middle" fill="white" fontSize="18" fontWeight="900" fontFamily="var(--font-display)">
        {Math.round(pct)}%
      </text>
      <text x="55" y="68" textAnchor="middle" fill="rgba(255,255,255,0.4)" fontSize="10">
        remaining
      </text>
    </svg>
  );
}

/* ── Log Consumption Sheet ────────────────────────────────── */
function LogConsumptionSheet({
  isOpen, onClose, itemId, item, members, currentUserId, onSuccess,
}: {
  isOpen: boolean; onClose: () => void;
  itemId: string;
  item: { name: string; unit: string; remaining: number; cost_per_unit: number };
  members: { id: string; name: string; avatar: string | null }[];
  currentUserId: string;
  onSuccess: () => void;
}) {
  const [memberId, setMemberId] = useState(currentUserId);
  const [qty, setQty] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const reset = () => { setMemberId(currentUserId); setQty(''); setNotes(''); setSuccess(false); };
  const handleClose = () => { reset(); onClose(); };

  const cost = Number(qty) * item.cost_per_unit;
  const canSubmit = Number(qty) > 0 && Number(qty) <= item.remaining;

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/inventory/${itemId}/consume`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ member_id: memberId, quantity: Number(qty), notes: notes || null }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSuccess(true);
      setTimeout(() => { handleClose(); onSuccess(); toast.success('Consumption logged! 📊'); }, 1200);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to log consumption');
    } finally { setLoading(false); }
  };

  if (success) {
    return (
      <BottomSheet isOpen={isOpen} onClose={handleClose}>
        <div className="flex flex-col items-center py-10 gap-4">
          <SuccessCheckmark show />
          <p className="text-xl font-black" style={{ color: 'white', fontFamily: 'var(--font-display)' }}>Logged!</p>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Inventory updated automatically.</p>
        </div>
      </BottomSheet>
    );
  }

  return (
    <BottomSheet isOpen={isOpen} onClose={handleClose} title={`Log ${item.name} Consumption`}>
      <div className="space-y-4">
        {/* Stock info */}
        <div className="rounded-xl py-2.5 px-4 flex items-center justify-between"
          style={{ background: 'rgba(34,197,94,0.07)', border: '1px solid rgba(34,197,94,0.2)' }}>
          <span className="text-sm" style={{ color: 'var(--text-muted)' }}>Available</span>
          <span className="font-black" style={{ color: '#4ade80' }}>
            {item.remaining} {item.unit}s
          </span>
        </div>

        {/* Who consumed */}
        <div>
          <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-secondary)' }}>
            Who consumed? *
          </label>
          <div className="grid grid-cols-2 gap-2">
            {members.map(m => (
              <motion.button key={m.id} type="button" whileTap={{ scale: 0.94 }}
                onClick={() => setMemberId(m.id)}
                className="flex items-center gap-2 p-3 rounded-xl transition-all"
                style={{
                  background: memberId === m.id ? 'rgba(34,197,94,0.12)' : 'rgba(255,255,255,0.04)',
                  border: memberId === m.id ? '1.5px solid rgba(34,197,94,0.35)' : '1px solid rgba(255,255,255,0.08)',
                }}>
                <Avatar src={m.avatar} name={m.name} size="xs" />
                <span className="text-sm font-semibold truncate"
                  style={{ color: memberId === m.id ? '#4ade80' : 'var(--text-primary)' }}>
                  {m.id === currentUserId ? 'You' : m.name}
                </span>
              </motion.button>
            ))}
          </div>
        </div>

        {/* Quantity */}
        <div>
          <label className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
            Quantity consumed *
          </label>
          <input type="number" className="input text-2xl font-black"
            placeholder={`0 ${item.unit}s`}
            value={qty}
            onChange={e => setQty(e.target.value)}
            min="1" max={item.remaining} step="1" />
          {Number(qty) > item.remaining && (
            <p className="text-xs mt-1 flex items-center gap-1" style={{ color: '#f87171' }}>
              <AlertTriangle size={11} /> Only {item.remaining} {item.unit}s available
            </p>
          )}
        </div>

        {/* Cost preview */}
        <AnimatePresence>
          {Number(qty) > 0 && Number(qty) <= item.remaining && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="rounded-xl py-3 px-4 text-center"
              style={{ background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.2)' }}>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Cost for this usage</p>
              <p className="text-2xl font-black" style={{ color: '#818cf8', fontFamily: 'var(--font-display)' }}>
                {formatCurrency(cost)}
              </p>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                ₹{item.cost_per_unit.toFixed(2)} × {qty} {item.unit}s
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Notes */}
        <div>
          <label className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
            Notes (optional)
          </label>
          <input className="input" placeholder="e.g., Breakfast, 2 people"
            value={notes} onChange={e => setNotes(e.target.value)} />
        </div>

        <motion.button whileTap={{ scale: 0.97 }} onClick={handleSubmit}
          disabled={!canSubmit || loading} className="btn btn-primary w-full">
          {loading ? <Loader2 size={18} className="animate-spin" /> : '📊 Log Consumption'}
        </motion.button>
      </div>
    </BottomSheet>
  );
}

/* ── Item detail page ─────────────────────────────────────── */
export default function InventoryItemPage({ params }: { params: Promise<{ id: string; itemId: string }> }) {
  const { id: roomId, itemId } = use(params);
  const { user } = useAuth();
  const { room } = useRoom(roomId);
  const { item, loading, refetch } = useInventoryItem(itemId);
  const [showLog, setShowLog] = useState(false);

  const members = room?.members?.map(m => m.user).filter(Boolean) as { id: string; name: string; avatar: string | null }[] || [];
  const pct = item ? (item.total_purchased > 0 ? (item.remaining / item.total_purchased) * 100 : 0) : 0;
  const statusColor = pct > 40 ? '#4ade80' : pct > 15 ? '#fbbf24' : '#f87171';

  return (
    <div className="min-h-dvh" style={{ background: 'var(--background)' }}>
      {/* Ambient */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="glow-orb w-72 h-72 -top-20 -right-20 opacity-15"
          style={{ background: 'radial-gradient(circle, rgba(99,102,241,0.5) 0%, transparent 70%)' }} />
      </div>

      <div className="relative z-10">
        <TopBar
          title={item?.name || 'Inventory'}
          subtitle={room?.name || ''}
          showBack
          backHref={`/room/${roomId}/inventory`}
        />

        <div className="page-content px-4 py-5 space-y-5">
          {loading ? (
            <SkeletonList count={5} />
          ) : !item ? (
            <div className="text-center py-20" style={{ color: 'var(--text-muted)' }}>Item not found</div>
          ) : (
            <>
              {/* ── Hero: Stock Ring + Stats ──────────── */}
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                className="card p-5 text-center"
                style={{ border: `1px solid ${statusColor}25` }}>
                <StockRing pct={pct} />
                <div className="grid grid-cols-3 gap-2 mt-4">
                  {[
                    { label: 'Purchased', value: item.total_purchased, emoji: '🛒' },
                    { label: 'Consumed',  value: item.total_consumed,  emoji: '📉' },
                    { label: 'Remaining', value: item.remaining,       emoji: '📦', accent: true },
                  ].map(s => (
                    <div key={s.label} className="rounded-xl p-2" style={{ background: 'rgba(255,255,255,0.04)' }}>
                      <p className="text-xs mb-0.5">{s.emoji}</p>
                      <p className="font-black text-base" style={{ color: s.accent ? statusColor : 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
                        {s.value}
                      </p>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{s.label}</p>
                    </div>
                  ))}
                </div>
                {/* Cost info */}
                <div className="flex items-center justify-between mt-3 pt-3"
                  style={{ borderTop: '1px solid rgba(255,255,255,0.07)' }}>
                  <div className="text-left">
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Total cost</p>
                    <p className="font-black" style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
                      {formatCurrency(item.total_cost)}
                    </p>
                  </div>
                  <div className="text-center">
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Per {item.unit}</p>
                    <p className="font-black" style={{ color: '#818cf8', fontFamily: 'var(--font-display)' }}>
                      ₹{item.cost_per_unit.toFixed(2)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Paid by</p>
                    <p className="text-sm font-bold" style={{ color: 'var(--text-secondary)' }}>
                      {item.paid_by_user?.name}
                    </p>
                  </div>
                </div>
              </motion.div>

              {/* ── Log Consumption Button ─────────── */}
              <motion.button initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setShowLog(true)}
                disabled={item.remaining === 0}
                className="btn btn-primary w-full flex items-center gap-2 justify-center"
                style={{ opacity: item.remaining === 0 ? 0.5 : 1 }}>
                <Plus size={18} /> Log Consumption
              </motion.button>

              {/* ── Per-member breakdown ───────────── */}
              {item.member_summary.length > 0 && (
                <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
                  <div className="flex items-center gap-2 mb-3">
                    <Users size={14} style={{ color: 'var(--text-muted)' }} />
                    <h2 className="text-sm font-bold" style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
                      Member Usage
                    </h2>
                  </div>
                  <div className="space-y-2">
                    {item.member_summary
                      .sort((a, b) => b.qty_consumed - a.qty_consumed)
                      .map(m => {
                        const share = item.total_consumed > 0 ? (m.qty_consumed / item.total_consumed) * 100 : 0;
                        return (
                          <div key={m.id} className="card p-3 flex items-center gap-3"
                            style={{ border: '1px solid rgba(255,255,255,0.06)' }}>
                            <Avatar src={m.avatar} name={m.name} size="sm" />
                            <div className="flex-1 min-w-0">
                              <div className="flex justify-between mb-1">
                                <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                                  {m.id === user?.id ? 'You' : m.name}
                                </span>
                                <span className="text-xs font-bold" style={{ color: '#818cf8' }}>
                                  {formatCurrency(m.cost_share)}
                                </span>
                              </div>
                              <div className="h-1 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.07)' }}>
                                <motion.div initial={{ width: 0 }} animate={{ width: `${share}%` }}
                                  transition={{ type: 'spring', stiffness: 100, damping: 20, delay: 0.2 }}
                                  className="h-full rounded-full"
                                  style={{ background: 'linear-gradient(90deg, #6366f1, #818cf8)' }} />
                              </div>
                              <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                                {m.qty_consumed} {item.unit}s · {Math.round(share)}%
                              </p>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </motion.div>
              )}

              {/* ── Consumption history ────────────── */}
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
                <div className="flex items-center gap-2 mb-3">
                  <Clock size={14} style={{ color: 'var(--text-muted)' }} />
                  <h2 className="text-sm font-bold" style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
                    History
                  </h2>
                  {item.logs.length > 0 && (
                    <span className="badge badge-gray ml-1">{item.logs.length}</span>
                  )}
                </div>
                {item.logs.length === 0 ? (
                  <div className="card p-6 text-center">
                    <p className="text-3xl mb-2">📋</p>
                    <p className="text-sm" style={{ color: 'var(--text-muted)' }}>No consumption logged yet</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {item.logs.map((log, i) => (
                      <motion.div key={log.id}
                        initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.04 }}
                        className="card p-3 flex items-center gap-3"
                        style={{ border: '1px solid rgba(255,255,255,0.06)' }}>
                        <Avatar src={log.member?.avatar} name={log.member?.name || '?'} size="sm" />
                        <div className="flex-1">
                          <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                            {log.member_id === user?.id ? 'You' : log.member?.name}
                          </p>
                          {log.notes && (
                            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{log.notes}</p>
                          )}
                          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                            {formatRelativeDate(log.logged_at)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>
                            {log.quantity} {item.unit}s
                          </p>
                          <p className="text-xs" style={{ color: '#818cf8' }}>
                            {formatCurrency(log.quantity * item.cost_per_unit)}
                          </p>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </motion.div>
            </>
          )}
        </div>
      </div>

      <BottomNav />

      {item && (
        <LogConsumptionSheet
          isOpen={showLog}
          onClose={() => setShowLog(false)}
          itemId={itemId}
          item={{ name: item.name, unit: item.unit, remaining: item.remaining, cost_per_unit: item.cost_per_unit }}
          members={members}
          currentUserId={user?.id || ''}
          onSuccess={refetch}
        />
      )}
    </div>
  );
}
