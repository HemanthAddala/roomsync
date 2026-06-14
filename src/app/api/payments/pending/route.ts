import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

// GET /api/payments/pending — returns all unpaid shares for the current user
export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data, error } = await supabase
    .from('expense_payment_status')
    .select(`
      share_amount,
      is_paid,
      expense:expenses(
        id,
        title,
        room_id,
        paid_by,
        paid_by_user:users!expenses_paid_by_fkey(name, avatar)
      )
    `)
    .eq('member_id', user.id)
    .eq('is_paid', false)
    .neq('expense->>paid_by', user.id) // Don't show your own expenses
    .limit(10);

  if (error) {
    // Fallback query without the neq filter (some Supabase versions don't support json filter)
    const { data: fallback } = await supabase
      .from('expense_payment_status')
      .select(`share_amount, is_paid, expense:expenses(id, title, room_id, paid_by, paid_by_user:users!expenses_paid_by_fkey(name, avatar))`)
      .eq('member_id', user.id)
      .eq('is_paid', false)
      .limit(10);

    const filtered = (fallback || []).filter((item: any) => item.expense?.paid_by !== user.id);
    return NextResponse.json({ data: filtered });
  }

  return NextResponse.json({ data: data || [] });
}
