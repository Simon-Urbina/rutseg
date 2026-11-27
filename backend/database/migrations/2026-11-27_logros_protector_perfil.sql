-- =============================================================================
-- 2026-11-27 — Insignias de logros, protector de racha y perfil público
--
--   1) Insignias de logros (además de las de La Ruta): primer laboratorio, meta
--      cumplida, rachas de 7 / 30 / 100 días, primer curso completo y OWASP
--      Top 10 completo. Se otorgan en la BD con award_achievements(), que corre
--      cada vez que el usuario gana XP. Se rellenan para todos los usuarios.
--   2) Protector de racha: se gana 1 cada vez que la racha llega a un múltiplo
--      de 7 días (máximo 2 guardados). Si faltas un día (o dos, con dos
--      protectores), al volver a practicar el protector cubre esos días y la
--      racha sigue. Los días cubiertos quedan con protected = TRUE.
--   3) Certificados: award_achievements() también guarda el certificado de
--      todo curso que llegue al 100 % (antes solo se guardaba al descargarlo).
--   4) Perfil público con interruptor de privacidad: users.profile_public.
--
-- Idempotente. No cambia puntos, progreso ni XP. Todo en una transacción.
-- =============================================================================
BEGIN;

CREATE TEMP TABLE _antes ON COMMIT DROP AS
SELECT
  (SELECT COUNT(*) FROM user_laboratory_progress WHERE status = 'completed') AS labs_completados,
  (SELECT COALESCE(SUM(points), 0) FROM users)                              AS puntos_totales,
  (SELECT COALESCE(SUM(xp), 0) FROM user_daily_activity)                    AS xp_total;

-- ── 1. Columnas nuevas ──────────────────────────────────────────────────────
ALTER TABLE badges ADD COLUMN IF NOT EXISTS category VARCHAR(10) NOT NULL DEFAULT 'liga';
ALTER TABLE badges DROP CONSTRAINT IF EXISTS badges_category_chk;
ALTER TABLE badges ADD CONSTRAINT badges_category_chk CHECK (category IN ('liga', 'logro'));

ALTER TABLE users ADD COLUMN IF NOT EXISTS streak_freezes SMALLINT NOT NULL DEFAULT 0;
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_streak_freezes_chk;
ALTER TABLE users ADD CONSTRAINT users_streak_freezes_chk CHECK (streak_freezes BETWEEN 0 AND 2);

ALTER TABLE users ADD COLUMN IF NOT EXISTS profile_public BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE user_daily_activity ADD COLUMN IF NOT EXISTS protected BOOLEAN NOT NULL DEFAULT FALSE;

-- ── 2. Catálogo de logros ───────────────────────────────────────────────────
INSERT INTO badges (slug, name, description, league_tier, sort_order, category) VALUES
  ('primer-laboratorio',   'Primer laboratorio',    'Aprobaste tu primer laboratorio.',                                    NULL, 101, 'logro'),
  ('meta-cumplida',        'Meta cumplida',         'Cumpliste tu meta diaria por primera vez.',                           NULL, 102, 'logro'),
  ('racha-7',              'Racha de 7 días',       'Practicaste 7 días seguidos.',                                        NULL, 103, 'logro'),
  ('racha-30',             'Racha de 30 días',      'Practicaste 30 días seguidos.',                                       NULL, 104, 'logro'),
  ('racha-100',            'Racha de 100 días',     'Practicaste 100 días seguidos.',                                      NULL, 105, 'logro'),
  ('primer-curso',         'Primer curso completo', 'Terminaste todos los laboratorios de un curso y ganaste tu certificado.', NULL, 106, 'logro'),
  ('owasp-top10-completo', 'OWASP Top 10 completo', 'Completaste los 10 cursos del OWASP Top 10:2025.',                    NULL, 107, 'logro')
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name, description = EXCLUDED.description, league_tier = EXCLUDED.league_tier,
  sort_order = EXCLUDED.sort_order, category = EXCLUDED.category;

