-- =============================================
-- Daycare Schedule Manager — Supabase Schema
-- =============================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- -----------------------------------------------
-- USERS
-- -----------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id          UUID        PRIMARY KEY,   -- matches Supabase auth.users.id
  name        TEXT        NOT NULL,
  email       TEXT        NOT NULL,
  role        TEXT        NOT NULL DEFAULT '助理'
                          CHECK (role IN ('Daycare老师', '教书老师', '助理', '助教', 'Admin')),
  pal         INTEGER     NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------
-- SCHEDULES
-- -----------------------------------------------
CREATE TABLE IF NOT EXISTS schedules (
  id            TEXT        PRIMARY KEY,   -- e.g. "HM_Mon_Block_A_0"
  day           TEXT        NOT NULL CHECK (day IN ('Mon', 'Tue', 'Wed', 'Thu', 'Fri')),
  "slotIndex"   INTEGER     NOT NULL,
  location      TEXT        NOT NULL CHECK (location IN ('HM', 'PU')),
  block         TEXT        NOT NULL,
  "staffIds"    TEXT[]      NOT NULL DEFAULT '{}',
  "studentCount" INTEGER    NOT NULL DEFAULT 0,
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------
-- LOGS
-- -----------------------------------------------
CREATE TABLE IF NOT EXISTS logs (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  timestamp   TEXT        NOT NULL,
  "userId"    UUID        NOT NULL,
  "userName"  TEXT        NOT NULL,
  action      TEXT        NOT NULL,
  details     TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================
-- ROW LEVEL SECURITY
-- =============================================
ALTER TABLE users     ENABLE ROW LEVEL SECURITY;
ALTER TABLE schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE logs      ENABLE ROW LEVEL SECURITY;

-- Helper: check if current user is Admin
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN LANGUAGE sql SECURITY DEFINER AS $$
  SELECT EXISTS (
    SELECT 1 FROM users
    WHERE id = auth.uid() AND role = 'Admin'
  )
  OR (
    (SELECT email FROM auth.users WHERE id = auth.uid()) = 'mrgoh09@gmail.com'
  );
$$;

-- -----------------------------------------------
-- USERS policies
-- -----------------------------------------------
CREATE POLICY "users: authenticated can read"
  ON users FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "users: own row or admin can insert"
  ON users FOR INSERT
  WITH CHECK (auth.uid() = id OR is_admin());

CREATE POLICY "users: own row or admin can update"
  ON users FOR UPDATE
  USING (auth.uid() = id OR is_admin());

CREATE POLICY "users: admin can delete"
  ON users FOR DELETE
  USING (is_admin());

-- -----------------------------------------------
-- SCHEDULES policies
-- -----------------------------------------------
CREATE POLICY "schedules: authenticated can read"
  ON schedules FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "schedules: admin can insert"
  ON schedules FOR INSERT
  WITH CHECK (is_admin());

CREATE POLICY "schedules: admin can update"
  ON schedules FOR UPDATE
  USING (is_admin());

CREATE POLICY "schedules: admin can delete"
  ON schedules FOR DELETE
  USING (is_admin());

-- -----------------------------------------------
-- LOGS policies
-- -----------------------------------------------
CREATE POLICY "logs: admin can read"
  ON logs FOR SELECT
  USING (is_admin());

CREATE POLICY "logs: authenticated can insert"
  ON logs FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

-- =============================================
-- REALTIME (enable for all three tables)
-- =============================================
ALTER PUBLICATION supabase_realtime ADD TABLE users;
ALTER PUBLICATION supabase_realtime ADD TABLE schedules;
ALTER PUBLICATION supabase_realtime ADD TABLE logs;
