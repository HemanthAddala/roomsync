import type { CreateExpenseForm, ExpenseMember } from '@/types';

/**
 * Calculates expense member shares for all 3 split types
 */
export function calculateExpenseShares(
  form: CreateExpenseForm,
  allMemberIds: string[]
): { member_id: string; share_amount: number }[] {
  const { expense_type, amount } = form;

  switch (expense_type) {
    case 'equal': {
      const members = form.member_ids?.length ? form.member_ids : allMemberIds;
      const sharePerMember = Number((amount / members.length).toFixed(2));
      // Adjust for rounding: give extra cent to first member
      const totalFromEqual = sharePerMember * members.length;
      const remainder = parseFloat((amount - totalFromEqual).toFixed(2));

      return members.map((id, index) => ({
        member_id: id,
        share_amount: index === 0 ? sharePerMember + remainder : sharePerMember,
      }));
    }

    case 'custom': {
      const selectedMembers = form.selected_members || [];
      if (selectedMembers.length === 0) return [];
      const sharePerMember = Number((amount / selectedMembers.length).toFixed(2));
      const totalFromCustom = sharePerMember * selectedMembers.length;
      const remainder = parseFloat((amount - totalFromCustom).toFixed(2));

      return selectedMembers.map((id, index) => ({
        member_id: id,
        share_amount: index === 0 ? sharePerMember + remainder : sharePerMember,
      }));
    }

    case 'consumption': {
      const consumption = form.consumption || {};
      const totalQuantity = form.total_quantity || 0;
      if (totalQuantity === 0) return [];

      const costPerUnit = amount / totalQuantity;

      return Object.entries(consumption)
        .filter(([, qty]) => qty > 0)
        .map(([memberId, qty]) => ({
          member_id: memberId,
          share_amount: parseFloat((qty * costPerUnit).toFixed(2)),
        }));
    }

    default:
      return [];
  }
}

/**
 * Calculates cost per unit for consumption split
 */
export function calculateCostPerUnit(total_cost: number, total_quantity: number): number {
  if (total_quantity === 0) return 0;
  return total_cost / total_quantity;
}

/**
 * Calculates remaining quantity in consumption split
 */
export function calculateRemainingQuantity(
  total_quantity: number,
  consumption: Record<string, number>
): number {
  const assigned = Object.values(consumption).reduce((sum, qty) => sum + qty, 0);
  return Math.max(0, total_quantity - assigned);
}

/**
 * Validates if consumption split is complete (all quantity assigned)
 */
export function isConsumptionComplete(
  total_quantity: number,
  consumption: Record<string, number>
): boolean {
  return calculateRemainingQuantity(total_quantity, consumption) === 0;
}
