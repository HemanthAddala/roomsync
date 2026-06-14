'use client';

import { useMemo } from 'react';
import { calculateBalances } from '@/lib/utils/balance-engine';
import { calculateSettlements } from '@/lib/utils/settlement-engine';
import type { User, Expense, ExpenseMember } from '@/types';

export function useBalances(
  members: User[],
  expenses: Expense[],
  expenseMembers: ExpenseMember[],
  currentUserId: string | null
) {
  const balances = useMemo(
    () => calculateBalances(members, expenses, expenseMembers),
    [members, expenses, expenseMembers]
  );

  const settlements = useMemo(
    () => calculateSettlements(balances),
    [balances]
  );

  const myBalance = useMemo(
    () => balances.find(b => b.user_id === currentUserId),
    [balances, currentUserId]
  );

  const mySettlements = useMemo(() => {
    if (!currentUserId) return { toPay: [], toReceive: [] };
    return {
      toPay: settlements.filter(s => s.payer_id === currentUserId),
      toReceive: settlements.filter(s => s.receiver_id === currentUserId),
    };
  }, [settlements, currentUserId]);

  return {
    balances,
    settlements,
    myBalance,
    mySettlements,
  };
}
