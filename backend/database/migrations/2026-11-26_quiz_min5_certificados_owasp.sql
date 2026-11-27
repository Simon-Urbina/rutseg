-- =============================================================================
-- Migración 2026-11-26 — RutSeg
--   1) Quiz con MÍNIMO 5 preguntas (antes: exactamente 5). Máximo 20.
--   2) Certificados emitidos quedan guardados (tabla `certificates`), para que
--      agregar laboratorios o preguntas a un curso NO le quite el certificado a
--      quien ya lo tenía. Se rellena con todos los que hoy tienen el 100 %.
--   3) Versión del estándar visible por curso (p. ej. "OWASP Top 10:2025 · A01").
--
-- Idempotente: se puede ejecutar varias veces. Todo va en una transacción:
-- si algo falla, no se aplica nada.
-- Compatible con el backend anterior (5 sigue siendo válido), así que se puede
-- correr ANTES de desplegar el código nuevo.
-- =============================================================================
BEGIN;

-- ── 0. Foto del estado antes (para comparar al final) ───────────────────────
CREATE TEMP TABLE _antes ON COMMIT DROP AS
SELECT
  (SELECT COUNT(*) FROM user_laboratory_progress WHERE status = 'completed') AS labs_completados,
  (SELECT COALESCE(SUM(points), 0) FROM users)                              AS puntos_totales,
  (SELECT COUNT(*) FROM submissions)                                        AS submissions;

-- ── 1. Quiz: mínimo 5 preguntas ─────────────────────────────────────────────
DO $$
DECLARE c record;
BEGIN
  -- Quita los CHECK viejos (nombres autogenerados) que fijaban "= 5" / "1..5".
  FOR c IN
    SELECT conrelid::regclass AS tbl, conname
    FROM pg_constraint
    WHERE contype = 'c'
      AND (
        (conrelid = 'laboratories'::regclass
          AND pg_get_constraintdef(oid) ILIKE '%quiz_questions_required%'
          AND conname <> 'laboratories_quiz_questions_chk')
        OR (conrelid = 'laboratory_questions'::regclass
          AND pg_get_constraintdef(oid) ILIKE '%question_order%'
          AND conname <> 'laboratory_questions_order_chk')
        OR (conrelid = 'submissions'::regclass
          AND (pg_get_constraintdef(oid) ILIKE '%answered_questions_count%'
               OR pg_get_constraintdef(oid) ILIKE '%correct_answers_count%'
               OR pg_get_constraintdef(oid) ILIKE '%jsonb_array_length%')
          AND conname NOT IN ('submissions_answered_count_chk',
                              'submissions_correct_count_chk',
                              'submissions_answers_length_chk'))
      )
  LOOP
    EXECUTE format('ALTER TABLE %s DROP CONSTRAINT %I', c.tbl, c.conname);
  END LOOP;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'laboratories_quiz_questions_chk') THEN
    ALTER TABLE laboratories ADD CONSTRAINT laboratories_quiz_questions_chk
      CHECK (quiz_questions_required BETWEEN 5 AND 20);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'laboratory_questions_order_chk') THEN
    ALTER TABLE laboratory_questions ADD CONSTRAINT laboratory_questions_order_chk
      CHECK (question_order BETWEEN 1 AND 20);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'submissions_answered_count_chk') THEN
    ALTER TABLE submissions ADD CONSTRAINT submissions_answered_count_chk
      CHECK (answered_questions_count BETWEEN 5 AND 20);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'submissions_correct_count_chk') THEN
    ALTER TABLE submissions ADD CONSTRAINT submissions_correct_count_chk
      CHECK (correct_answers_count BETWEEN 0 AND answered_questions_count);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'submissions_answers_length_chk') THEN
    ALTER TABLE submissions ADD CONSTRAINT submissions_answers_length_chk
      CHECK (jsonb_array_length(answers) = answered_questions_count);
  END IF;
END $$;

-- ── 2. Certificados emitidos ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS certificates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  labs_count_at_issue INTEGER NOT NULL CHECK (labs_count_at_issue > 0),
  issued_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, course_id)
);
CREATE INDEX IF NOT EXISTS idx_certificates_user_id ON certificates(user_id);
-- Solo el backend (rol postgres) accede, igual que forum_comments.
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON TABLE certificates FROM anon, authenticated;
  END IF;
