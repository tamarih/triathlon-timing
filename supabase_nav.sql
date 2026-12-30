-- ============================================================
-- Family-navigation event (משימתון ניווט משפחות) — same Supabase project.
-- Run once in Supabase → SQL Editor. Safe to re-run (idempotent).
-- ============================================================

CREATE TABLE IF NOT EXISTS nav_settings (
  id                INT PRIMARY KEY DEFAULT 1,
  title             TEXT NOT NULL DEFAULT 'משימתון ניווט משפחות',
  event_date        DATE,
  location          TEXT NOT NULL DEFAULT 'יקנעם מושבה',
  intro             TEXT NOT NULL DEFAULT 'יוצאים למשימתון ניווט משפחתי! מגלים נקודות ציון, פותרים חידות ומבצעים משימות ברחבי המושבה — ואוספים נקודות. 🧭',
  whatsapp_link     TEXT NOT NULL DEFAULT 'https://chat.whatsapp.com/L89qA8nje075swn7Nofz9K',
  registration_open BOOLEAN NOT NULL DEFAULT true,
  updated_at        TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT nav_settings_singleton CHECK (id = 1)
);
INSERT INTO nav_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS nav_families (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  family_name  TEXT NOT NULL,
  contact_name TEXT,
  phone        TEXT,
  email        TEXT,
  adults       INT NOT NULL DEFAULT 0,
  kids         INT NOT NULL DEFAULT 0,
  notes        TEXT,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- Checkpoints (phase 2): name, hint, riddle, task, points (by distance)
CREATE TABLE IF NOT EXISTS nav_points (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name       TEXT NOT NULL,
  hint       TEXT,
  riddle     TEXT,
  task       TEXT,
  points     INT NOT NULL DEFAULT 10,
  sort       INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Which family completed which checkpoint, and the points earned (phase 2)
CREATE TABLE IF NOT EXISTS nav_scores (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  family_id  UUID REFERENCES nav_families(id) ON DELETE CASCADE,
  point_id   UUID REFERENCES nav_points(id) ON DELETE CASCADE,
  points     INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (family_id, point_id)
);

CREATE INDEX IF NOT EXISTS idx_nav_scores_family ON nav_scores(family_id);

ALTER TABLE nav_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE nav_families ENABLE ROW LEVEL SECURITY;
ALTER TABLE nav_points   ENABLE ROW LEVEL SECURITY;
ALTER TABLE nav_scores   ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['nav_settings','nav_families','nav_points','nav_scores']
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS "public read %1$s" ON %1$s;', t);
    EXECUTE format('CREATE POLICY "public read %1$s" ON %1$s FOR SELECT USING (true);', t);
    EXECUTE format('DROP POLICY IF EXISTS "public write %1$s" ON %1$s;', t);
    EXECUTE format('CREATE POLICY "public write %1$s" ON %1$s FOR ALL USING (true) WITH CHECK (true);', t);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON %1$s TO anon, authenticated;', t);
  END LOOP;
END $$;
