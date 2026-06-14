'use client';

import { use, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { Plus, Package, TrendingDown, Loader2, ChevronRight, Archive } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useRoom } from '@/hooks/useRoom';
import { useInventory, type InventoryItem } from '@/hooks/useInventory';
import { TopBar } from '@/components/layout/TopBar';
import { BottomNav } from '@/components/layout/BottomNav';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Avatar } from '@/components/ui/Avatar';
import { SkeletonList } from '@/components/ui/Skeleton';
import { StaggerContainer, StaggerItem, SuccessCheckmark } from '@/components/ui/Animations';
import { formatCurrency, formatRelativeDate } from '@/lib/utils';
import Link from 'next/link';

/* ── Unit presets ─────────────────────────────────────────── */
const UNITS = ['egg', 'piece', 'litre', 'kg', 'can', 'bottle', 'pack', 'unit'];
const ITEM_PRESETS = [
  { name: 'Eggs',       emoji: '🥚', unit: 'egg'    },
  { name: 'Milk',       emoji: '🥛', unit: 'litre'  },
  { name: 'Water Cans', emoji: '🪣', unit: 'can'    },
  { name: 'Bread',      emoji: '🍞', unit: 'piece'  },
  { name: 'Rice',       emoji: '🍚', unit: 'kg'     },
  { name: 'Fruits',     emoji: '🍎', unit: 'kg'     },
];

