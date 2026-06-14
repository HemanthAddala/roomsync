-- ============================================================
-- RoomSync Migration 002: Row Level Security & Policies
-- FIXED: Uses security definer function to eliminate all
-- possible infinite recursion in room_members policies.
-- ============================================================

-- ============================================================
-- SECURITY DEFINER HELPER FUNCTION
--
-- This function runs as the DB owner (bypasses RLS entirely).
-- Any policy that calls this function can safely read from
-- room_members without triggering room_members' own policies.
-- This is the standard Supabase pattern for avoiding recursion.
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_my_active_room_ids()
RETURNS SETOF uuid
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT room_id
  FROM   public.room_members
  WHERE  user_id = auth.uid()
  AND    status  = 'active';
$$;

-- ============================================================
-- RLS: public.users
-- ============================================================
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "users_select_own"       ON public.users;
DROP POLICY IF EXISTS "users_select_roommates" ON public.users;
DROP POLICY IF EXISTS "users_insert_own"       ON public.users;
DROP POLICY IF EXISTS "users_update_own"       ON public.users;

CREATE POLICY "users_select_own"
  ON public.users FOR SELECT
  USING (auth.uid() = id);

-- Uses get_my_active_room_ids() so the inner room_members read
-- bypasses RLS → zero recursion risk.
CREATE POLICY "users_select_roommates"
  ON public.users FOR SELECT
  USING (
    id IN (
      SELECT user_id
      FROM   public.room_members
      WHERE  room_id IN (SELECT public.get_my_active_room_ids())
    )
  );

CREATE POLICY "users_insert_own"
  ON public.users FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE POLICY "users_update_own"
  ON public.users FOR UPDATE
  USING (auth.uid() = id);

-- ============================================================
-- RLS: public.rooms
-- ============================================================
ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "rooms_select_members"  ON public.rooms;
DROP POLICY IF EXISTS "rooms_select_by_code"  ON public.rooms;
DROP POLICY IF EXISTS "rooms_insert_auth"     ON public.rooms;
DROP POLICY IF EXISTS "rooms_update_admin"    ON public.rooms;
DROP POLICY IF EXISTS "rooms_delete_admin"    ON public.rooms;

-- Uses get_my_active_room_ids() — no direct room_members read
-- inside this policy, so rooms ↔ room_members cannot cycle.
CREATE POLICY "rooms_select_members"
  ON public.rooms FOR SELECT
  USING (id IN (SELECT public.get_my_active_room_ids()));

CREATE POLICY "rooms_select_by_code"
  ON public.rooms FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "rooms_insert_auth"
  ON public.rooms FOR INSERT
  WITH CHECK (auth.uid() = admin_id);

CREATE POLICY "rooms_update_admin"
  ON public.rooms FOR UPDATE
  USING (auth.uid() = admin_id);

CREATE POLICY "rooms_delete_admin"
  ON public.rooms FOR DELETE
  USING (auth.uid() = admin_id);

-- ============================================================
-- RLS: public.room_members
--
-- ROOT FIX: every previous attempt still recursed because:
--   room_members policy → read rooms → rooms policy →
--   read room_members → room_members policy → ♾️
--
-- With get_my_active_room_ids() (SECURITY DEFINER):
--   room_members policy → call function → function reads
--   room_members with RLS BYPASSED → returns data → done ✅
-- ============================================================
ALTER TABLE public.room_members ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "room_members_select"       ON public.room_members;
DROP POLICY IF EXISTS "room_members_select_admin" ON public.room_members;
DROP POLICY IF EXISTS "room_members_admin_all"    ON public.room_members;
DROP POLICY IF EXISTS "room_members_insert"       ON public.room_members;
DROP POLICY IF EXISTS "room_members_update_admin" ON public.room_members;
DROP POLICY IF EXISTS "room_members_delete_admin" ON public.room_members;

