'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { Loader2, Check, AlertCircle } from 'lucide-react';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Avatar } from '@/components/ui/Avatar';
import { SuccessCheckmark } from '@/components/ui/Animations';
import { EXPENSE_CATEGORIES, type User, type ExpenseWithDetails } from '@/types';
import { formatCurrency } from '@/lib/utils';

interface EditExpenseSheetProps {
  isOpen: boolean;
  onClose: () => void;
  expense: ExpenseWithDetails | null;
  members: User[];
  currentUserId: string;
  onSuccess: () => void;
}

export function EditExpenseSheet({ isOpen, onClose, expense, members, currentUserId, onSuccess }: EditExpenseSheetProps) {
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (expense) {
      setTitle(expense.title);
      setAmount(String(expense.amount));
      setNotes(expense.notes || '');
      setSelectedMembers(expense.expense_members?.map(em => em.member_id) || []);
      setErrors({});
      setSuccess(false);
    }
  }, [expense]);

  const toggleMember = (id: string) => {
    setSelectedMembers(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
    setErrors(e => ({ ...e, members: '' }));
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!title.trim()) newErrors.title = 'Please enter expense name';
    if (!amount || Number(amount) <= 0) newErrors.amount = 'Please enter a valid amount';
    if (selectedMembers.length === 0) newErrors.members = 'Please select at least one participant';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const perPerson = selectedMembers.length > 0 && Number(amount) > 0
    ? Number(amount) / selectedMembers.length : 0;

  const handleSubmit = async () => {
    if (!validate() || !expense) return;
    setLoading(true);
    try {
      const res = await fetch('/api/expenses', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          expense_id: expense.id,
          title: title.trim(),
          amount: Number(amount),
          notes: notes || null,
          selected_members: expense.expense_type === 'custom' ? selectedMembers : [],
          member_ids: members.map(m => m.id),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSuccess(true);
      setTimeout(() => { onClose(); onSuccess(); toast.success('Expense updated 💸'); setSuccess(false); }, 1200);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update expense');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <BottomSheet isOpen={isOpen} onClose={onClose}>
        <div className="flex flex-col items-center py-10 gap-4">
          <SuccessCheckmark show />
          <p className="text-xl font-black" style={{ color: 'white', fontFamily: 'var(--font-display)' }}>Updated!</p>
        </div>
      </BottomSheet>
    );
  }

  const cat = EXPENSE_CATEGORIES.find(c => c.value === expense?.category);

  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} title="Edit Expense">
      <div className="space-y-4">
        {/* Category badge */}
        {cat && (
          <div className="flex items-center gap-2 py-2 px-3 rounded-xl"
            style={{ background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.15)' }}>
            <span className="text-xl">{cat.emoji}</span>
            <span className="text-sm font-bold" style={{ color: '#818cf8' }}>{cat.label}</span>
            <span className="text-xs ml-auto" style={{ color: 'var(--text-muted)' }}>{expense?.expense_type}</span>
          </div>
        )}

        {/* Title */}
        <div>
          <label className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
            Expense Name *
          </label>
          <input className="input" placeholder="e.g., Eggs from market"
            value={title}
            onChange={e => { setTitle(e.target.value); setErrors(er => ({ ...er, title: '' })); }}
          />
          <AnimatePresence>
            {errors.title && (
              <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                className="text-xs mt-1 flex items-center gap-1" style={{ color: '#f87171' }}>
                <AlertCircle size={11} /> {errors.title}
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        {/* Amount */}
        <div>
          <label className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
            Total Amount (₹) *
          </label>
          <input type="number" className="input text-2xl font-black"
            placeholder="0"
            value={amount}
            onChange={e => { setAmount(e.target.value); setErrors(er => ({ ...er, amount: '' })); }}
            min="0" step="0.01"
          />
          <AnimatePresence>
            {errors.amount && (
              <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                className="text-xs mt-1 flex items-center gap-1" style={{ color: '#f87171' }}>
                <AlertCircle size={11} /> {errors.amount}
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        {/* Participants */}
        <div>
          <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-secondary)' }}>
            Participants *
          </label>
          <div className="space-y-2">
            {members.map(member => {
              const selected = selectedMembers.includes(member.id);
              return (
                <motion.button key={member.id} type="button" whileTap={{ scale: 0.97 }}
                  onClick={() => toggleMember(member.id)}
                  className="w-full flex items-center justify-between p-3 rounded-xl transition-all"
                  style={{
                    background: selected ? 'rgba(34,197,94,0.08)' : 'rgba(255,255,255,0.04)',
                    border: selected ? '1.5px solid rgba(34,197,94,0.3)' : '1px solid rgba(255,255,255,0.08)',
                  }}>
                  <div className="flex items-center gap-3">
                    <Avatar src={member.avatar} name={member.name} size="sm" />
                    <span className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                      {member.id === currentUserId ? 'You' : member.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {selected && perPerson > 0 && (
                      <span className="text-xs font-bold" style={{ color: '#4ade80' }}>
                        {formatCurrency(perPerson)}
                      </span>
                    )}
                    <div className="w-5 h-5 rounded-md flex items-center justify-center"
                      style={{
                        background: selected ? '#22c55e' : 'transparent',
                        border: selected ? '2px solid #22c55e' : '2px solid rgba(255,255,255,0.2)',
                      }}>
                      {selected && <Check size={11} className="text-white" strokeWidth={3} />}
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </div>
          <AnimatePresence>
            {errors.members && (
              <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                className="text-xs mt-1.5 flex items-center gap-1" style={{ color: '#f87171' }}>
                <AlertCircle size={11} /> {errors.members}
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        {/* Split preview */}
        <AnimatePresence>
          {perPerson > 0 && (
            <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
              className="py-3 px-4 rounded-xl text-center"
              style={{ background: 'rgba(34,197,94,0.07)', border: '1px solid rgba(34,197,94,0.2)' }}>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Each person pays</p>
              <p className="text-2xl font-black" style={{ color: '#4ade80', fontFamily: 'var(--font-display)' }}>
                {formatCurrency(perPerson)}
              </p>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {selectedMembers.length} participant{selectedMembers.length !== 1 ? 's' : ''}
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Notes */}
        <div>
          <label className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
            Notes (optional)
          </label>
          <textarea className="input resize-none" rows={2} placeholder="Additional details..."
            value={notes} onChange={e => setNotes(e.target.value)} />
        </div>

        <motion.button whileTap={{ scale: 0.97 }} onClick={handleSubmit}
          disabled={loading} className="btn btn-primary w-full">
          {loading ? <Loader2 size={18} className="animate-spin" /> : 'Save Changes 💸'}
        </motion.button>
      </div>
    </BottomSheet>
  );
}
