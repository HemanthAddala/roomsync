-- ============================================================
-- RoomSync Migration 003: Functions & Triggers
-- Project: ephstkfzussjiqzktpym.supabase.co
--
-- Run this THIRD, after 002_policies.sql has succeeded.
-- Creates all PL/pgSQL functions and the triggers that call them.
-- Safe to re-run (uses CREATE OR REPLACE + DROP IF EXISTS).
-- ============================================================

-- ============================================================
-- FUNCTION: update_updated_at_column
-- Automatically keeps updated_at current on every UPDATE.
-- ============================================================
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Attach to every table that has an updated_at column.
-- Drop first so re-runs don't error on duplicate trigger names.

DROP TRIGGER IF EXISTS trg_users_updated_at         ON public.users;
DROP TRIGGER IF EXISTS trg_rooms_updated_at         ON public.rooms;
DROP TRIGGER IF EXISTS trg_expenses_updated_at      ON public.expenses;
DROP TRIGGER IF EXISTS trg_tasks_updated_at         ON public.tasks;
DROP TRIGGER IF EXISTS trg_join_requests_updated_at ON public.join_requests;

CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER trg_rooms_updated_at
  BEFORE UPDATE ON public.rooms
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER trg_expenses_updated_at
  BEFORE UPDATE ON public.expenses
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER trg_tasks_updated_at
  BEFORE UPDATE ON public.tasks
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER trg_join_requests_updated_at
  BEFORE UPDATE ON public.join_requests
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================
-- FUNCTION: public.handle_new_user
-- Fires after every INSERT into auth.users (i.e. every Google
-- OAuth sign-in or email signup). Creates the matching row in
-- public.users from the Google profile metadata.
--
-- SECURITY DEFINER means it runs as the DB owner, bypassing RLS,
-- so the INSERT into public.users always succeeds even though the
-- user's own RLS policy hasn't taken effect yet.
-- ============================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.users (id, name, email, avatar)
  VALUES (
    NEW.id,
    COALESCE(
      NEW.raw_user_meta_data->>'full_name',   -- Google: full name
      NEW.raw_user_meta_data->>'name',         -- fallback key
      split_part(NEW.email, '@', 1)            -- worst-case: username
    ),
    NEW.email,
    NEW.raw_user_meta_data->>'avatar_url'     -- Google profile picture
  )
  ON CONFLICT (id) DO UPDATE
    SET name       = EXCLUDED.name,
        avatar     = EXCLUDED.avatar,
        updated_at = NOW();

  RETURN NEW;
END;
$$;

-- Attach to auth.users AFTER INSERT.
-- This is the trigger that auto-provisions every new Google login.
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
