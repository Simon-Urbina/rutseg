-- =============================================================================
-- Migración 2026-11-26 — Analíticas de abandono (PENDIENTES §6)
--
-- Casi todo el embudo se calcula con lo que ya existe (inscripciones, envíos,
-- progreso, logs de actividades). Solo faltaban dos cosas:
--   1) user_laboratory_views — quién ABRIÓ cada lab y cuándo (un registro por
--      usuario/lab, con contador). Lo escribe el backend al servir el lab.
--   2) learning_events — inscripciones y abandonos. Hace falta porque al
--      abandonar un curso se BORRA la fila de course_enrollments y se perdía
--      el rastro de quién se fue y en qué punto.
-- Idempotente. Solo agrega tablas: no modifica datos existentes.
-- =============================================================================

CREATE TABLE IF NOT EXISTS user_laboratory_views (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  laboratory_id uuid NOT NULL REFERENCES laboratories(id) ON DELETE CASCADE,
  first_viewed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_viewed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  view_count INTEGER NOT NULL DEFAULT 1 CHECK (view_count > 0),
  PRIMARY KEY (user_id, laboratory_id)
);
CREATE INDEX IF NOT EXISTS idx_user_laboratory_views_lab ON user_laboratory_views(laboratory_id);

CREATE TABLE IF NOT EXISTS learning_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  event_type VARCHAR(30) NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT learning_events_type_chk CHECK (event_type IN ('course_enrolled', 'course_abandoned'))
);
CREATE INDEX IF NOT EXISTS idx_learning_events_course_type ON learning_events(course_id, event_type);
CREATE INDEX IF NOT EXISTS idx_learning_events_user ON learning_events(user_id);

-- Relleno: las inscripciones actuales quedan como evento 'course_enrolled'
-- (con su fecha real), para que el embudo histórico cuente desde ya.
INSERT INTO learning_events (user_id, course_id, event_type, created_at)
SELECT ce.user_id, ce.course_id, 'course_enrolled', ce.enrolled_at
FROM course_enrollments ce
WHERE NOT EXISTS (
  SELECT 1 FROM learning_events le
  WHERE le.user_id = ce.user_id AND le.course_id = ce.course_id AND le.event_type = 'course_enrolled'
);

-- Solo el backend (rol postgres) accede a estas tablas.
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON TABLE user_laboratory_views FROM anon, authenticated;
    REVOKE ALL ON TABLE learning_events FROM anon, authenticated;
  END IF;
END $$;
ALTER TABLE user_laboratory_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE learning_events ENABLE ROW LEVEL SECURITY;