-- ── 3. Racha con protector ──────────────────────────────────────────────────
-- Los días protegidos unen la racha pero no suman a su largo.
-- La racha sigue "viva" si los días perdidos desde la última actividad se
-- pueden cubrir con los protectores que tiene el usuario (se gastan al volver).
DROP FUNCTION IF EXISTS user_streak(uuid);
CREATE FUNCTION user_streak(p_user uuid)
RETURNS TABLE (
  current_streak INTEGER, longest_streak INTEGER, active_today BOOLEAN,
  freezes INTEGER, freezes_pending INTEGER
)
LANGUAGE sql
STABLE
SET search_path = public, pg_temp
AS $$
  WITH d AS (
    SELECT day, xp > 0 AS active
    FROM user_daily_activity
    WHERE user_id = p_user AND (xp > 0 OR protected)
  ),
  g AS (
    SELECT day, active, day - (ROW_NUMBER() OVER (ORDER BY day))::int AS grp FROM d
  ),
  islands AS (
    SELECT MAX(day) AS end_day, (COUNT(*) FILTER (WHERE active))::int AS len FROM g GROUP BY grp
  ),
  last_island AS (SELECT end_day, len FROM islands ORDER BY end_day DESC LIMIT 1),
  f AS (SELECT COALESCE((SELECT streak_freezes FROM users WHERE id = p_user), 0)::int AS n),
  missed AS (
    SELECT GREATEST(0, rutseg_day(now()) - li.end_day - 1) AS n, li.len
    FROM last_island li
  )
  SELECT
    COALESCE((SELECT m.len FROM missed m, f WHERE m.n <= f.n), 0),
    COALESCE((SELECT MAX(len) FROM islands), 0),
    EXISTS (SELECT 1 FROM user_daily_activity WHERE user_id = p_user AND day = rutseg_day(now()) AND xp > 0),
    (SELECT n FROM f),
    COALESCE((SELECT m.n FROM missed m, f WHERE m.n <= f.n AND m.len > 0), 0)
$$;

-- ── 4. Logros (y certificados al 100 %) ─────────────────────────────────────
CREATE OR REPLACE FUNCTION award_achievements(p_user uuid)
RETURNS void
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  v_longest INTEGER;
  v_goal INTEGER;
BEGIN
  -- Certificado de todo curso inscrito con el 100 % de sus labs publicados
  INSERT INTO certificates (user_id, course_id, labs_count_at_issue, issued_at)
  SELECT ce.user_id, ce.course_id, t.lab_count, COALESCE(d.last_completed_at, now())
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
    WHERE ulp.user_id = ce.user_id AND cm.course_id = ce.course_id AND ulp.status = 'completed'
  ) d ON TRUE
  WHERE ce.user_id = p_user AND t.lab_count > 0 AND d.done = t.lab_count
  ON CONFLICT (user_id, course_id) DO NOTHING;

  -- Primer laboratorio
  INSERT INTO user_badges (user_id, badge_slug, earned_at)
  SELECT p_user, 'primer-laboratorio', COALESCE(MIN(completed_at), now())
  FROM user_laboratory_progress
  WHERE user_id = p_user AND status = 'completed'
  HAVING COUNT(*) > 0
  ON CONFLICT DO NOTHING;

  -- Meta cumplida (con la meta que tiene hoy)
  SELECT daily_goal_xp INTO v_goal FROM users WHERE id = p_user;
  INSERT INTO user_badges (user_id, badge_slug, earned_at)
  SELECT p_user, 'meta-cumplida',
         CASE WHEN MIN(day) = rutseg_day(now()) THEN now()
              ELSE (MIN(day)::timestamp + interval '23 hours 59 minutes') AT TIME ZONE 'America/Bogota' END
  FROM user_daily_activity
  WHERE user_id = p_user AND xp >= COALESCE(v_goal, 50)
  HAVING COUNT(*) > 0
  ON CONFLICT DO NOTHING;

  -- Rachas
  SELECT longest_streak INTO v_longest FROM user_streak(p_user);
  INSERT INTO user_badges (user_id, badge_slug, earned_at)
  SELECT p_user, v.slug, now()
  FROM (VALUES ('racha-7', 7), ('racha-30', 30), ('racha-100', 100)) AS v(slug, days)
  WHERE COALESCE(v_longest, 0) >= v.days
  ON CONFLICT DO NOTHING;

  -- Primer curso completo
  INSERT INTO user_badges (user_id, badge_slug, earned_at)
  SELECT p_user, 'primer-curso', MIN(issued_at)
  FROM certificates WHERE user_id = p_user
  HAVING COUNT(*) > 0
  ON CONFLICT DO NOTHING;

  -- Los 10 cursos del OWASP Top 10:2025
  INSERT INTO user_badges (user_id, badge_slug, earned_at)
  SELECT p_user, 'owasp-top10-completo', MAX(ct.issued_at)
  FROM courses c
  LEFT JOIN certificates ct ON ct.course_id = c.id AND ct.user_id = p_user
  WHERE c.is_published AND c.standard_reference LIKE 'OWASP Top 10:2025%'
  HAVING COUNT(*) >= 10 AND COUNT(ct.id) = COUNT(*)
  ON CONFLICT DO NOTHING;
