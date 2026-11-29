-- =============================================================================
-- 2026-11-28 — §10 Crecimiento: reto del día, test de perfil y correos de recordatorio
--
--   1) daily_challenge_answers: una respuesta por persona y día (hora de Colombia) a
--      una pregunta de opción múltiple de sus cursos. La base decide si acertó y el
--      XP (20 si acierta, 5 si no) y lo suma con add_daily_xp(): racha, liga y logros.
--   2) user_profile_survey: las 3 preguntas de perfil al registrarse (o "saltar").
--      Se analizan agregadas en /admin/analytics.
--   3) users.email_reminders y email_log: correos de "racha en peligro" y resumen
--      semanal, con baja en un clic y sin repetir el mismo correo.
--   Tablas con RLS activo y sin políticas, como las demás: solo el backend las usa.
-- Idempotente.
-- =============================================================================
BEGIN;

-- ── 1. Reto del día ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS daily_challenge_answers (
  user_id            uuid        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day                date        NOT NULL,
  question_id        uuid        NOT NULL REFERENCES laboratory_questions(id) ON DELETE CASCADE,
  selected_option_id uuid        REFERENCES laboratory_question_options(id) ON DELETE SET NULL,
  is_correct         boolean     NOT NULL DEFAULT FALSE,
  xp                 integer     NOT NULL DEFAULT 0,
  answered_at        timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, day)
);
ALTER TABLE daily_challenge_answers ENABLE ROW LEVEL SECURITY;

-- La base calcula si acertó y el XP: el backend solo manda la opción elegida
CREATE OR REPLACE FUNCTION trg_daily_challenge_check()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE v_ok boolean;
BEGIN
  SELECT o.is_correct INTO v_ok FROM laboratory_question_options o
  WHERE o.id = NEW.selected_option_id AND o.question_id = NEW.question_id;
  IF v_ok IS NULL THEN
    RAISE EXCEPTION 'La opción no pertenece a la pregunta del reto';
  END IF;
  NEW.day := rutseg_day(NEW.answered_at);
  NEW.is_correct := v_ok;
  NEW.xp := CASE WHEN v_ok THEN 20 ELSE 5 END;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS daily_challenge_check_trg ON daily_challenge_answers;
CREATE TRIGGER daily_challenge_check_trg
BEFORE INSERT ON daily_challenge_answers
FOR EACH ROW EXECUTE FUNCTION trg_daily_challenge_check();

CREATE OR REPLACE FUNCTION trg_daily_xp_from_challenge()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  PERFORM add_daily_xp(NEW.user_id, NEW.answered_at, NEW.xp, 0, 0, 0);
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS daily_challenge_xp_trg ON daily_challenge_answers;
CREATE TRIGGER daily_challenge_xp_trg
AFTER INSERT ON daily_challenge_answers
FOR EACH ROW EXECUTE FUNCTION trg_daily_xp_from_challenge();

-- ── 2. Test de perfil ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS user_profile_survey (
  user_id     uuid        PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  studies     varchar(24) CHECK (studies IN ('sistemas', 'otra_ingenieria', 'otra_carrera', 'colegio_autodidacta')),
  interest    varchar(24) CHECK (interest IN ('atacar', 'defender', 'programar', 'no_se')),
  level       varchar(24) CHECK (level IN ('nada', 'basico', 'avanzado')),
  skipped     boolean     NOT NULL DEFAULT FALSE,
  answered_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE user_profile_survey ENABLE ROW LEVEL SECURITY;

-- ── 3. Correos de recordatorio ──────────────────────────────────────────────
ALTER TABLE users ADD COLUMN IF NOT EXISTS email_reminders boolean NOT NULL DEFAULT TRUE;

CREATE TABLE IF NOT EXISTS email_log (
  user_id uuid        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind    varchar(30) NOT NULL CHECK (kind IN ('racha', 'semanal')),
  ref     varchar(20) NOT NULL,   -- el día (racha) o el lunes de la semana (semanal)
  sent_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, kind, ref)
);
ALTER TABLE email_log ENABLE ROW LEVEL SECURITY;

COMMIT;