-- All members of a room can see the full membership list.
-- get_my_active_room_ids() bypasses RLS → no recursion.
CREATE POLICY "room_members_select"
  ON public.room_members FOR SELECT
  USING (room_id IN (SELECT public.get_my_active_room_ids()));

CREATE POLICY "room_members_insert"
  ON public.room_members FOR INSERT
  WITH CHECK (true);

-- Admin update/delete go through rooms table only.
-- rooms table's own policy uses get_my_active_room_ids() → safe.
CREATE POLICY "room_members_update_admin"
  ON public.room_members FOR UPDATE
  USING (auth.uid() = (
    SELECT admin_id FROM public.rooms WHERE id = room_id
  ));

CREATE POLICY "room_members_delete_admin"
  ON public.room_members FOR DELETE
  USING (auth.uid() = (
    SELECT admin_id FROM public.rooms WHERE id = room_id
  ));

-- ============================================================
-- RLS: public.join_requests
-- ============================================================
ALTER TABLE public.join_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "join_requests_select_own"   ON public.join_requests;
DROP POLICY IF EXISTS "join_requests_select_admin" ON public.join_requests;
DROP POLICY IF EXISTS "join_requests_insert"       ON public.join_requests;
DROP POLICY IF EXISTS "join_requests_update_admin" ON public.join_requests;

CREATE POLICY "join_requests_select_own"
  ON public.join_requests FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "join_requests_select_admin"
  ON public.join_requests FOR SELECT
  USING (auth.uid() = (
    SELECT admin_id FROM public.rooms WHERE id = room_id
  ));

CREATE POLICY "join_requests_insert"
  ON public.join_requests FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "join_requests_update_admin"
  ON public.join_requests FOR UPDATE
  USING (auth.uid() = (
    SELECT admin_id FROM public.rooms WHERE id = room_id
  ));

-- ============================================================
-- RLS: public.expenses
-- ============================================================
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "expenses_select_members" ON public.expenses;
DROP POLICY IF EXISTS "expenses_insert_members" ON public.expenses;
DROP POLICY IF EXISTS "expenses_update_creator" ON public.expenses;
DROP POLICY IF EXISTS "expenses_delete_auth"    ON public.expenses;

CREATE POLICY "expenses_select_members"
  ON public.expenses FOR SELECT
  USING (room_id IN (SELECT public.get_my_active_room_ids()));

CREATE POLICY "expenses_insert_members"
  ON public.expenses FOR INSERT
  WITH CHECK (room_id IN (SELECT public.get_my_active_room_ids()));

CREATE POLICY "expenses_update_creator"
  ON public.expenses FOR UPDATE
  USING (paid_by = auth.uid());

CREATE POLICY "expenses_delete_auth"
  ON public.expenses FOR DELETE
  USING (
    paid_by = auth.uid()
    OR room_id IN (SELECT id FROM public.rooms WHERE admin_id = auth.uid())
  );

-- ============================================================
-- RLS: public.expense_members
-- ============================================================
ALTER TABLE public.expense_members ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "expense_members_select" ON public.expense_members;
DROP POLICY IF EXISTS "expense_members_insert" ON public.expense_members;

CREATE POLICY "expense_members_select"
  ON public.expense_members FOR SELECT
  USING (
    expense_id IN (
      SELECT id FROM public.expenses
      WHERE  room_id IN (SELECT public.get_my_active_room_ids())
    )
  );

CREATE POLICY "expense_members_insert"
  ON public.expense_members FOR INSERT
  WITH CHECK (true);

-- ============================================================
-- RLS: public.consumption_items
-- ============================================================
ALTER TABLE public.consumption_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "consumption_items_select" ON public.consumption_items;
DROP POLICY IF EXISTS "consumption_items_insert" ON public.consumption_items;

CREATE POLICY "consumption_items_select"
  ON public.consumption_items FOR SELECT
  USING (
    expense_id IN (
      SELECT id FROM public.expenses
      WHERE  room_id IN (SELECT public.get_my_active_room_ids())
    )
  );

CREATE POLICY "consumption_items_insert"
  ON public.consumption_items FOR INSERT
  WITH CHECK (true);

