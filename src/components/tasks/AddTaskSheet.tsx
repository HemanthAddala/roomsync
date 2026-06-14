'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { Loader2, Check, AlertCircle } from 'lucide-react';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Avatar } from '@/components/ui/Avatar';
import { SuccessCheckmark } from '@/components/ui/Animations';
import { TASK_TYPES, type User } from '@/types';

interface AddTaskSheetProps {
  isOpen: boolean;
  onClose: () => void;
  roomId: string;
  members: User[];
  currentUserId: string;
  onSuccess: () => void;
}

export function AddTaskSheet({ isOpen, onClose, roomId, members, currentUserId, onSuccess }: AddTaskSheetProps) {
  const [title, setTitle] = useState('');
  const [customTitle, setCustomTitle] = useState('');
  const [assignedMembers, setAssignedMembers] = useState<string[]>([]);
  const [dueDate, setDueDate] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const finalTitle = title === 'Custom Task' ? customTitle : title;

  const reset = () => {
    setTitle(''); setCustomTitle(''); setAssignedMembers([]);
    setDueDate(''); setNotes(''); setSuccess(false); setErrors({});
  };

  const handleClose = () => { reset(); onClose(); };

  const toggleMember = (id: string) => {
    setAssignedMembers(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const handleSubmit = async () => {
    const newErrors: Record<string, string> = {};
    if (!finalTitle.trim()) newErrors.title = 'Please enter a task name';
    if (assignedMembers.length === 0) newErrors.members = 'Please select at least one assignee';
    if (Object.keys(newErrors).length > 0) { setErrors(newErrors); return; }
    setLoading(true);
    try {
      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          room_id: roomId,
          title: finalTitle.trim(),
          assigned_member_ids: assignedMembers,
          due_date: dueDate || null,
          notes: notes || null,
          created_by: currentUserId,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSuccess(true);
      setTimeout(() => { handleClose(); onSuccess(); toast.success('Task created! ✅'); }, 1300);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create task');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <BottomSheet isOpen={isOpen} onClose={handleClose}>
        <div className="flex flex-col items-center py-10 gap-4">
          <SuccessCheckmark show={success} />
          <p className="text-xl font-black" style={{ color: 'white', fontFamily: 'var(--font-display)' }}>Task Created!</p>
        </div>
      </BottomSheet>
    );
  }

  return (
    <BottomSheet isOpen={isOpen} onClose={handleClose} title="Create Task">
      <div className="space-y-4">
        {/* Task type selector */}
        <div>
          <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-secondary)' }}>
            Task Type
          </label>
          <div className="grid grid-cols-3 gap-2">
            {TASK_TYPES.map(taskType => {
              const active = title === taskType.value;
              return (
                <motion.button
                  key={taskType.value}
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={() => setTitle(taskType.value)}
                  className="flex flex-col items-center gap-1.5 p-3 rounded-xl transition-all"
                  style={{
                    background: active ? 'rgba(168,85,247,0.15)' : 'rgba(255,255,255,0.04)',
                    border: active ? '1.5px solid rgba(168,85,247,0.4)' : '1px solid rgba(255,255,255,0.08)',
                    boxShadow: active ? '0 0 12px rgba(168,85,247,0.2)' : 'none',
                  }}
                >
                  <span className="text-xl">{taskType.emoji}</span>
                  <span className="text-xs font-semibold text-center leading-tight"
                    style={{ color: active ? '#c084fc' : 'var(--text-muted)' }}>
                    {taskType.value}
                  </span>
                </motion.button>
              );
            })}
          </div>
        </div>

        {title === 'Custom Task' && (
          <div>
            <label className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Task Name *
            </label>
            <input type="text" className="input" placeholder="Enter task name..."
              value={customTitle}
              onChange={e => { setCustomTitle(e.target.value); setErrors(er => ({ ...er, title: '' })); }}
              autoFocus />
            <AnimatePresence>
              {errors.title && (
                <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                  className="text-xs mt-1 flex items-center gap-1" style={{ color: '#f87171' }}>
                  <AlertCircle size={11} /> {errors.title}
                </motion.p>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Assign members */}
        <div>
          <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-secondary)' }}>
            Assign To *
          </label>
          <div className="space-y-2">
            {members.map(member => {
              const selected = assignedMembers.includes(member.id);
              return (
                <motion.button
                  key={member.id}
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => toggleMember(member.id)}
                  className="w-full flex items-center justify-between p-3 rounded-xl transition-all"
                  style={{
                    background: selected ? 'rgba(168,85,247,0.08)' : 'rgba(255,255,255,0.04)',
                    border: selected ? '1.5px solid rgba(168,85,247,0.3)' : '1px solid rgba(255,255,255,0.08)',
                  }}
                >
                  <div className="flex items-center gap-3">
                    <Avatar src={member.avatar} name={member.name} size="sm" />
                    <span className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                      {member.id === currentUserId ? 'You' : member.name}
                    </span>
                  </div>
                  <div
                    className="w-5 h-5 rounded-md flex items-center justify-center transition-all"
                    style={{
                      background: selected ? '#8b5cf6' : 'transparent',
                      border: selected ? '2px solid #8b5cf6' : '2px solid rgba(255,255,255,0.2)',
                      boxShadow: selected ? '0 0 10px rgba(139,92,246,0.4)' : 'none',
                    }}
                  >
                    {selected && <Check size={11} className="text-white" strokeWidth={3} />}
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

        {/* Due date */}
        <div>
          <label className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
            Due Date (optional)
          </label>
          <input type="date" className="input" value={dueDate}
            onChange={e => setDueDate(e.target.value)}
            min={new Date().toISOString().split('T')[0]} />
        </div>

        {/* Notes */}
        <div>
          <label className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
            Notes (optional)
          </label>
          <textarea className="input resize-none" rows={2} placeholder="Additional notes..."
            value={notes} onChange={e => setNotes(e.target.value)} />
        </div>

        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={handleSubmit}
          disabled={loading}
          className="btn btn-primary w-full"
          style={{
            background: 'linear-gradient(135deg, #8b5cf6, #7c3aed)',
            boxShadow: '0 4px 20px rgba(139,92,246,0.35)',
          }}
        >
          {loading ? <Loader2 size={18} className="animate-spin" /> : 'Create Task ✓'}
        </motion.button>
      </div>
    </BottomSheet>
  );
}
