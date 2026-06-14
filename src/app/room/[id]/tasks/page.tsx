'use client';

import { use, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/contexts/AuthContext';
import { useRoom } from '@/hooks/useRoom';
import { useTasks } from '@/hooks/useTasks';
import { TopBar } from '@/components/layout/TopBar';
import { BottomNav } from '@/components/layout/BottomNav';
import { FAB } from '@/components/layout/FAB';
import { AddTaskSheet } from '@/components/tasks/AddTaskSheet';
import { EditTaskSheet } from '@/components/tasks/EditTaskSheet';
import { TaskCard } from '@/components/tasks/TaskCard';
import { SkeletonList } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { StaggerContainer, StaggerItem } from '@/components/ui/Animations';
import type { TaskStatus, TaskWithMembers } from '@/types';
import { CheckSquare } from 'lucide-react';

export default function TasksPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: roomId } = use(params);
  const { user } = useAuth();
  const { room } = useRoom(roomId);
  const { tasks, loading, refetch, updateTaskStatus, deleteTask } = useTasks(roomId);
  const [showAddSheet, setShowAddSheet] = useState(false);
  const [editTask, setEditTask] = useState<TaskWithMembers | null>(null);
  const [filterStatus, setFilterStatus] = useState<TaskStatus | ''>('');

  const isAdmin = room?.admin_id === user?.id;
  const members = room?.members?.map(m => m.user).filter(Boolean) || [];

  const filtered = filterStatus ? tasks.filter(t => t.status === filterStatus) : tasks;

  const counts = {
    '': tasks.length,
    pending:     tasks.filter(t => t.status === 'pending').length,
    in_progress: tasks.filter(t => t.status === 'in_progress').length,
    completed:   tasks.filter(t => t.status === 'completed').length,
  };

  const tabs: { id: TaskStatus | ''; label: string; emoji: string; activeColor: string; activeBorder: string; activeText: string }[] = [
    { id: '',            label: 'All',         emoji: '📋', activeColor: 'rgba(34,197,94,0.15)',  activeBorder: 'rgba(34,197,94,0.4)',  activeText: '#4ade80' },
    { id: 'pending',     label: 'Pending',     emoji: '⏳', activeColor: 'rgba(234,179,8,0.15)',  activeBorder: 'rgba(234,179,8,0.4)',  activeText: '#facc15' },
    { id: 'in_progress', label: 'In Progress', emoji: '🔵', activeColor: 'rgba(99,102,241,0.15)', activeBorder: 'rgba(99,102,241,0.4)', activeText: '#818cf8' },
    { id: 'completed',   label: 'Done',        emoji: '✅', activeColor: 'rgba(34,197,94,0.15)',  activeBorder: 'rgba(34,197,94,0.4)',  activeText: '#4ade80' },
  ];

  return (
    <div className="min-h-dvh" style={{ background: 'var(--background)' }}>
      {/* Ambient */}
      <div className="fixed -top-10 -right-10 w-52 h-52 pointer-events-none opacity-20"
        style={{ background: 'radial-gradient(circle, rgba(168,85,247,0.5) 0%, transparent 70%)', filter: 'blur(50px)' }} />

      <TopBar title="Tasks" subtitle={room?.name || ''} showBack backHref={`/room/${roomId}`} />

      <div className="page-content px-4 py-4 space-y-4">

        {/* ── Status tabs ─────────────────────────────── */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {tabs.map(tab => {
            const isActive = filterStatus === tab.id;
            return (
              <motion.button
                key={tab.id}
                whileTap={{ scale: 0.94 }}
                onClick={() => setFilterStatus(tab.id)}
                className="flex-shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-bold transition-all"
                style={{
                  background: isActive ? tab.activeColor : 'rgba(255,255,255,0.05)',
                  border: isActive ? `1.5px solid ${tab.activeBorder}` : '1px solid rgba(255,255,255,0.08)',
                  color: isActive ? tab.activeText : 'var(--text-muted)',
                  boxShadow: isActive ? `0 0 12px ${tab.activeColor}` : 'none',
                }}
              >
                <span>{tab.emoji}</span>
                {tab.label}
                <motion.span layout
                  className="text-xs rounded-full w-5 h-5 flex items-center justify-center font-black"
                  style={{
                    background: isActive ? 'rgba(255,255,255,0.15)' : 'rgba(255,255,255,0.06)',
                    color: isActive ? tab.activeText : 'var(--text-muted)',
                  }}>
                  {counts[tab.id] || 0}
                </motion.span>
              </motion.button>
            );
          })}
        </div>

        {/* ── Task list ────────────────────────────────── */}
        {loading ? (
          <SkeletonList count={4} />
        ) : filtered.length === 0 ? (
          <EmptyState
            emoji="✅"
            title={filterStatus ? `No ${filterStatus.replace('_', ' ')} tasks` : 'No tasks yet'}
            description={tasks.length === 0 ? 'Create your first task' : 'All tasks are in other tabs'}
            action={tasks.length === 0 ? { label: '+ Create Task', onClick: () => setShowAddSheet(true) } : undefined}
          />
        ) : (
          <StaggerContainer>
            <div className="space-y-3">
              <AnimatePresence mode="popLayout">
                {filtered.map(task => (
                  <StaggerItem key={task.id}>
                    <TaskCard
                      task={task}
                      onStatusChange={updateTaskStatus}
                      onDelete={deleteTask}
                      onEdit={setEditTask}
                      currentUserId={user?.id || ''}
                      isAdmin={isAdmin}
                    />
                  </StaggerItem>
                ))}
              </AnimatePresence>
            </div>
          </StaggerContainer>
        )}
      </div>

      <FAB onClick={() => setShowAddSheet(true)} label="Add Task"
        icon={<CheckSquare size={22} className="text-white" />} />
      <BottomNav />

      <AddTaskSheet
        isOpen={showAddSheet}
        onClose={() => setShowAddSheet(false)}
        roomId={roomId}
        members={members as any[]}
        currentUserId={user?.id || ''}
        onSuccess={refetch}
      />

      <EditTaskSheet
        isOpen={!!editTask}
        onClose={() => setEditTask(null)}
        task={editTask}
        members={members as any[]}
        currentUserId={user?.id || ''}
        onSuccess={() => { setEditTask(null); refetch(); }}
      />
    </div>
  );
}
