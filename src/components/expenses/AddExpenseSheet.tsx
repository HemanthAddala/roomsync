'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { Loader2, ChevronRight, ChevronLeft, Check, AlertCircle } from 'lucide-react';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Avatar } from '@/components/ui/Avatar';
import { SuccessCheckmark } from '@/components/ui/Animations';
import { EXPENSE_CATEGORIES, type ExpenseCategory, type ExpenseType, type User } from '@/types';
import { formatCurrency } from '@/lib/utils';

interface AddExpenseSheetProps {
  isOpen: boolean;
  onClose: () => void;
  roomId: string;
  members: User[];
  currentUserId: string;
  onSuccess: () => void;
}

type Step = 1 | 2 | 3;

const defaultForm = {
  title: '',
  category: 'other' as ExpenseCategory,
  amount: '',
  expense_type: 'equal' as ExpenseType,
  paid_by: '',
  notes: '',
  selected_members: [] as string[],
};

/* ── Dark selectable button helper ──────────────────────────── */
function SelectBtn({
  active,
  onClick,
  children,
  color = 'rgba(34,197,94,0.15)',
  borderColor = 'rgba(34,197,94,0.4)',
  className = '',
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  color?: string;
  borderColor?: string;
  className?: string;
}) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      className={`transition-all ${className}`}
      style={{
        background: active ? color : 'rgba(255,255,255,0.04)',
        border: active ? `1.5px solid ${borderColor}` : '1px solid rgba(255,255,255,0.08)',
        boxShadow: active ? `0 0 14px ${color}` : 'none',
        borderRadius: 14,
        padding: '10px 12px',
      }}
    >
      {children}
    </motion.button>
  );
}

