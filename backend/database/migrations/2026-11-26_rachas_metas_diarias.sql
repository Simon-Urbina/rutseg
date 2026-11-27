-- =============================================================================
-- Migración 2026-11-26 — Rachas y metas diarias (PENDIENTES §2)
--
-- XP diario (solo para rachas y metas; los PUNTOS del ranking no cambian):
--   +10  primer envío del quiz de un lab en el día
--   +10  actividad de terminal lograda
--   +30  lab completado (nota >= 60 %) por primera vez
-- El día se cuenta en hora de Colombia (America/Bogota).
-- Racha = días seguidos con al menos 1 XP. Meta diaria = 20, 50 o 100 XP (elige el usuario).
-- Idempotente. Rellena el historial con la actividad que ya existía.
-- =============================================================================

ALTER TABLE users ADD COLUMN IF NOT EXISTS daily_goal_xp SMALLINT NOT NULL DEFAULT 50;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'users_daily_goal_chk') THEN
    ALTER TABLE users ADD CONSTRAINT users_daily_goal_chk CHECK (daily_goal_xp IN (20, 50, 100));
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS user_daily_activity (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day DATE NOT NULL,
  xp INTEGER NOT NULL DEFAULT 0 CHECK (xp >= 0),
  quizzes INTEGER NOT NULL DEFAULT 0 CHECK (quizzes >= 0),
  activities INTEGER NOT NULL DEFAULT 0 CHECK (activities >= 0),
  labs_completed INTEGER NOT NULL DEFAULT 0 CHECK (labs_completed >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, day)
);

-- Día "de RutSeg" de un instante (hora de Colombia)
CREATE OR REPLACE FUNCTION rutseg_day(p_at TIMESTAMPTZ)
RETURNS DATE
LANGUAGE sql
STABLE
SET search_path = public, pg_temp
AS $$ SELECT (p_at AT TIME ZONE 'America/Bogota')::date $$;

CREATE OR REPLACE FUNCTION add_daily_xp(
  p_user uuid, p_at TIMESTAMPTZ, p_xp INTEGER, p_quizzes INTEGER, p_activities INTEGER, p_labs INTEGER
)
RETURNS void
LANGUAGE sql
SET search_path = public, pg_temp
AS $$
  INSERT INTO user_daily_activity (user_id, day, xp, quizzes, activities, labs_completed)
  VALUES (p_user, rutseg_day(p_at), p_xp, p_quizzes, p_activities, p_labs)
  ON CONFLICT (user_id, day) DO UPDATE SET
    xp = user_daily_activity.xp + EXCLUDED.xp,
    quizzes = user_daily_activity.quizzes + EXCLUDED.quizzes,
    activities = user_daily_activity.activities + EXCLUDED.activities,
    labs_completed = user_daily_activity.labs_completed + EXCLUDED.labs_completed,
    updated_at = now();
$$;

-- Quiz enviado: +10 XP solo el primer envío de ese lab en el día (evita farmear reintentos)
CREATE OR REPLACE FUNCTION trg_daily_xp_from_submission()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  v_first BOOLEAN;
BEGIN
  SELECT NOT EXISTS (
    SELECT 1 FROM submissions s
    WHERE s.user_id = NEW.user_id AND s.laboratory_id = NEW.laboratory_id
      AND rutseg_day(s.submitted_at) = rutseg_day(NEW.submitted_at)
      AND (s.submitted_at, s.id) < (NEW.submitted_at, NEW.id)
  ) INTO v_first;
  PERFORM add_daily_xp(NEW.user_id, NEW.submitted_at, CASE WHEN v_first THEN 10 ELSE 0 END, 1, 0, 0);
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS submissions_daily_xp_trg ON submissions;
CREATE TRIGGER submissions_daily_xp_trg
AFTER INSERT ON submissions
FOR EACH ROW EXECUTE FUNCTION trg_daily_xp_from_submission();

-- Actividad de terminal lograda: +10 XP
CREATE OR REPLACE FUNCTION trg_daily_xp_from_activity()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.is_correct THEN
    PERFORM add_daily_xp(NEW.user_id, NEW.created_at, 10, 0, 1, 0);
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS activity_action_logs_daily_xp_trg ON activity_action_logs;
CREATE TRIGGER activity_action_logs_daily_xp_trg
AFTER INSERT ON activity_action_logs
FOR EACH ROW EXECUTE FUNCTION trg_daily_xp_from_activity();

-- Lab completado por primera vez: +30 XP
CREATE OR REPLACE FUNCTION trg_daily_xp_from_lab_completion()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.status = 'completed' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'completed') THEN
    PERFORM add_daily_xp(NEW.user_id, COALESCE(NEW.completed_at, now()), 30, 0, 0, 1);
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS user_laboratory_progress_daily_xp_trg ON user_laboratory_progress;
CREATE TRIGGER user_laboratory_progress_daily_xp_trg
AFTER INSERT OR UPDATE OF status ON user_laboratory_progress
FOR EACH ROW EXECUTE FUNCTION trg_daily_xp_from_lab_completion();

-- Racha actual y récord (islas de días consecutivos con XP > 0)
CREATE OR REPLACE FUNCTION user_streak(p_user uuid)
RETURNS TABLE (current_streak INTEGER, longest_streak INTEGER, active_today BOOLEAN)
LANGUAGE sql
STABLE
SET search_path = public, pg_temp
AS $$
  WITH days AS (
    SELECT day, day - (ROW_NUMBER() OVER (ORDER BY day))::int AS grp
    FROM user_daily_activity
    WHERE user_id = p_user AND xp > 0
  ),
  islands AS (
    SELECT MIN(day) AS start_day, MAX(day) AS end_day, COUNT(*)::int AS len
    FROM days GROUP BY grp
  )
  SELECT
    COALESCE((SELECT len FROM islands WHERE end_day >= rutseg_day(now()) - 1 ORDER BY end_day DESC LIMIT 1), 0),
    COALESCE((SELECT MAX(len) FROM islands), 0),
    EXISTS (SELECT 1 FROM user_daily_activity WHERE user_id = p_user AND day = rutseg_day(now()) AND xp > 0)
$$;

-- Relleno con la actividad que ya existía (solo si la tabla está vacía)
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM user_daily_activity) THEN
    INSERT INTO user_daily_activity (user_id, day, xp, quizzes, activities, labs_completed)
    SELECT user_id, day, SUM(xp)::int, SUM(q)::int, SUM(a)::int, SUM(l)::int
    FROM (
      -- quizzes: 10 XP por (usuario, lab, día) + todos los envíos cuentan como quiz
      SELECT user_id, rutseg_day(submitted_at) AS day,
             CASE WHEN ROW_NUMBER() OVER (PARTITION BY user_id, laboratory_id, rutseg_day(submitted_at) ORDER BY submitted_at) = 1 THEN 10 ELSE 0 END AS xp,
             1 AS q, 0 AS a, 0 AS l
      FROM submissions
      UNION ALL
      SELECT user_id, rutseg_day(created_at), 10, 0, 1, 0 FROM activity_action_logs WHERE is_correct
      UNION ALL
      SELECT user_id, rutseg_day(completed_at), 30, 0, 0, 1 FROM user_laboratory_progress
      WHERE status = 'completed' AND completed_at IS NOT NULL
    ) t
    GROUP BY user_id, day;
  END IF;
END $$;

-- Solo el backend (rol postgres) accede a esta tabla
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON TABLE user_daily_activity FROM anon, authenticated;
  END IF;
END $$;
ALTER TABLE user_daily_activity ENABLE ROW LEVEL SECURITY;
