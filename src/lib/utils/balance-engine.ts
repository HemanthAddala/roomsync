import type { User, Expense, ExpenseMember, MemberBalance } from '@/types';

/**
 * Calculates the net balance for each member in a room.
 * Net Balance = Total Paid - Total Share
 * Positive = should receive money
 * Negative = owes money
 */
export function calculateBalances(
  members: User[],
  expenses: Expense[],
  expenseMembers: any[]
): MemberBalance[] {
  // Initialize balances
  const balanceMap = new Map<string, { total_paid: number; total_share: number }>();

  members.forEach(member => {
    balanceMap.set(member.id, { total_paid: 0, total_share: 0 });
  });

  // Process each expense
  expenses.forEach(expense => {
    const items = expenseMembers.filter(em => em.expense_id === expense.id);

    items.forEach(item => {
      const isPaid = 'is_paid' in item ? (item as any).is_paid : false;

      // Only calculate outstanding (unpaid) balances
      if (!isPaid) {
        // Add to member's total_share
        const memberBalance = balanceMap.get(item.member_id);
        if (memberBalance) {
          memberBalance.total_share += Number(item.share_amount);
        }

        // Add to payer's total_paid
        const payerBalance = balanceMap.get(expense.paid_by);
        if (payerBalance) {
          payerBalance.total_paid += Number(item.share_amount);
        }
      }
    });
  });

  // Build result array
  return members.map(member => {
    const balance = balanceMap.get(member.id) || { total_paid: 0, total_share: 0 };
    return {
      user_id: member.id,
      user: member,
      total_paid: balance.total_paid,
      total_share: balance.total_share,
      net_balance: balance.total_paid - balance.total_share,
    };
  });
}

/**
 * Formats net balance for display
 */
export function formatBalance(balance: number): {
  amount: number;
  label: string;
  isPositive: boolean;
} {
  const isPositive = balance >= 0;
  return {
    amount: Math.abs(balance),
    label: isPositive ? 'You receive' : 'You owe',
    isPositive,
  };
}