END;
$$;

-- ── 5. add_daily_xp: protector de racha + logros ────────────────────────────
CREATE OR REPLACE FUNCTION add_daily_xp(
  p_user uuid, p_at TIMESTAMPTZ, p_xp INTEGER, p_quizzes INTEGER, p_activities INTEGER, p_labs INTEGER
)
RETURNS void
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  v_day DATE := rutseg_day(p_at);
  v_first BOOLEAN;
  v_last DATE;
  v_missed INTEGER;
  v_freezes INTEGER;
  v_streak INTEGER;
BEGIN
  -- ¿Es el primer XP de hoy? (solo se aplica a la actividad del día actual)
  v_first := p_xp > 0 AND v_day = rutseg_day(now()) AND NOT EXISTS (
    SELECT 1 FROM user_daily_activity WHERE user_id = p_user AND day = v_day AND xp > 0
  );

  IF v_first THEN
    SELECT streak_freezes INTO v_freezes FROM users WHERE id = p_user FOR UPDATE;
    SELECT MAX(day) INTO v_last FROM user_daily_activity
    WHERE user_id = p_user AND day < v_day AND (xp > 0 OR protected);
    v_missed := v_day - v_last - 1;
    -- Si los días perdidos caben en los protectores, se cubren y la racha sigue
    IF v_last IS NOT NULL AND v_missed BETWEEN 1 AND COALESCE(v_freezes, 0) THEN
      INSERT INTO user_daily_activity (user_id, day, xp, protected)
      SELECT p_user, g::date, 0, TRUE
      FROM generate_series((v_last + 1)::timestamp, (v_day - 1)::timestamp, interval '1 day') AS g
      ON CONFLICT (user_id, day) DO UPDATE SET protected = TRUE, updated_at = now();
      UPDATE users SET streak_freezes = streak_freezes - v_missed WHERE id = p_user;
    END IF;
  END IF;

  INSERT INTO user_daily_activity (user_id, day, xp, quizzes, activities, labs_completed)
  VALUES (p_user, v_day, p_xp, p_quizzes, p_activities, p_labs)
  ON CONFLICT (user_id, day) DO UPDATE SET
    xp = user_daily_activity.xp + EXCLUDED.xp,
    quizzes = user_daily_activity.quizzes + EXCLUDED.quizzes,
    activities = user_daily_activity.activities + EXCLUDED.activities,
    labs_completed = user_daily_activity.labs_completed + EXCLUDED.labs_completed,
    updated_at = now();

  -- Cada 7 días de racha se gana un protector (máximo 2)
  IF v_first THEN
    SELECT current_streak INTO v_streak FROM user_streak(p_user);
    IF v_streak > 0 AND v_streak % 7 = 0 THEN
      UPDATE users SET streak_freezes = LEAST(2, streak_freezes + 1) WHERE id = p_user;
    END IF;
  END IF;

  IF p_xp > 0 AND rutseg_week_start(p_at) = rutseg_week_start(now()) THEN
    PERFORM ensure_league_membership(p_user);
  END IF;

  IF p_xp > 0 THEN
    PERFORM award_achievements(p_user);
  END IF;
END;
$$;

-- ── 6. Relleno de logros para todos ─────────────────────────────────────────
DO $$
DECLARE u record;
BEGIN
  FOR u IN SELECT id FROM users WHERE deleted_at IS NULL LOOP
    PERFORM award_achievements(u.id);
  END LOOP;
END $$;

-- ── 7. Comprobación: nada de lo existente cambió ────────────────────────────
DO $$
DECLARE a record;
BEGIN
  SELECT * INTO a FROM _antes;
  IF a.labs_completados <> (SELECT COUNT(*) FROM user_laboratory_progress WHERE status = 'completed')
     OR a.puntos_totales <> (SELECT COALESCE(SUM(points), 0) FROM users)
     OR a.xp_total <> (SELECT COALESCE(SUM(xp), 0) FROM user_daily_activity) THEN
    RAISE EXCEPTION 'La migración cambió progreso, puntos o XP; se revierte.';
  END IF;
END $$;

COMMIT;