export function AddExpenseSheet({
  isOpen,
  onClose,
  roomId,
  members,
  currentUserId,
  onSuccess,
}: AddExpenseSheetProps) {
  const [step, setStep] = useState<Step>(1);
  const [form, setForm] = useState({ ...defaultForm, paid_by: currentUserId });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [step1Errors, setStep1Errors] = useState<Record<string, string>>({});
  const [step2Error, setStep2Error] = useState('');

  const reset = () => {
    setStep(1);
    setForm({ ...defaultForm, paid_by: currentUserId });
    setSuccess(false);
    setStep1Errors({});
    setStep2Error('');
  };

  const handleClose = () => { reset(); onClose(); };

  const canGoToStep2 = form.title.trim() && form.amount && Number(form.amount) > 0;

  const canGoToStep3 = () => {
    if (form.expense_type === 'equal') return true;
    if (form.expense_type === 'custom') return form.selected_members.length > 0;
    return false;
  };

  const handleSubmit = async () => {
    if (!canGoToStep3()) return;
    setLoading(true);
    try {
      const res = await fetch('/api/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          room_id: roomId,
          title: form.title,
          category: form.category,
          amount: Number(form.amount),
          expense_type: form.expense_type,
          paid_by: form.paid_by,
          notes: form.notes,
          member_ids: members.map(m => m.id),
          selected_members: form.selected_members,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSuccess(true);
      setTimeout(() => { handleClose(); onSuccess(); toast.success('Expense added! 💸'); }, 1400);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to add expense');
    } finally {
      setLoading(false);
    }
  };

  const toggleMember = (id: string) => {
    setForm(prev => ({
      ...prev,
      selected_members: prev.selected_members.includes(id)
        ? prev.selected_members.filter(x => x !== id)
        : [...prev.selected_members, id],
    }));
  };

  const amount = Number(form.amount) || 0;
  const equalShare = form.expense_type === 'equal' && members.length > 0 ? amount / members.length : 0;
  const customShare = form.expense_type === 'custom' && form.selected_members.length > 0
    ? amount / form.selected_members.length : 0;

  /* ── Success state ──────────────────────────────────────────── */
  if (success) {
    return (
      <BottomSheet isOpen={isOpen} onClose={handleClose}>
        <div className="flex flex-col items-center py-10 gap-4">
          <SuccessCheckmark show={success} />
          <div className="text-center mt-2">
            <p className="text-xl font-black" style={{ color: 'white', fontFamily: 'var(--font-display)' }}>
              Expense Added!
            </p>
            <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>Balances have been updated.</p>
          </div>
        </div>
      </BottomSheet>
    );
  }

  const stepLabels = ['Details', 'Split Type', 'Review'];

  return (
    <BottomSheet isOpen={isOpen} onClose={handleClose} title={`${stepLabels[step - 1]} — Step ${step}/3`}>
      {/* Progress bar with step labels */}
      <div className="mb-5">
        <div className="flex gap-1.5 mb-2">
          {[1, 2, 3].map(s => (
            <motion.div
              key={s}
              className="h-1.5 rounded-full flex-1"
              animate={{ opacity: s <= step ? 1 : 0.3 }}
              style={{
                background: s <= step
                  ? 'linear-gradient(90deg, #22c55e, #4ade80)'
                  : 'rgba(255,255,255,0.1)',
                boxShadow: s <= step ? '0 0 8px rgba(34,197,94,0.5)' : 'none',
              }}
            />
          ))}
        </div>
        <div className="flex justify-between">
          {stepLabels.map((label, i) => (
            <span key={label} className="text-xs font-semibold"
              style={{ color: i + 1 <= step ? '#4ade80' : 'var(--text-muted)' }}>
              {label}
            </span>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {/* ── STEP 1: Details ─────────────────────────────────── */}
        {step === 1 && (
          <motion.div
            key="step1"
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="space-y-4"
          >
            {/* Title */}
            <div>
              <label className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Expense Name *
              </label>
              <input type="text" className="input" placeholder="e.g., Groceries for week"
                value={form.title}
                onChange={e => { setForm(p => ({ ...p, title: e.target.value })); setStep1Errors(er => ({ ...er, title: '' })); }}
                autoFocus />
              <AnimatePresence>
                {step1Errors.title && (
                  <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                    className="text-xs mt-1 flex items-center gap-1" style={{ color: '#f87171' }}>
                    <AlertCircle size={11} /> {step1Errors.title}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>

            {/* Category */}
            <div>
              <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-secondary)' }}>
                Category
              </label>
              <div className="grid grid-cols-4 gap-2">
                {EXPENSE_CATEGORIES.map(cat => (
                  <SelectBtn
                    key={cat.value}
                    active={form.category === cat.value}
                    onClick={() => setForm(p => ({ ...p, category: cat.value }))}
                    className="flex flex-col items-center gap-1"
                  >
                    <span className="text-xl">{cat.emoji}</span>
                    <span className="text-xs font-medium leading-tight text-center"
                      style={{ color: form.category === cat.value ? '#4ade80' : 'var(--text-muted)' }}>
                      {cat.label}
                    </span>
                  </SelectBtn>
                ))}
              </div>
            </div>

            {/* Amount */}
            <div>
              <label className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Amount (₹) *
              </label>
              <input type="number" className="input text-2xl font-black"
                placeholder="0.00"
                value={form.amount}
                onChange={e => { setForm(p => ({ ...p, amount: e.target.value })); setStep1Errors(er => ({ ...er, amount: '' })); }}
                min="0" step="0.01"
                style={{ letterSpacing: '-0.02em' }}
              />
              <AnimatePresence>
                {step1Errors.amount && (
                  <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                    className="text-xs mt-1 flex items-center gap-1" style={{ color: '#f87171' }}>
                    <AlertCircle size={11} /> {step1Errors.amount}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>

            {/* Paid by */}
            <div>
              <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-secondary)' }}>
                Paid By
              </label>
              <div className="grid grid-cols-2 gap-2">
                {members.map(member => (
                  <SelectBtn
                    key={member.id}
                    active={form.paid_by === member.id}
                    onClick={() => setForm(p => ({ ...p, paid_by: member.id }))}
                    className="flex items-center gap-2"
                  >
                    <Avatar src={member.avatar} name={member.name} size="xs" />
                    <span className="text-sm font-semibold truncate"
                      style={{ color: form.paid_by === member.id ? '#4ade80' : 'var(--text-primary)' }}>
                      {member.id === currentUserId ? 'You' : member.name}
                    </span>
                  </SelectBtn>
                ))}
              </div>
            </div>

            {/* Notes */}
            <div>
              <label className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Notes (optional)
              </label>
              <textarea className="input resize-none" rows={2} placeholder="Additional notes..."
                value={form.notes}
                onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} />
            </div>

            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={() => {
                const errs: Record<string, string> = {};
                if (!form.title.trim()) errs.title = 'Please enter expense name';
                if (!form.amount || Number(form.amount) <= 0) errs.amount = 'Please enter expense amount';
                if (Object.keys(errs).length > 0) { setStep1Errors(errs); return; }
                setStep1Errors({});
                setStep(2);
              }}
              className="btn btn-primary w-full"
            >
              Split Type <ChevronRight size={18} />
            </motion.button>
          </motion.div>
        )}

        {/* ── STEP 2: Split Type ──────────────────────────────── */}
        {step === 2 && (
          <motion.div
            key="step2"
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="space-y-4"
          >
            {/* Summary chip */}
            <div className="flex items-center justify-between py-2 px-3 rounded-xl"
              style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
              <span className="font-bold truncate" style={{ color: 'var(--text-primary)' }}>{form.title}</span>
              <span className="font-black ml-2 flex-shrink-0" style={{ color: '#4ade80' }}>
                {formatCurrency(amount)}
              </span>
            </div>

            {/* Split type selector */}
            <div className="grid grid-cols-3 gap-2">
              {[
                { type: 'equal' as ExpenseType, emoji: '÷', label: 'Equal', desc: 'All members', color: 'rgba(34,197,94,0.15)', border: 'rgba(34,197,94,0.4)' },
                { type: 'inventory' as const, emoji: '📦', label: 'Inventory', desc: 'Track stock', color: 'rgba(99,102,241,0.15)', border: 'rgba(99,102,241,0.4)', isSpecial: true },
                { type: 'custom' as ExpenseType, emoji: '✓', label: 'Custom', desc: 'Select who', color: 'rgba(234,179,8,0.15)', border: 'rgba(234,179,8,0.4)' },
              ].map(opt => (
                <motion.button
                  key={opt.type}
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={() => {
                    if (opt.type === 'inventory') {
                      // Navigate to inventory page instead of expense form
                      if (roomId) window.location.href = `/room/${roomId}/inventory`;
                      return;
                    }
                    setForm(p => ({ ...p, expense_type: opt.type as ExpenseType, selected_members: [] }));
                  }}
                  className="flex flex-col items-center gap-1.5 transition-all"
                  style={{
                    background: opt.type !== 'inventory' && form.expense_type === opt.type ? opt.color : opt.type === 'inventory' ? 'rgba(99,102,241,0.08)' : 'rgba(255,255,255,0.04)',
                    border: opt.type !== 'inventory' && form.expense_type === opt.type ? `1.5px solid ${opt.border}` : `1px solid ${opt.border}40`,
                    boxShadow: opt.type !== 'inventory' && form.expense_type === opt.type ? `0 0 14px ${opt.color}` : 'none',
                    borderRadius: 14,
                    padding: '10px 12px',
                  }}>
                  <span className="text-2xl">{opt.emoji}</span>
                  <span className="text-sm font-bold"
                    style={{ color: opt.type !== 'inventory' && form.expense_type === opt.type ? 'white' : 'var(--text-primary)' }}>
                    {opt.label}
                  </span>
                  <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{opt.desc}</span>
                  {opt.type === 'inventory' && (
                    <span className="text-xs font-bold" style={{ color: '#818cf8' }}>→ Open</span>
                  )}
                </motion.button>
              ))}
            </div>

            {/* Inventory info banner */}
            <AnimatePresence>
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-xl p-3 flex items-start gap-2"
                style={{ background: 'rgba(99,102,241,0.07)', border: '1px solid rgba(99,102,241,0.18)' }}>
                <span className="text-base mt-0.5">💡</span>
                <p className="text-xs" style={{ color: 'var(--text-muted)', lineHeight: 1.6 }}>
                  Use <span style={{ color: '#818cf8', fontWeight: 700 }}>Inventory Tracker</span> for items like eggs, milk, water cans — track purchases and daily usage separately. Cost is split based on actual consumption.
                </p>
              </motion.div>
            </AnimatePresence>

            {/* EQUAL preview */}
            {form.expense_type === 'equal' && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-2xl p-4 space-y-2"
                style={{ background: 'rgba(34,197,94,0.06)', border: '1px solid rgba(34,197,94,0.2)' }}
              >
                <p className="text-sm font-bold mb-2" style={{ color: '#4ade80' }}>Split Preview</p>
                {members.map(member => (
                  <div key={member.id} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Avatar src={member.avatar} name={member.name} size="xs" />
                      <span className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                        {member.id === currentUserId ? 'You' : member.name}
                      </span>
                    </div>
                    <span className="text-sm font-bold" style={{ color: '#4ade80' }}>
                      {formatCurrency(equalShare)}
                    </span>
                  </div>
                ))}
              </motion.div>
            )}



            {/* CUSTOM split */}
            {form.expense_type === 'custom' && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-3"
              >
                <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Select members who share this expense:</p>
                <div className="space-y-2">
                  {members.map(member => {
                    const selected = form.selected_members.includes(member.id);
                    return (
                      <motion.button
                        key={member.id}
                        type="button"
                        whileTap={{ scale: 0.97 }}
                        onClick={() => toggleMember(member.id)}
                        className="w-full flex items-center justify-between p-3 rounded-xl transition-all"
                        style={{
                          background: selected ? 'rgba(34,197,94,0.08)' : 'rgba(255,255,255,0.04)',
                          border: selected ? '1.5px solid rgba(34,197,94,0.3)' : '1px solid rgba(255,255,255,0.08)',
                        }}
                      >
                        <div className="flex items-center gap-3">
                          <Avatar src={member.avatar} name={member.name} size="sm" />
                          <span className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                            {member.id === currentUserId ? 'You' : member.name}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          {selected && (
                            <span className="text-xs font-bold" style={{ color: '#4ade80' }}>
                              {formatCurrency(customShare)}
                            </span>
                          )}
                          <div
                            className="w-5 h-5 rounded-md flex items-center justify-center transition-all"
                            style={{
                              background: selected ? '#22c55e' : 'transparent',
                              border: selected ? '2px solid #22c55e' : '2px solid rgba(255,255,255,0.2)',
                              boxShadow: selected ? '0 0 10px rgba(34,197,94,0.4)' : 'none',
                            }}
                          >
                            {selected && <Check size={12} className="text-white" strokeWidth={3} />}
                          </div>
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
                {form.selected_members.length > 0 && (
                  <p className="text-sm text-center font-bold" style={{ color: '#4ade80' }}>
                    {formatCurrency(customShare)} each · {form.selected_members.length} members
                  </p>
                )}
              </motion.div>
            )}

            <AnimatePresence>
              {step2Error && (
                <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                  className="text-xs flex items-center gap-1 justify-center" style={{ color: '#f87171' }}>
                  <AlertCircle size={11} /> {step2Error}
                </motion.p>
              )}
            </AnimatePresence>
            <div className="flex gap-3">
              <motion.button whileTap={{ scale: 0.97 }} onClick={() => setStep(1)} className="btn btn-secondary flex-1">
                <ChevronLeft size={18} /> Back
              </motion.button>
              <motion.button whileTap={{ scale: 0.97 }}
                onClick={() => {
                  if (form.expense_type === 'custom' && form.selected_members.length === 0) {
                    setStep2Error('Please select at least one participant');
                    return;
                  }
                  setStep2Error('');
                  setStep(3);
                }}
                className="btn btn-primary flex-1">
                Review <ChevronRight size={18} />
              </motion.button>
            </div>
          </motion.div>
        )}

        {/* ── STEP 3: Review ──────────────────────────────────── */}
        {step === 3 && (
          <motion.div
            key="step3"
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="space-y-4"
          >
            <div className="rounded-2xl p-5 space-y-3"
              style={{ background: 'rgba(34,197,94,0.05)', border: '1px solid rgba(34,197,94,0.15)' }}>
              <h3 className="font-bold text-base" style={{ color: '#4ade80', fontFamily: 'var(--font-display)' }}>
                Expense Summary
              </h3>
              {[
                { label: 'Name',       value: form.title },
                { label: 'Amount',     value: formatCurrency(amount), bold: true },
                { label: 'Split',      value: form.expense_type === 'equal' ? 'Equal (all members)' : `Custom (${form.selected_members.length} selected)` },
                { label: 'Paid By',    value: (members.find(m => m.id === form.paid_by)?.name || '') + (form.paid_by === currentUserId ? ' (You)' : '') },
                ...(form.expense_type === 'equal' ? [{ label: 'Per Person', value: formatCurrency(equalShare), accent: true }] : []),
                ...(form.expense_type === 'custom' && form.selected_members.length > 0 ? [{ label: 'Per Person', value: `${formatCurrency(customShare)} each`, accent: true }] : []),
              ].map(({ label, value, bold, accent }) => (
                <div key={label} className="flex justify-between items-center">
                  <span className="text-sm" style={{ color: 'var(--text-muted)' }}>{label}</span>
                  <span className={`text-sm ${bold ? 'text-lg' : ''} font-${bold || accent ? 'black' : 'semibold'}`}
                    style={{ color: accent ? '#4ade80' : 'var(--text-primary)' }}>
                    {value}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex gap-3">
              <motion.button whileTap={{ scale: 0.97 }} onClick={() => setStep(2)} className="btn btn-secondary flex-1">
                <ChevronLeft size={18} /> Back
              </motion.button>
              <motion.button whileTap={{ scale: 0.97 }}
                onClick={handleSubmit} disabled={loading} className="btn btn-primary flex-1">
                {loading ? <Loader2 size={18} className="animate-spin" /> : '✓ Add Expense'}
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </BottomSheet>
  );
}