-- ============================================================
-- RLS: public.consumption_records
-- ============================================================
ALTER TABLE public.consumption_records ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "consumption_records_select" ON public.consumption_records;
DROP POLICY IF EXISTS "consumption_records_insert" ON public.consumption_records;

CREATE POLICY "consumption_records_select"
  ON public.consumption_records FOR SELECT
  USING (
    consumption_item_id IN (
      SELECT ci.id
      FROM   public.consumption_items ci
      JOIN   public.expenses e ON e.id = ci.expense_id
      WHERE  e.room_id IN (SELECT public.get_my_active_room_ids())
    )
  );

CREATE POLICY "consumption_records_insert"
  ON public.consumption_records FOR INSERT
  WITH CHECK (true);

-- ============================================================
-- RLS: public.tasks
-- ============================================================
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "tasks_select_members" ON public.tasks;
DROP POLICY IF EXISTS "tasks_insert_members" ON public.tasks;
DROP POLICY IF EXISTS "tasks_update_members" ON public.tasks;
DROP POLICY IF EXISTS "tasks_delete_auth"    ON public.tasks;

CREATE POLICY "tasks_select_members"
  ON public.tasks FOR SELECT
  USING (room_id IN (SELECT public.get_my_active_room_ids()));

CREATE POLICY "tasks_insert_members"
  ON public.tasks FOR INSERT
  WITH CHECK (room_id IN (SELECT public.get_my_active_room_ids()));

CREATE POLICY "tasks_update_members"
  ON public.tasks FOR UPDATE
  USING (room_id IN (SELECT public.get_my_active_room_ids()));

CREATE POLICY "tasks_delete_auth"
  ON public.tasks FOR DELETE
  USING (
    created_by = auth.uid()
    OR room_id IN (SELECT id FROM public.rooms WHERE admin_id = auth.uid())
  );

-- ============================================================
-- RLS: public.task_members
-- ============================================================
ALTER TABLE public.task_members ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "task_members_select" ON public.task_members;
DROP POLICY IF EXISTS "task_members_insert" ON public.task_members;
DROP POLICY IF EXISTS "task_members_delete" ON public.task_members;

CREATE POLICY "task_members_select"
  ON public.task_members FOR SELECT
  USING (
    task_id IN (
      SELECT id FROM public.tasks
      WHERE  room_id IN (SELECT public.get_my_active_room_ids())
    )
  );

CREATE POLICY "task_members_insert"
  ON public.task_members FOR INSERT
  WITH CHECK (true);

CREATE POLICY "task_members_delete"
  ON public.task_members FOR DELETE
  USING (true);

-- ============================================================
-- RLS: public.settlements
-- ============================================================
ALTER TABLE public.settlements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "settlements_select" ON public.settlements;
DROP POLICY IF EXISTS "settlements_insert" ON public.settlements;
DROP POLICY IF EXISTS "settlements_update" ON public.settlements;

CREATE POLICY "settlements_select"
  ON public.settlements FOR SELECT
  USING (room_id IN (SELECT public.get_my_active_room_ids()));

CREATE POLICY "settlements_insert"
  ON public.settlements FOR INSERT
  WITH CHECK (room_id IN (SELECT public.get_my_active_room_ids()));

CREATE POLICY "settlements_update"
  ON public.settlements FOR UPDATE
  USING (payer_id = auth.uid() OR receiver_id = auth.uid());

-- ============================================================
-- RLS: public.notifications
-- ============================================================
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "notifications_select" ON public.notifications;
DROP POLICY IF EXISTS "notifications_insert" ON public.notifications;
DROP POLICY IF EXISTS "notifications_update" ON public.notifications;

CREATE POLICY "notifications_select"
  ON public.notifications FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "notifications_insert"
  ON public.notifications FOR INSERT
  WITH CHECK (true);

CREATE POLICY "notifications_update"
  ON public.notifications FOR UPDATE
  USING (user_id = auth.uid());
