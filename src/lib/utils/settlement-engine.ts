import type { MemberBalance, SettlementSuggestion, User } from '@/types';

/**
 * Calculates optimal settlement suggestions using a greedy creditor-debtor algorithm.
 * Minimizes the total number of transactions.
 */
export function calculateSettlements(
  balances: MemberBalance[]
): SettlementSuggestion[] {
  const settlements: SettlementSuggestion[] = [];

  // Separate into creditors (positive balance = should receive)
  // and debtors (negative balance = should pay)
  const creditors = balances
    .filter(b => b.net_balance > 0.01)
    .map(b => ({ ...b, remaining: b.net_balance }))
    .sort((a, b) => b.net_balance - a.net_balance);

  const debtors = balances
    .filter(b => b.net_balance < -0.01)
    .map(b => ({ ...b, remaining: Math.abs(b.net_balance) }))
    .sort((a, b) => Math.abs(b.net_balance) - Math.abs(a.net_balance));

  let ci = 0; // creditor index
  let di = 0; // debtor index

  while (ci < creditors.length && di < debtors.length) {
    const creditor = creditors[ci];
    const debtor = debtors[di];

    const amount = Math.min(creditor.remaining, debtor.remaining);

    if (amount > 0.01) {
      settlements.push({
        payer_id: debtor.user_id,
        payer: debtor.user,
        receiver_id: creditor.user_id,
        receiver: creditor.user,
        amount: parseFloat(amount.toFixed(2)),
      });
    }

    creditor.remaining -= amount;
    debtor.remaining -= amount;

    if (creditor.remaining < 0.01) ci++;
    if (debtor.remaining < 0.01) di++;
  }

  return settlements;
}

/**
 * Get settlement summary for a specific user
 */
export function getUserSettlements(
  userId: string,
  settlements: SettlementSuggestion[]
): {
  toReceive: SettlementSuggestion[];
  toPay: SettlementSuggestion[];
} {
  return {
    toReceive: settlements.filter(s => s.receiver_id === userId),
    toPay: settlements.filter(s => s.payer_id === userId),
  };
}
