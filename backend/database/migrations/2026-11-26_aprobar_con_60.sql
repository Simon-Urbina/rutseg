-- =============================================================================
-- Migración 2026-11-26 — Un lab solo se completa con nota >= 60 %
--
-- Antes, CUALQUIER envío del quiz (incluso con 0 %) marcaba el lab como
-- 'completed' y daba los puntos, aunque el frontend decía "Necesitas al menos
-- el 60% para completar el lab". Ahora un intento < 60 % lo deja 'in_progress'.
-- Lo que ya estaba completado NO se toca (nunca vuelve atrás).
-- El trigger de puntos (trg_award_laboratory_points) ya otorga los puntos solo
-- cuando el lab pasa a 'completed' por primera vez, así que no cambia.
-- =============================================================================

CREATE OR REPLACE FUNCTION trg_sync_user_laboratory_progress_from_submission()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  -- Nota mínima para aprobar (debe coincidir con Submission.PASSING_SCORE del backend).
  -- Un intento por debajo deja el lab 'in_progress': no lo completa ni da puntos.
  -- Lo que ya está 'completed' nunca vuelve atrás.
  v_passed BOOLEAN := NEW.score_percent >= 60;
BEGIN
  INSERT INTO user_laboratory_progress (
    user_id,
    laboratory_id,
    status,
    attempts_count,
    best_score_percent,
    last_score_percent,
    completed_at,
    last_submission_at,
    last_submission_id
  )
  VALUES (
    NEW.user_id,
    NEW.laboratory_id,
    CASE WHEN v_passed THEN 'completed' ELSE 'in_progress' END::laboratory_progress_status,
    1,
    NEW.score_percent,
    NEW.score_percent,
    CASE WHEN v_passed THEN NEW.submitted_at END,
    NEW.submitted_at,
    NEW.id
  )
  ON CONFLICT (user_id, laboratory_id)
  DO UPDATE SET
    status = CASE
      WHEN user_laboratory_progress.status = 'completed' OR v_passed THEN 'completed'
      ELSE 'in_progress'
    END::laboratory_progress_status,
    attempts_count = user_laboratory_progress.attempts_count + 1,
    best_score_percent = GREATEST(user_laboratory_progress.best_score_percent, NEW.score_percent),
    last_score_percent = NEW.score_percent,
    completed_at = COALESCE(user_laboratory_progress.completed_at, CASE WHEN v_passed THEN NEW.submitted_at END),
    last_submission_at = NEW.submitted_at,
    last_submission_id = NEW.id,
    updated_at = now();

  RETURN NEW;
END;
$$;