/* ── Stock bar ────────────────────────────────────────────── */
function StockBar({ purchased, consumed }: { purchased: number; consumed: number }) {
  const pct = purchased > 0 ? Math.min(100, ((purchased - consumed) / purchased) * 100) : 0;
  const color = pct > 40 ? '#22c55e' : pct > 15 ? '#f59e0b' : '#ef4444';
  return (
    <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.08)' }}>
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${pct}%` }}
        transition={{ type: 'spring', stiffness: 120, damping: 20 }}
        className="h-full rounded-full"
        style={{ background: color, boxShadow: `0 0 6px ${color}` }}
      />
    </div>
  );
}

/* ── Item card ────────────────────────────────────────────── */
function InventoryCard({ item, roomId }: { item: InventoryItem; roomId: string }) {
  const pct = item.total_purchased > 0 ? (item.remaining / item.total_purchased) * 100 : 0;
  const statusColor = pct > 40 ? '#4ade80' : pct > 15 ? '#fbbf24' : '#f87171';

  return (
    <Link href={`/room/${roomId}/inventory/${item.id}`}>
      <motion.div
        whileTap={{ scale: 0.97 }}
        whileHover={{ x: 3 }}
        className="card p-4 cursor-pointer"
        style={{ border: '1px solid rgba(255,255,255,0.07)' }}
      >
        <div className="flex items-center gap-3">
          {/* Icon */}
          <div className="w-11 h-11 rounded-2xl flex items-center justify-center text-xl flex-shrink-0"
            style={{ background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.2)' }}>
            {ITEM_PRESETS.find(p => p.name.toLowerCase() === item.name.toLowerCase())?.emoji || '📦'}
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <p className="font-bold truncate" style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
                {item.name}
              </p>
              {item.remaining === 0 && (
                <span className="badge badge-red text-xs">Empty</span>
              )}
              {item.remaining > 0 && item.remaining <= item.total_purchased * 0.15 && (
                <span className="badge badge-yellow text-xs">Low</span>
              )}
            </div>
            <StockBar purchased={item.total_purchased} consumed={item.total_consumed} />
            <div className="flex items-center gap-3 mt-1.5">
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Bought: <span style={{ color: 'var(--text-secondary)' }}>{item.total_purchased} {item.unit}s</span>
              </span>
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Remaining: <span style={{ color: statusColor, fontWeight: 700 }}>{item.remaining}</span>
              </span>
            </div>
          </div>

          {/* Cost info */}
          <div className="text-right flex-shrink-0">
            <p className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>
              {formatCurrency(item.total_cost)}
            </p>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              ₹{item.cost_per_unit}/{item.unit}
            </p>
            <ChevronRight size={14} style={{ color: 'var(--text-muted)', marginTop: 4, marginLeft: 'auto' }} />
          </div>
        </div>
      </motion.div>
    </Link>
  );
}

/* ── Add Inventory Sheet ──────────────────────────────────── */
function AddInventorySheet({
  isOpen, onClose, roomId, members, currentUserId, onSuccess,
}: {
  isOpen: boolean; onClose: () => void; roomId: string;
  members: { id: string; name: string; avatar: string | null }[];
  currentUserId: string; onSuccess: () => void;
}) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [form, setForm] = useState({
    name: '', unit: 'egg', quantity: '', cost: '', paid_by: currentUserId, notes: '',
  });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const reset = () => { setStep(1); setForm({ name: '', unit: 'egg', quantity: '', cost: '', paid_by: currentUserId, notes: '' }); setSuccess(false); };
  const handleClose = () => { reset(); onClose(); };

  const canStep2 = form.name.trim() && form.unit;
  const canStep3 = Number(form.quantity) > 0 && Number(form.cost) > 0 && form.paid_by;

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          room_id: roomId,
          name: form.name,
          unit: form.unit,
          total_purchased: Number(form.quantity),
          total_cost: Number(form.cost),
          paid_by: form.paid_by,
          notes: form.notes || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSuccess(true);
      setTimeout(() => { handleClose(); onSuccess(); toast.success(`${form.name} added to inventory! 📦`); }, 1400);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to add item');
    } finally { setLoading(false); }
  };

  if (success) {
    return (
      <BottomSheet isOpen={isOpen} onClose={handleClose}>
        <div className="flex flex-col items-center py-10 gap-4">
          <SuccessCheckmark show />
          <p className="text-xl font-black" style={{ color: 'white', fontFamily: 'var(--font-display)' }}>
            {form.name} Added!
          </p>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Stock is live. Start logging consumption.</p>
        </div>
      </BottomSheet>
    );
  }

  return (
    <BottomSheet isOpen={isOpen} onClose={handleClose} title={`Add Inventory — Step ${step}/3`}>
      {/* Progress */}
      <div className="flex gap-1.5 mb-5">
        {[1, 2, 3].map(s => (
          <div key={s} className="h-1.5 rounded-full flex-1 transition-all"
            style={{
              background: s <= step ? 'linear-gradient(90deg, #22c55e, #4ade80)' : 'rgba(255,255,255,0.1)',
              boxShadow: s <= step ? '0 0 8px rgba(34,197,94,0.4)' : 'none',
            }} />
        ))}
      </div>

      <AnimatePresence mode="wait">
        {/* Step 1: Item + Unit */}
        {step === 1 && (
          <motion.div key="s1" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }} className="space-y-4">
            <p className="text-sm font-bold" style={{ color: 'var(--text-secondary)' }}>
              Quick pick or type a name:
            </p>
            <div className="grid grid-cols-3 gap-2">
              {ITEM_PRESETS.map(p => (
                <motion.button key={p.name} type="button" whileTap={{ scale: 0.94 }}
                  onClick={() => setForm(prev => ({ ...prev, name: p.name, unit: p.unit }))}
                  className="py-3 px-2 rounded-2xl flex flex-col items-center gap-1.5 transition-all"
                  style={{
                    background: form.name === p.name ? 'rgba(99,102,241,0.15)' : 'rgba(255,255,255,0.04)',
                    border: form.name === p.name ? '1.5px solid rgba(99,102,241,0.5)' : '1px solid rgba(255,255,255,0.08)',
                    boxShadow: form.name === p.name ? '0 0 16px rgba(99,102,241,0.2)' : 'none',
                  }}>
                  <span className="text-2xl">{p.emoji}</span>
                  <span className="text-xs font-semibold" style={{ color: form.name === p.name ? '#818cf8' : 'var(--text-muted)' }}>
                    {p.name}
                  </span>
                </motion.button>
              ))}
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Or type item name *
              </label>
              <input className="input" placeholder="e.g., Cooking Oil" value={form.name}
                onChange={e => setForm(p => ({ ...p, name: e.target.value }))} />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-secondary)' }}>
                Unit of measure *
              </label>
              <div className="grid grid-cols-4 gap-2">
                {UNITS.map(u => (
                  <motion.button key={u} type="button" whileTap={{ scale: 0.93 }}
                    onClick={() => setForm(p => ({ ...p, unit: u }))}
                    className="py-2 rounded-xl text-xs font-bold transition-all"
                    style={{
                      background: form.unit === u ? 'rgba(34,197,94,0.15)' : 'rgba(255,255,255,0.04)',
                      border: form.unit === u ? '1.5px solid rgba(34,197,94,0.4)' : '1px solid rgba(255,255,255,0.08)',
                      color: form.unit === u ? '#4ade80' : 'var(--text-muted)',
                    }}>
                    {u}
                  </motion.button>
                ))}
              </div>
            </div>
            <motion.button whileTap={{ scale: 0.97 }} onClick={() => setStep(2)}
              disabled={!canStep2} className="btn btn-primary w-full">
              Continue <ChevronRight size={16} />
            </motion.button>
          </motion.div>
        )}

        {/* Step 2: Quantity + Cost + Paid By */}
        {step === 2 && (
          <motion.div key="s2" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }} className="space-y-4">
            <div className="flex items-center gap-2 py-2 px-3 rounded-xl"
              style={{ background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.2)' }}>
              <span className="text-xl">{ITEM_PRESETS.find(p => p.name === form.name)?.emoji || '📦'}</span>
              <span className="font-bold" style={{ color: 'var(--text-primary)' }}>{form.name}</span>
              <span className="badge badge-gray ml-auto">{form.unit}</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  Quantity *
                </label>
                <input type="number" className="input text-xl font-bold" placeholder="30"
                  value={form.quantity} onChange={e => setForm(p => ({ ...p, quantity: e.target.value }))}
                  min="1" step="1" />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  Total Cost (₹) *
                </label>
                <input type="number" className="input text-xl font-bold" placeholder="195"
                  value={form.cost} onChange={e => setForm(p => ({ ...p, cost: e.target.value }))}
                  min="0" step="0.01" />
              </div>
            </div>
            {Number(form.quantity) > 0 && Number(form.cost) > 0 && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                className="py-3 px-4 rounded-xl text-center"
                style={{ background: 'rgba(34,197,94,0.07)', border: '1px solid rgba(34,197,94,0.2)' }}>
                <span className="text-sm" style={{ color: 'var(--text-muted)' }}>Cost per {form.unit}: </span>
                <span className="text-base font-black" style={{ color: '#4ade80' }}>
                  ₹{(Number(form.cost) / Number(form.quantity)).toFixed(2)}
                </span>
              </motion.div>
            )}
            <div>
              <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-secondary)' }}>
                Paid By *
              </label>
              <div className="grid grid-cols-2 gap-2">
                {members.map(m => (
                  <motion.button key={m.id} type="button" whileTap={{ scale: 0.94 }}
                    onClick={() => setForm(p => ({ ...p, paid_by: m.id }))}
                    className="flex items-center gap-2 p-3 rounded-xl transition-all"
                    style={{
                      background: form.paid_by === m.id ? 'rgba(34,197,94,0.12)' : 'rgba(255,255,255,0.04)',
                      border: form.paid_by === m.id ? '1.5px solid rgba(34,197,94,0.35)' : '1px solid rgba(255,255,255,0.08)',
                    }}>
                    <Avatar src={m.avatar} name={m.name} size="xs" />
                    <span className="text-sm font-semibold truncate"
                      style={{ color: form.paid_by === m.id ? '#4ade80' : 'var(--text-primary)' }}>
                      {m.id === currentUserId ? 'You' : m.name}
                    </span>
                  </motion.button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Notes (optional)
              </label>
              <input className="input" placeholder="e.g., Reliance Fresh, Grade A"
                value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} />
            </div>
            <div className="flex gap-3">
              <motion.button whileTap={{ scale: 0.97 }} onClick={() => setStep(1)} className="btn btn-secondary flex-1">
                Back
              </motion.button>
              <motion.button whileTap={{ scale: 0.97 }} onClick={() => setStep(3)}
                disabled={!canStep3} className="btn btn-primary flex-1">
                Review <ChevronRight size={16} />
              </motion.button>
            </div>
          </motion.div>
        )}

        {/* Step 3: Confirm */}
        {step === 3 && (
          <motion.div key="s3" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }} className="space-y-4">
            <div className="rounded-2xl p-5 space-y-3"
              style={{ background: 'rgba(99,102,241,0.06)', border: '1px solid rgba(99,102,241,0.2)' }}>
              <h3 className="font-bold text-base" style={{ color: '#818cf8', fontFamily: 'var(--font-display)' }}>
                📦 Inventory Summary
              </h3>
              {[
                { label: 'Item',       value: form.name },
                { label: 'Quantity',   value: `${form.quantity} ${form.unit}s` },
                { label: 'Total Cost', value: `₹${form.cost}`, bold: true },
                { label: 'Per Unit',   value: `₹${(Number(form.cost) / Number(form.quantity)).toFixed(2)}`, accent: true },
                { label: 'Paid By',    value: members.find(m => m.id === form.paid_by)?.name || '' },
              ].map(({ label, value, bold, accent }) => (
                <div key={label} className="flex justify-between">
                  <span className="text-sm" style={{ color: 'var(--text-muted)' }}>{label}</span>
                  <span className={`text-sm font-${bold || accent ? 'black' : 'semibold'}`}
                    style={{ color: accent ? '#818cf8' : 'var(--text-primary)' }}>
                    {value}
                  </span>
                </div>
              ))}
            </div>
            <p className="text-xs text-center" style={{ color: 'var(--text-muted)' }}>
              Stock will be live immediately. Members can log daily consumption.
            </p>
            <div className="flex gap-3">
              <motion.button whileTap={{ scale: 0.97 }} onClick={() => setStep(2)} className="btn btn-secondary flex-1">
                Back
              </motion.button>
              <motion.button whileTap={{ scale: 0.97 }} onClick={handleSubmit}
                disabled={loading} className="btn btn-primary flex-1"
                style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}>
                {loading ? <Loader2 size={18} className="animate-spin" /> : '📦 Add Stock'}
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </BottomSheet>
  );
}

/* ── Main page ────────────────────────────────────────────── */
export default function InventoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: roomId } = use(params);
  const { user } = useAuth();
  const { room } = useRoom(roomId);
  const { items, loading, refetch } = useInventory(roomId);
  const [showAdd, setShowAdd] = useState(false);
  const [filterEmpty, setFilterEmpty] = useState(false);

  const members = room?.members?.map(m => m.user).filter(Boolean) as { id: string; name: string; avatar: string | null }[] || [];
  const filtered = filterEmpty ? items.filter(i => i.remaining > 0) : items;
  const totalStock = items.reduce((s, i) => s + i.remaining, 0);
  const lowItems = items.filter(i => i.remaining > 0 && i.remaining <= i.total_purchased * 0.15);

  return (
    <div className="min-h-dvh" style={{ background: 'var(--background)' }}>
      {/* Ambient */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <motion.div animate={{ scale: [1, 1.1, 1], opacity: [0.12, 0.2, 0.12] }}
          transition={{ duration: 8, repeat: Infinity }}
          className="glow-orb w-72 h-72 -top-20 -right-20"
          style={{ background: 'radial-gradient(circle, rgba(99,102,241,0.5) 0%, transparent 70%)' }} />
        <motion.div animate={{ scale: [1, 1.15, 1], opacity: [0.07, 0.14, 0.07] }}
          transition={{ duration: 10, repeat: Infinity, delay: 3 }}
          className="glow-orb w-64 h-64 bottom-40 -left-16"
          style={{ background: 'radial-gradient(circle, rgba(34,197,94,0.4) 0%, transparent 70%)' }} />
      </div>

      <div className="relative z-10">
        <TopBar title="Inventory" subtitle={room?.name || ''} showBack backHref={`/room/${roomId}`} />

        <div className="page-content px-4 py-5 space-y-4">
          {/* Stats row */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
            className="grid grid-cols-3 gap-3">
            {[
              { icon: Package,     label: 'Items',     value: String(items.length),     color: '#818cf8' },
              { icon: TrendingDown, label: 'In Stock',  value: String(totalStock),       color: '#4ade80' },
              { icon: Archive,     label: 'Low/Empty', value: String(lowItems.length),  color: lowItems.length > 0 ? '#f87171' : '#4ade80' },
            ].map(({ icon: Icon, label, value, color }) => (
              <div key={label} className="card p-3 text-center">
                <div className="w-8 h-8 rounded-xl mx-auto mb-2 flex items-center justify-center"
                  style={{ background: `${color}18`, border: `1px solid ${color}28` }}>
                  <Icon size={15} style={{ color }} />
                </div>
                <p className="text-lg font-black" style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>{value}</p>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{label}</p>
              </div>
            ))}
          </motion.div>

          {/* Filter */}
          <div className="flex gap-2">
            {[
              { label: 'All Items', active: !filterEmpty },
              { label: 'In Stock',  active: filterEmpty  },
            ].map(f => (
              <motion.button key={f.label} whileTap={{ scale: 0.94 }}
                onClick={() => setFilterEmpty(f.label === 'In Stock')}
                className="px-4 py-1.5 rounded-full text-xs font-bold transition-all"
                style={{
                  background: f.active ? 'rgba(99,102,241,0.15)' : 'rgba(255,255,255,0.05)',
                  border: f.active ? '1.5px solid rgba(99,102,241,0.4)' : '1px solid rgba(255,255,255,0.08)',
                  color: f.active ? '#818cf8' : 'var(--text-muted)',
                }}>
                {f.label}
              </motion.button>
            ))}
            <motion.button whileTap={{ scale: 0.94 }}
              onClick={() => setShowAdd(true)}
              className="ml-auto btn btn-primary text-xs px-4 py-1.5 rounded-full flex items-center gap-1.5">
              <Plus size={13} /> Add Stock
            </motion.button>
          </div>

          {/* Item list */}
          {loading ? (
            <SkeletonList count={4} />
          ) : filtered.length === 0 ? (
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
              className="flex flex-col items-center justify-center py-20 gap-4">
              <motion.div animate={{ y: [0, -10, 0] }} transition={{ duration: 3, repeat: Infinity }}
                className="text-6xl">📦</motion.div>
              <p className="text-xl font-bold" style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
                No inventory yet
              </p>
              <p className="text-sm text-center" style={{ color: 'var(--text-muted)' }}>
                Add eggs, milk, water cans and track daily usage
              </p>
              <motion.button whileTap={{ scale: 0.95 }} onClick={() => setShowAdd(true)} className="btn btn-primary mt-2">
                + Add First Item
              </motion.button>
            </motion.div>
          ) : (
            <StaggerContainer>
              <div className="space-y-2">
                {filtered.map(item => (
                  <StaggerItem key={item.id}>
                    <InventoryCard item={item} roomId={roomId} />
                  </StaggerItem>
                ))}
              </div>
            </StaggerContainer>
          )}
        </div>
      </div>

      <BottomNav />

      <AddInventorySheet
        isOpen={showAdd}
        onClose={() => setShowAdd(false)}
        roomId={roomId}
        members={members}
        currentUserId={user?.id || ''}
        onSuccess={refetch}
      />
    </div>
  );
}
