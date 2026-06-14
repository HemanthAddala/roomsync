-- ============================================================
-- RoomSync Migration 001: Tables, Foreign Keys, Indexes
-- Project: ephstkfzussjiqzktpym.supabase.co
--
-- Run this FIRST in Supabase SQL Editor.
-- Creates all tables and indexes only.
-- No RLS, no policies, no triggers in this file.
-- ============================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- TABLE: public.users
-- Linked to auth.users. Row is auto-created by trigger in 003.
-- ============================================================
CREATE TABLE IF NOT EXISTS public.users (
  id          UUID        PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name        TEXT        NOT NULL,
  email       TEXT        UNIQUE NOT NULL,
  avatar      TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- TABLE: public.rooms
-- ============================================================
CREATE TABLE IF NOT EXISTS public.rooms (
  id          UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  name        TEXT        NOT NULL,
  description TEXT,
  room_code   TEXT        UNIQUE NOT NULL,
  max_members INTEGER     NOT NULL DEFAULT 10,
  admin_id    UUID        NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- TABLE: public.room_members
-- ============================================================
CREATE TABLE IF NOT EXISTS public.room_members (
  id        UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  room_id   UUID        NOT NULL REFERENCES public.rooms(id)   ON DELETE CASCADE,
  user_id   UUID        NOT NULL REFERENCES public.users(id)   ON DELETE CASCADE,
  status    TEXT        NOT NULL DEFAULT 'active'
              CHECK (status IN ('active', 'removed')),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (room_id, user_id)
);

-- ============================================================
-- TABLE: public.join_requests
-- ============================================================
CREATE TABLE IF NOT EXISTS public.join_requests (
  id         UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  room_id    UUID        NOT NULL REFERENCES public.rooms(id)  ON DELETE CASCADE,
  user_id    UUID        NOT NULL REFERENCES public.users(id)  ON DELETE CASCADE,
  status     TEXT        NOT NULL DEFAULT 'pending'
               CHECK (status IN ('pending', 'accepted', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (room_id, user_id)
);

-- ============================================================
-- TABLE: public.expenses
-- ============================================================
CREATE TABLE IF NOT EXISTS public.expenses (
  id           UUID           PRIMARY KEY DEFAULT uuid_generate_v4(),
  room_id      UUID           NOT NULL REFERENCES public.rooms(id)  ON DELETE CASCADE,
  title        TEXT           NOT NULL,
  category     TEXT           NOT NULL DEFAULT 'other',
  amount       DECIMAL(12, 2) NOT NULL,
  expense_type TEXT           NOT NULL DEFAULT 'equal'
                 CHECK (expense_type IN ('equal', 'consumption', 'custom')),
  paid_by      UUID           NOT NULL REFERENCES public.users(id),
  notes        TEXT,
  created_at   TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

-- ============================================================
-- TABLE: public.expense_members
-- ============================================================
CREATE TABLE IF NOT EXISTS public.expense_members (
  id           UUID           PRIMARY KEY DEFAULT uuid_generate_v4(),
  expense_id   UUID           NOT NULL REFERENCES public.expenses(id)  ON DELETE CASCADE,
  member_id    UUID           NOT NULL REFERENCES public.users(id)      ON DELETE CASCADE,
  share_amount DECIMAL(12, 2) NOT NULL DEFAULT 0,
  UNIQUE (expense_id, member_id)
);

-- ============================================================
-- TABLE: public.consumption_items
-- ============================================================
CREATE TABLE IF NOT EXISTS public.consumption_items (
  id              UUID           PRIMARY KEY DEFAULT uuid_generate_v4(),
  expense_id      UUID           NOT NULL REFERENCES public.expenses(id) ON DELETE CASCADE,
  total_quantity  DECIMAL(10, 2) NOT NULL,
  total_cost      DECIMAL(12, 2) NOT NULL,
  UNIQUE (expense_id)
);

-- ============================================================
-- TABLE: public.consumption_records
-- ============================================================
CREATE TABLE IF NOT EXISTS public.consumption_records (
  id                   UUID           PRIMARY KEY DEFAULT uuid_generate_v4(),
  consumption_item_id  UUID           NOT NULL REFERENCES public.consumption_items(id) ON DELETE CASCADE,
  member_id            UUID           NOT NULL REFERENCES public.users(id)             ON DELETE CASCADE,
  quantity_consumed    DECIMAL(10, 2) NOT NULL DEFAULT 0,
  UNIQUE (consumption_item_id, member_id)
);

-- ============================================================
-- TABLE: public.tasks
-- ============================================================
CREATE TABLE IF NOT EXISTS public.tasks (
  id         UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  room_id    UUID        NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  title      TEXT        NOT NULL,
  status     TEXT        NOT NULL DEFAULT 'pending'
               CHECK (status IN ('pending', 'in_progress', 'completed')),
  due_date   DATE,
  notes      TEXT,
  created_by UUID        REFERENCES public.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- TABLE: public.task_members
-- ============================================================
CREATE TABLE IF NOT EXISTS public.task_members (
  id        UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  task_id   UUID NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
  member_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  UNIQUE (task_id, member_id)
);

-- ============================================================
-- TABLE: public.settlements
-- ============================================================
CREATE TABLE IF NOT EXISTS public.settlements (
  id          UUID           PRIMARY KEY DEFAULT uuid_generate_v4(),
  room_id     UUID           NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  payer_id    UUID           NOT NULL REFERENCES public.users(id),
  receiver_id UUID           NOT NULL REFERENCES public.users(id),
  amount      DECIMAL(12, 2) NOT NULL,
  status      TEXT           NOT NULL DEFAULT 'pending'
                CHECK (status IN ('pending', 'completed')),
  created_at  TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
  settled_at  TIMESTAMPTZ
);

-- ============================================================
-- TABLE: public.notifications
-- ============================================================
CREATE TABLE IF NOT EXISTS public.notifications (
  id         UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id    UUID        NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  type       TEXT        NOT NULL,
  title      TEXT        NOT NULL,
  message    TEXT        NOT NULL,
  read       BOOLEAN     NOT NULL DEFAULT FALSE,
  metadata   JSONB       NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- INDEXES
-- Created after all tables exist so every referenced column is valid.
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_room_members_room_id         ON public.room_members(room_id);
CREATE INDEX IF NOT EXISTS idx_room_members_user_id         ON public.room_members(user_id);
CREATE INDEX IF NOT EXISTS idx_expenses_room_id             ON public.expenses(room_id);
CREATE INDEX IF NOT EXISTS idx_expenses_paid_by             ON public.expenses(paid_by);
CREATE INDEX IF NOT EXISTS idx_expense_members_expense_id   ON public.expense_members(expense_id);
CREATE INDEX IF NOT EXISTS idx_expense_members_member_id    ON public.expense_members(member_id);
CREATE INDEX IF NOT EXISTS idx_consumption_records_item_id  ON public.consumption_records(consumption_item_id);
CREATE INDEX IF NOT EXISTS idx_tasks_room_id                ON public.tasks(room_id);
CREATE INDEX IF NOT EXISTS idx_task_members_task_id         ON public.task_members(task_id);
CREATE INDEX IF NOT EXISTS idx_settlements_room_id          ON public.settlements(room_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id        ON public.notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_join_requests_room_id        ON public.join_requests(room_id);
CREATE INDEX IF NOT EXISTS idx_rooms_room_code              ON public.rooms(room_code);
