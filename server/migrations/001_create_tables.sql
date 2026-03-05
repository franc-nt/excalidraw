-- Migration: Create tables for multi-drawing support
-- Run: psql -d your_database -f 001_create_tables.sql

BEGIN;

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  name TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Drawings table
CREATE TABLE IF NOT EXISTS drawings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT 'Sem título',
  elements JSONB NOT NULL DEFAULT '[]',
  app_state JSONB DEFAULT '{}',
  thumbnail TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Binary files (images embedded in drawings)
CREATE TABLE IF NOT EXISTS drawing_files (
  id TEXT NOT NULL,
  drawing_id UUID NOT NULL REFERENCES drawings(id) ON DELETE CASCADE,
  mime_type TEXT NOT NULL,
  data_url TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (id, drawing_id)
);

-- Index for fast user drawing lookups
CREATE INDEX IF NOT EXISTS idx_drawings_user ON drawings(user_id, updated_at DESC);

-- Auto-update updated_at on drawings
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_drawings_updated_at ON drawings;
CREATE TRIGGER trigger_drawings_updated_at
  BEFORE UPDATE ON drawings
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

COMMIT;
