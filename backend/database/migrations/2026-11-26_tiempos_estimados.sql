-- =============================================================================
-- Migración 2026-11-26 — Tiempos estimados realistas para todos los labs
--
-- Antes los labs decían 15–50 min, pero el texto se lee en 2–3 min. Un tiempo
-- inflado asusta antes de empezar. Fórmula (estimate_lab_minutes):
--   lectura del contenido + instrucciones de actividades a 150 palabras/min
--   + 0,75 min por pregunta de selección múltiple
--   + 3 min por actividad de terminal (abrir, ejecutar, copiar la salida)
--   redondeado hacia arriba, mínimo 5 min.
-- Para recalcular después de editar labs:
--   UPDATE laboratories SET estimated_minutes = estimate_lab_minutes(id);
-- Idempotente. Solo cambia laboratories.estimated_minutes.
-- =============================================================================

CREATE OR REPLACE FUNCTION estimate_lab_minutes(p_lab_id uuid)
RETURNS integer
LANGUAGE sql
STABLE
SET search_path = public, pg_temp
AS $$
  WITH counts AS (
    SELECT
      (SELECT COUNT(*) FROM regexp_split_to_table(btrim(l.content_markdown), '\s+') w WHERE w <> '') AS content_words,
      (SELECT COALESCE(SUM((
          SELECT COUNT(*) FROM regexp_split_to_table(btrim(qa.instructions_markdown), '\s+') w WHERE w <> '')), 0)
        FROM question_activities qa
        JOIN laboratory_questions q ON q.id = qa.question_id
        WHERE q.laboratory_id = l.id) AS instruction_words,
      (SELECT COUNT(*) FROM laboratory_questions q
        WHERE q.laboratory_id = l.id AND q.question_type = 'multiple_choice') AS mc_questions,
      (SELECT COUNT(*) FROM laboratory_questions q
        WHERE q.laboratory_id = l.id AND q.question_type = 'activity_response') AS terminal_activities
    FROM laboratories l
    WHERE l.id = p_lab_id
  )
  SELECT GREATEST(5, CEIL(
           (content_words + instruction_words) / 150.0
           + 0.75 * mc_questions
           + 3 * terminal_activities
         ))::int
  FROM counts
$$;

UPDATE laboratories
SET estimated_minutes = estimate_lab_minutes(id)
WHERE estimated_minutes IS DISTINCT FROM estimate_lab_minutes(id);
