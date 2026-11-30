-- =============================================================================
-- 2026-11-30 — §6 Analíticas que se explican: eventos nuevos en learning_events
--   lab_time, terminal_opened, uchi_question (sin texto) y hint_shown.
--   · el CHECK de tipos acepta los cuatro nuevos;
--   · course_id puede ser nulo (una pregunta a Uchi fuera de un lab no tiene curso);
--   · índice por tipo y fecha para las consultas del panel por periodo.
-- Idempotente. No toca datos.
-- =============================================================================
ALTER TABLE learning_events DROP CONSTRAINT IF EXISTS learning_events_type_chk;
ALTER TABLE learning_events ADD CONSTRAINT learning_events_type_chk CHECK (event_type IN (
  'course_enrolled', 'course_abandoned', 'lab_time', 'terminal_opened', 'uchi_question', 'hint_shown'));
ALTER TABLE learning_events ALTER COLUMN course_id DROP NOT NULL;
CREATE INDEX IF NOT EXISTS idx_learning_events_type_time ON learning_events (event_type, created_at);