END $$;
ALTER TABLE certificates ENABLE ROW LEVEL SECURITY;

-- Relleno: todo usuario inscrito que HOY tiene el 100 % de los labs publicados
-- de un curso queda con su certificado guardado. issued_at = fecha en que
-- completó el último lab de ese curso.
INSERT INTO certificates (user_id, course_id, labs_count_at_issue, issued_at)
SELECT ce.user_id, ce.course_id, t.lab_count, d.last_completed_at
FROM course_enrollments ce
JOIN (
  SELECT cm.course_id, COUNT(DISTINCT l.id) AS lab_count
  FROM course_modules cm
  JOIN laboratories l ON l.module_id = cm.id AND l.is_published
  GROUP BY cm.course_id
) t ON t.course_id = ce.course_id
JOIN LATERAL (
  SELECT COUNT(DISTINCT ulp.laboratory_id) AS done, MAX(ulp.completed_at) AS last_completed_at
  FROM user_laboratory_progress ulp
  JOIN laboratories l ON l.id = ulp.laboratory_id AND l.is_published
  JOIN course_modules cm ON cm.id = l.module_id
  WHERE ulp.user_id = ce.user_id
    AND cm.course_id = ce.course_id
    AND ulp.status = 'completed'
) d ON TRUE
WHERE t.lab_count > 0 AND d.done = t.lab_count
ON CONFLICT (user_id, course_id) DO NOTHING;

-- ── 3. Versión del estándar por curso ───────────────────────────────────────
ALTER TABLE courses ADD COLUMN IF NOT EXISTS standard_reference VARCHAR(80);
ALTER TABLE courses ADD COLUMN IF NOT EXISTS content_reviewed_at DATE;

UPDATE courses SET standard_reference = v.ref
FROM (VALUES
  ('owasp-a01-control-acceso',            'OWASP Top 10:2025 · A01'),
  ('owasp-a02-configuracion',             'OWASP Top 10:2025 · A02'),
  ('owasp-a03-cadena-suministro',         'OWASP Top 10:2025 · A03'),
  ('owasp-a04-fallos-criptograficos',     'OWASP Top 10:2025 · A04'),
  ('owasp-a05-inyeccion',                 'OWASP Top 10:2025 · A05'),
  ('owasp-a06-diseno-inseguro',           'OWASP Top 10:2025 · A06'),
  ('owasp-a07-fallos-autenticacion',      'OWASP Top 10:2025 · A07'),
  ('owasp-a08-integridad-software',       'OWASP Top 10:2025 · A08'),
  ('owasp-a09-logging-alertas',           'OWASP Top 10:2025 · A09'),
  ('owasp-a10-condiciones-excepcionales', 'OWASP Top 10:2025 · A10')
) AS v(slug, ref)
WHERE courses.slug = v.slug AND courses.standard_reference IS DISTINCT FROM v.ref;

-- ── 4. Verificación: el progreso no cambió ──────────────────────────────────
DO $$
DECLARE a record; ahora_labs bigint; ahora_puntos bigint; ahora_subs bigint;
BEGIN
  SELECT * INTO a FROM _antes;
  SELECT COUNT(*) INTO ahora_labs FROM user_laboratory_progress WHERE status = 'completed';
  SELECT COALESCE(SUM(points), 0) INTO ahora_puntos FROM users;
  SELECT COUNT(*) INTO ahora_subs FROM submissions;
  IF ahora_labs <> a.labs_completados OR ahora_puntos <> a.puntos_totales OR ahora_subs <> a.submissions THEN
    RAISE EXCEPTION 'El progreso cambió durante la migración (labs % → %, puntos % → %, submissions % → %). Se revierte todo.',
      a.labs_completados, ahora_labs, a.puntos_totales, ahora_puntos, a.submissions, ahora_subs;
  END IF;
  RAISE NOTICE 'OK — labs completados: %, puntos totales: %, submissions: %, certificados guardados: %',
    ahora_labs, ahora_puntos, ahora_subs, (SELECT COUNT(*) FROM certificates);
END $$;

COMMIT;
