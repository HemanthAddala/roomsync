'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { Loader2, Check, Calendar, AlertCircle } from 'lucide-react';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Avatar } from '@/components/ui/Avatar';
import { SuccessCheckmark } from '@/components/ui/Animations';
import { TASK_TYPES, type User, type TaskWithMembers, type TaskStatus } from '@/types';

interface EditTaskSheetProps {
  isOpen: boolean;
  onClose: () => void;
  task: TaskWithMembers | null;
  members: User[];
  currentUserId: string;
  onSuccess: () => void;
}

const STATUS_OPTIONS: { value: TaskStatus; label: string; color: string }[] = [
  { value: 'pending',     label: '⏳ Pending',     color: 'rgba(234,179,8,0.15)'  },
  { value: 'in_progress', label: '🔵 In Progress', color: 'rgba(99,102,241,0.15)' },
  { value: 'completed',   label: '✅ Completed',   color: 'rgba(34,197,94,0.15)'  },
];

const STATUS_TEXT: Record<TaskStatus, string> = {
  pending: '#facc15',
  in_progress: '#818cf8',
  completed: '#4ade80',
};

export function EditTaskSheet({ isOpen, onClose, task, members, currentUserId, onSuccess }: EditTaskSheetProps) {
  const [title, setTitle] = useState('');
  const [assignedMembers, setAssignedMembers] = useState<string[]>([]);
  const [dueDate, setDueDate] = useState('');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<TaskStatus>('pending');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Pre-populate form when task changes
  useEffect(() => {
    if (task) {
      setTitle(task.title);
      setAssignedMembers(task.task_members?.map(tm => tm.member_id) || []);
      setDueDate(task.due_date ? task.due_date.split('T')[0] : '');
      setNotes(task.notes || '');
      setStatus(task.status);
      setErrors({});
      setSuccess(false);
    }
  }, [task]);

  const toggleMember = (id: string) => {
    setAssignedMembers(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
    setErrors(e => ({ ...e, members: '' }));
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!title.trim()) newErrors.title = 'Please enter a task name';
    if (assignedMembers.length === 0) newErrors.members = 'Please select at least one assignee';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate() || !task) return;
    setLoading(true);
    try {
      const res = await fetch('/api/tasks', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          task_id: task.id,
          title: title.trim(),
          status,
          due_date: dueDate || null,
          notes: notes || null,
          assigned_member_ids: assignedMembers,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSuccess(true);
      setTimeout(() => { onClose(); onSuccess(); toast.success('Task updated ✅'); setSuccess(false); }, 1200);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update task');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <BottomSheet isOpen={isOpen} onClose={onClose}>
        <div className="flex flex-col items-center py-10 gap-4">
          <SuccessCheckmark show />
          <p className="text-xl font-black" style={{ color: 'white', fontFamily: 'var(--font-display)' }}>Task Updated!</p>
        </div>
      </BottomSheet>
    );
  }

  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} title="Edit Task">
      <div className="space-y-4">

        {/* Title */}
        <div>
          <label className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
            Task Name *
          </label>
          <input type="text" className="input" placeholder="Enter task name..."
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

        {/* Status */}
        <div>
          <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-secondary)' }}>
            Status
          </label>
          <div className="grid grid-cols-3 gap-2">
            {STATUS_OPTIONS.map(opt => (
              <motion.button key={opt.value} type="button" whileTap={{ scale: 0.94 }}
                onClick={() => setStatus(opt.value)}
                className="py-2.5 px-2 rounded-xl text-xs font-bold text-center transition-all"
                style={{
                  background: status === opt.value ? opt.color : 'rgba(255,255,255,0.04)',
                  border: status === opt.value ? `1.5px solid ${STATUS_TEXT[opt.value]}50` : '1px solid rgba(255,255,255,0.08)',
                  color: status === opt.value ? STATUS_TEXT[opt.value] : 'var(--text-muted)',
                  boxShadow: status === opt.value ? `0 0 12px ${opt.color}` : 'none',
                }}>
                {opt.label}
              </motion.button>
            ))}
          </div>
        </div>

        {/* Assign members */}
        <div>
          <label className="block text-sm font-semibold mb-2" style={{ color: 'var(--text-secondary)' }}>
            Assign To *
          </label>
          <div className="space-y-2">
            {members.map(member => {
              const selected = assignedMembers.includes(member.id);
              return (
                <motion.button key={member.id} type="button" whileTap={{ scale: 0.97 }}
                  onClick={() => toggleMember(member.id)}
                  className="w-full flex items-center justify-between p-3 rounded-xl transition-all"
                  style={{
                    background: selected ? 'rgba(168,85,247,0.08)' : 'rgba(255,255,255,0.04)',
                    border: selected ? '1.5px solid rgba(168,85,247,0.3)' : '1px solid rgba(255,255,255,0.08)',
                  }}>
                  <div className="flex items-center gap-3">
                    <Avatar src={member.avatar} name={member.name} size="sm" />
                    <span className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                      {member.id === currentUserId ? 'You' : member.name}
                    </span>
                  </div>
                  <div className="w-5 h-5 rounded-md flex items-center justify-center transition-all"
                    style={{
                      background: selected ? '#8b5cf6' : 'transparent',
                      border: selected ? '2px solid #8b5cf6' : '2px solid rgba(255,255,255,0.2)',
                    }}>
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
          <label className="block text-sm font-semibold mb-1.5 flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
            <Calendar size={13} /> Due Date (optional)
          </label>
          <input type="date" className="input" value={dueDate}
            onChange={e => setDueDate(e.target.value)} />
        </div>

        {/* Notes */}
        <div>
          <label className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
            Notes (optional)
          </label>
          <textarea className="input resize-none" rows={2} placeholder="Additional notes..."
            value={notes} onChange={e => setNotes(e.target.value)} />
        </div>

        <motion.button whileTap={{ scale: 0.97 }} onClick={handleSubmit}
          disabled={loading}
          className="btn btn-primary w-full"
          style={{ background: 'linear-gradient(135deg, #8b5cf6, #7c3aed)', boxShadow: '0 4px 20px rgba(139,92,246,0.35)' }}>
          {loading ? <Loader2 size={18} className="animate-spin" /> : 'Save Changes ✓'}
        </motion.button>
      </div>
    </BottomSheet>
  );
}
