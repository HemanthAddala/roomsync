-- 005_improvements.sql
-- Add completed_at to tasks
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS completed_at timestamptz;

-- Add settled flag to expenses (for manual settlement tracking)
ALTER TABLE expenses ADD COLUMN IF NOT EXISTS settled boolean NOT NULL DEFAULT false;

-- Index for faster "pending" task queries
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(room_id, status);
CREATE INDEX IF NOT EXISTS idx_expenses_settled ON expenses(room_id, settled);
