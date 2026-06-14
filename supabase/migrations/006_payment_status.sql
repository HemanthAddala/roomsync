-- 006_payment_status.sql
-- Per-member payment status tracking for expenses

-- ── 1. Create table if not exists ──
CREATE TABLE IF NOT EXISTS public.expense_payment_status (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  expense_id  UUID        NOT NULL REFERENCES public.expenses(id) ON DELETE CASCADE,
  member_id   UUID        NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  share_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  is_paid     BOOLEAN     NOT NULL DEFAULT FALSE,
  paid_at     TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(expense_id, member_id)
);

-- ── 2. Create indexes for speed and queries ──
CREATE INDEX IF NOT EXISTS idx_eps_expense  ON public.expense_payment_status(expense_id);
CREATE INDEX IF NOT EXISTS idx_eps_member   ON public.expense_payment_status(member_id);
CREATE INDEX IF NOT EXISTS idx_eps_unpaid   ON public.expense_payment_status(member_id, is_paid);

-- ── 3. Enable RLS on the table ──
ALTER TABLE public.expense_payment_status ENABLE ROW LEVEL SECURITY;

-- ── 4. RLS Policies ──
DROP POLICY IF EXISTS "room_members_read_payment_status" ON public.expense_payment_status;
CREATE POLICY "room_members_read_payment_status" ON public.expense_payment_status 
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.expenses e
    JOIN public.room_members rm ON rm.room_id = e.room_id
    WHERE e.id = expense_payment_status.expense_id
      AND rm.user_id = auth.uid()
      AND rm.status = 'active'
  )
);

DROP POLICY IF EXISTS "room_members_update_payment_status" ON public.expense_payment_status;
CREATE POLICY "room_members_update_payment_status" ON public.expense_payment_status 
FOR UPDATE USING (
  EXISTS (
    SELECT 1 FROM public.expenses e
    JOIN public.rooms r ON r.id = e.room_id
    JOIN public.room_members rm ON rm.room_id = e.room_id
    WHERE e.id = expense_payment_status.expense_id
      AND rm.user_id = auth.uid()
      AND rm.status = 'active'
      AND (e.paid_by = auth.uid() OR r.admin_id = auth.uid())
  )
);

DROP POLICY IF EXISTS "room_members_insert_payment_status" ON public.expense_payment_status;
CREATE POLICY "room_members_insert_payment_status" ON public.expense_payment_status 
FOR INSERT WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.expenses e
    JOIN public.room_members rm ON rm.room_id = e.room_id
    WHERE e.id = expense_payment_status.expense_id
      AND rm.user_id = auth.uid()
      AND rm.status = 'active'
  )
);

DROP POLICY IF EXISTS "room_members_delete_payment_status" ON public.expense_payment_status;
CREATE POLICY "room_members_delete_payment_status" ON public.expense_payment_status 
FOR DELETE USING (
  EXISTS (
    SELECT 1 FROM public.expenses e
    JOIN public.room_members rm ON rm.room_id = e.room_id
    WHERE e.id = expense_payment_status.expense_id
      AND rm.user_id = auth.uid()
      AND rm.status = 'active'
  )
);

-- ── 5. Add room_id to notifications if missing ──
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS room_id UUID REFERENCES public.rooms(id) ON DELETE CASCADE;

-- ── 6. Trigger Function to Keep Payment Statuses Synced with Members ──
CREATE OR REPLACE FUNCTION sync_payment_status_on_member_change()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  IF (TG_OP = 'INSERT') THEN
    INSERT INTO public.expense_payment_status (expense_id, member_id, share_amount, is_paid)
    VALUES (NEW.expense_id, NEW.member_id, COALESCE(NEW.share_amount, 0), FALSE)
    ON CONFLICT (expense_id, member_id) DO UPDATE
      SET share_amount = EXCLUDED.share_amount;
    RETURN NEW;
  ELSIF (TG_OP = 'UPDATE') THEN
    UPDATE public.expense_payment_status
    SET share_amount = COALESCE(NEW.share_amount, 0),
        updated_at = NOW()
    WHERE expense_id = NEW.expense_id AND member_id = NEW.member_id;
    RETURN NEW;
  ELSIF (TG_OP = 'DELETE') THEN
    DELETE FROM public.expense_payment_status
    WHERE expense_id = OLD.expense_id AND member_id = OLD.member_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_payment_status_on_member ON public.expense_members;
CREATE TRIGGER trg_payment_status_on_member
  AFTER INSERT OR UPDATE OR DELETE ON public.expense_members
  FOR EACH ROW EXECUTE FUNCTION sync_payment_status_on_member_change();

-- ── 7. Backfill existing members into payment_status ──
INSERT INTO public.expense_payment_status (expense_id, member_id, share_amount, is_paid)
SELECT expense_id, member_id, COALESCE(share_amount, 0), FALSE
FROM public.expense_members
ON CONFLICT (expense_id, member_id) DO NOTHING;

-- ── 8. For already settled expenses, mark payment status as PAID ──
UPDATE public.expense_payment_status eps
SET is_paid = TRUE, paid_at = e.updated_at
FROM public.expenses e
WHERE eps.expense_id = e.id AND e.settled = TRUE;
