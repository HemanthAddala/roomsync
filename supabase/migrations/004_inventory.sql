-- ============================================================
-- RoomSync: Inventory Tracking System
-- Run this in your Supabase SQL Editor
-- ============================================================

-- 1. inventory_items: one row per tracked item (e.g. "Eggs bought 2024-06-13")
CREATE TABLE IF NOT EXISTS inventory_items (
  id              uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id         uuid        NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  name            text        NOT NULL,
  unit            text        NOT NULL DEFAULT 'unit',  -- 'egg','litre','kg','can','piece'
  total_purchased numeric     NOT NULL DEFAULT 0,
  total_consumed  numeric     NOT NULL DEFAULT 0,
  total_cost      numeric     NOT NULL DEFAULT 0,
  paid_by         uuid        NOT NULL REFERENCES users(id),
  notes           text,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

-- Computed helper view (cost_per_unit, remaining)
-- We don't use a GENERATED column to keep Postgres 12 compat
CREATE OR REPLACE VIEW inventory_items_view AS
SELECT
  i.*,
  CASE WHEN i.total_purchased = 0 THEN 0
       ELSE ROUND(i.total_cost / i.total_purchased, 2)
  END AS cost_per_unit,
  GREATEST(0, i.total_purchased - i.total_consumed) AS remaining
FROM inventory_items i;

-- 2. consumption_logs: daily records of who used how much
CREATE TABLE IF NOT EXISTS consumption_logs (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id     uuid        NOT NULL REFERENCES inventory_items(id) ON DELETE CASCADE,
  room_id     uuid        NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  member_id   uuid        NOT NULL REFERENCES users(id),
  quantity    numeric     NOT NULL CHECK (quantity > 0),
  logged_at   timestamptz NOT NULL DEFAULT now(),
  notes       text
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_inventory_items_room  ON inventory_items(room_id);
CREATE INDEX IF NOT EXISTS idx_consumption_logs_item ON consumption_logs(item_id);
CREATE INDEX IF NOT EXISTS idx_consumption_logs_room ON consumption_logs(room_id);

-- ============================================================
-- Row Level Security
-- ============================================================

ALTER TABLE inventory_items    ENABLE ROW LEVEL SECURITY;
ALTER TABLE consumption_logs   ENABLE ROW LEVEL SECURITY;

-- inventory_items: room members can read; any member can insert/update
CREATE POLICY "room_members_read_inventory" ON inventory_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM room_members
      WHERE room_members.room_id = inventory_items.room_id
        AND room_members.user_id = auth.uid()
        AND room_members.status = 'active'
    )
  );

CREATE POLICY "room_members_insert_inventory" ON inventory_items
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM room_members
      WHERE room_members.room_id = inventory_items.room_id
        AND room_members.user_id = auth.uid()
        AND room_members.status = 'active'
    )
  );

CREATE POLICY "room_members_update_inventory" ON inventory_items
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM room_members
      WHERE room_members.room_id = inventory_items.room_id
        AND room_members.user_id = auth.uid()
        AND room_members.status = 'active'
    )
  );

-- consumption_logs: same room members
CREATE POLICY "room_members_read_logs" ON consumption_logs
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM room_members
      WHERE room_members.room_id = consumption_logs.room_id
        AND room_members.user_id = auth.uid()
        AND room_members.status = 'active'
    )
  );

CREATE POLICY "room_members_insert_logs" ON consumption_logs
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM room_members
      WHERE room_members.room_id = consumption_logs.room_id
        AND room_members.user_id = auth.uid()
        AND room_members.status = 'active'
    )
  );

-- Grant access to the view
GRANT SELECT ON inventory_items_view TO anon, authenticated;

-- ============================================================
-- DONE — your Inventory tables are ready!
-- ============================================================
