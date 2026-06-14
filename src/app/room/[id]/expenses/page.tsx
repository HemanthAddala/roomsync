'use client';

import { use, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/contexts/AuthContext';
import { useRoom } from '@/hooks/useRoom';
import { useExpenses } from '@/hooks/useExpenses';
import Link from 'next/link';
import { TopBar } from '@/components/layout/TopBar';
import { BottomNav } from '@/components/layout/BottomNav';
import { FAB } from '@/components/layout/FAB';
import { AddExpenseSheet } from '@/components/expenses/AddExpenseSheet';
import { EditExpenseSheet } from '@/components/expenses/EditExpenseSheet';
import { ExpenseCard } from '@/components/expenses/ExpenseCard';
import { SkeletonList } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { StaggerContainer, StaggerItem } from '@/components/ui/Animations';
import { Search, ChevronRight } from 'lucide-react';
import type { ExpenseWithDetails } from '@/types';

type TabId = '' | 'equal' | 'custom' | 'settled' | 'pending';

export default function ExpensesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: roomId } = use(params);
  const { user } = useAuth();
  const { room } = useRoom(roomId);
  const { expenses, loading, refetch, deleteExpense, updateExpense, toggleSettled } = useExpenses(roomId);

  const [showAddSheet, setShowAddSheet] = useState(false);
  const [editExpense, setEditExpense] = useState<ExpenseWithDetails | null>(null);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<TabId>('');

  const isAdmin = room?.admin_id === user?.id;
  const members = room?.members?.map(m => m.user).filter(Boolean) || [];

  const filtered = expenses.filter(e => {
    const matchSearch = !search || e.title.toLowerCase().includes(search.toLowerCase());
    if (!matchSearch) return false;
    if (activeTab === 'equal')   return e.expense_type === 'equal';
    if (activeTab === 'custom')  return e.expense_type === 'custom';
    if (activeTab === 'settled') return e.settled;
    if (activeTab === 'pending') return !e.settled;
    return true; // 'all'
  });

  const totalFiltered = filtered.reduce((sum, e) => sum + e.amount, 0);

  const counts = {
    '':        expenses.length,
    equal:     expenses.filter(e => e.expense_type === 'equal').length,
    custom:    expenses.filter(e => e.expense_type === 'custom').length,
    settled:   expenses.filter(e => e.settled).length,
    pending:   expenses.filter(e => !e.settled).length,
  };

  const tabs: { id: TabId; label: string; activeColor: string; activeBorder: string; activeText: string }[] = [
    { id: '',        label: '📋 All',      activeColor: 'rgba(34,197,94,0.15)',  activeBorder: 'rgba(34,197,94,0.4)',  activeText: '#4ade80' },
    { id: 'pending', label: '🟠 Pending',  activeColor: 'rgba(249,115,22,0.15)', activeBorder: 'rgba(249,115,22,0.4)', activeText: '#fb923c' },
    { id: 'settled', label: '🟢 Settled',  activeColor: 'rgba(34,197,94,0.15)',  activeBorder: 'rgba(34,197,94,0.4)',  activeText: '#4ade80' },
    { id: 'equal',   label: '÷ Equal',     activeColor: 'rgba(34,197,94,0.15)',  activeBorder: 'rgba(34,197,94,0.4)',  activeText: '#4ade80' },
    { id: 'custom',  label: '✓ Custom',    activeColor: 'rgba(99,102,241,0.15)', activeBorder: 'rgba(99,102,241,0.4)', activeText: '#818cf8' },
  ];

  return (
    <div className="min-h-dvh" style={{ background: 'var(--background)' }}>
      {/* Ambient */}
      <div className="fixed top-0 right-0 w-64 h-64 pointer-events-none opacity-20"
        style={{ background: 'radial-gradient(circle, rgba(34,197,94,0.4) 0%, transparent 70%)', filter: 'blur(60px)' }} />

      <TopBar title="Expenses" subtitle={room?.name || ''} showBack backHref={`/room/${roomId}`} />

      <div className="page-content px-4 py-4 space-y-4">

        {/* ── Inventory quick link ───────────────────── */}
        <Link href={`/room/${roomId}/inventory`}>
          <motion.div whileTap={{ scale: 0.97 }}
            className="flex items-center gap-3 p-3 rounded-2xl"
            style={{ background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.2)' }}>
            <span className="text-xl">📦</span>
            <div className="flex-1">
              <p className="text-sm font-bold" style={{ color: '#818cf8' }}>Inventory Tracker</p>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Track eggs, milk, water cans & daily usage</p>
            </div>
            <ChevronRight size={16} style={{ color: '#818cf8' }} />
          </motion.div>
        </Link>

        {/* ── Search ────────────────────────────────── */}
        <div className="relative">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
          <input type="text" className="input pl-10" placeholder="Search expenses..."
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>

        {/* ── Tabs ──────────────────────────────────── */}
        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {tabs.map(tab => {
            const isActive = activeTab === tab.id;
            return (
              <motion.button key={tab.id} whileTap={{ scale: 0.94 }}
                onClick={() => setActiveTab(tab.id)}
                className="flex-shrink-0 flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold transition-all"
                style={{
                  background: isActive ? tab.activeColor : 'rgba(255,255,255,0.05)',
                  border: isActive ? `1.5px solid ${tab.activeBorder}` : '1px solid rgba(255,255,255,0.08)',
                  color: isActive ? tab.activeText : 'var(--text-muted)',
                  boxShadow: isActive ? `0 0 12px ${tab.activeColor}` : 'none',
                }}>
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

        {/* ── Summary bar ───────────────────────────── */}
        {filtered.length > 0 && (
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
              {filtered.length} expense{filtered.length !== 1 ? 's' : ''}
            </p>
            <p className="text-xs font-bold" style={{ color: '#4ade80' }}>
              Total: ₹{totalFiltered.toLocaleString('en-IN')}
            </p>
          </div>
        )}

        {/* ── List ──────────────────────────────────── */}
        {loading ? (
          <SkeletonList count={5} />
        ) : filtered.length === 0 ? (
          <EmptyState
            emoji="💸"
            title="No expenses found"
            description={expenses.length === 0 ? 'Add your first expense' : 'Try a different filter'}
            action={expenses.length === 0 ? { label: '+ Add Expense', onClick: () => setShowAddSheet(true) } : undefined}
          />
        ) : (
          <StaggerContainer>
            <div className="space-y-2">
              <AnimatePresence mode="popLayout">
                {filtered.map(expense => (
                  <StaggerItem key={expense.id}>
                    <ExpenseCard
                      expense={expense}
                      currentUserId={user?.id || ''}
                      roomId={roomId}
                      isAdmin={isAdmin}
                      onEdit={setEditExpense}
                      onDelete={deleteExpense}
                      onToggleSettled={toggleSettled}
                    />
                  </StaggerItem>
                ))}
              </AnimatePresence>
            </div>
          </StaggerContainer>
        )}
      </div>

      <FAB onClick={() => setShowAddSheet(true)} label="Add Expense" />
      <BottomNav />

      <AddExpenseSheet
        isOpen={showAddSheet}
        onClose={() => setShowAddSheet(false)}
        roomId={roomId}
        members={members as any[]}
        currentUserId={user?.id || ''}
        onSuccess={refetch}
      />

      <EditExpenseSheet
        isOpen={!!editExpense}
        onClose={() => setEditExpense(null)}
        expense={editExpense}
        members={members as any[]}
        currentUserId={user?.id || ''}
        onSuccess={() => { setEditExpense(null); refetch(); }}
      />
    </div>
  );
}
