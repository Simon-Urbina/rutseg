-- =============================================================================
-- Migración 2026-11-26 — Ligas semanales "La Ruta" (PENDIENTES §2)
--
-- La Ruta sube la cordillera: cada liga es un piso térmico con su especie.
--   1 Llanura · Chigüiro          5 Bosque de niebla · Oso de anteojos
--   2 Manglar · Cangrejo azul     6 Páramo · Frailejón
--   3 Selva · Guacamaya           7 Nevado · Cóndor
--   4 Cafetal · Colibrí
--
-- Reglas:
--   * Semana de lunes a domingo, hora de Colombia. Se usa el XP diario de las rachas.
--   * Entras a tu liga de la semana la primera vez que ganas XP en ella (grupos de hasta 20).
--   * Al cerrar: sube el 25 % de arriba (mínimo 1, con al menos 50 XP en la semana);
--     baja el 20 % de abajo (desde la Manglar). En el Nevado, el 25 % de arriba gana "Cima".
--   * Cada liga superada da su insignia; la Cima del Nevado también.
--   * El cierre es idempotente y "perezoso": lo dispara el primer XP de la semana nueva
--     o cualquier consulta de la liga. No necesita un cron.
-- =============================================================================

CREATE TABLE IF NOT EXISTS leagues (
  tier SMALLINT PRIMARY KEY CHECK (tier BETWEEN 1 AND 7),
  slug VARCHAR(60) UNIQUE NOT NULL,
  name VARCHAR(60) NOT NULL,
  habitat VARCHAR(60) NOT NULL,
  description TEXT NOT NULL
);

INSERT INTO leagues (tier, slug, name, habitat, description) VALUES
  (1, 'llanura-chiguiro',               'Chigüiro',        'Llanura',          'El inicio de la Ruta, en la sabana de los Llanos. El chigüiro, el roedor más grande del mundo, avanza tranquilo pero nunca se detiene.'),
  (2, 'manglar-cangrejo-azul',          'Cangrejo azul',   'Manglar',          'Entre raíces y agua salada. El cangrejo azul se mueve de lado, pero siempre encuentra el camino.'),
  (3, 'selva-guacamaya',                'Guacamaya',       'Selva',            'La selva húmeda, ruidosa y llena de vida. La guacamaya se hace notar y no le teme a las alturas.'),
  (4, 'cafetal-colibri',                'Colibrí',         'Cafetal',          'Las laderas del Eje Cafetero. El colibrí es pequeño, pero bate las alas hasta 80 veces por segundo.'),
  (5, 'bosque-de-niebla-oso-de-anteojos','Oso de anteojos','Bosque de niebla', 'Bosques andinos cubiertos de musgo y neblina. El oso de anteojos, el único oso de Suramérica, conoce cada sendero.'),
  (6, 'paramo-frailejon',               'Frailejón',       'Páramo',           'Sobre los 3.000 metros. El frailejón crece apenas un centímetro al año y produce el agua de medio país: paciencia pura.'),
  (7, 'nevado-condor',                  'Cóndor',          'Nevado',           'La cima de la Ruta. El cóndor de los Andes vuela más alto que nadie.')
ON CONFLICT (tier) DO UPDATE SET
  slug = EXCLUDED.slug, name = EXCLUDED.name, habitat = EXCLUDED.habitat, description = EXCLUDED.description;

ALTER TABLE users ADD COLUMN IF NOT EXISTS league_tier SMALLINT NOT NULL DEFAULT 1;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'users_league_tier_fkey') THEN
    ALTER TABLE users ADD CONSTRAINT users_league_tier_fkey FOREIGN KEY (league_tier) REFERENCES leagues(tier);
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS league_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  week_start DATE NOT NULL CHECK (EXTRACT(ISODOW FROM week_start) = 1),
  tier SMALLINT NOT NULL REFERENCES leagues(tier),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  closed_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_league_groups_week_tier ON league_groups(week_start, tier);

CREATE TABLE IF NOT EXISTS league_memberships (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  week_start DATE NOT NULL,
  group_id uuid NOT NULL REFERENCES league_groups(id) ON DELETE CASCADE,
  tier SMALLINT NOT NULL REFERENCES leagues(tier),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  weekly_xp INTEGER,           -- se fija al cerrar la semana
  final_position INTEGER,      -- se fija al cerrar la semana
  outcome VARCHAR(10) CHECK (outcome IN ('promoted', 'stayed', 'demoted', 'summit')),
  PRIMARY KEY (user_id, week_start)
);
CREATE INDEX IF NOT EXISTS idx_league_memberships_group ON league_memberships(group_id);

CREATE TABLE IF NOT EXISTS badges (
  slug VARCHAR(60) PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  description TEXT NOT NULL,
  league_tier SMALLINT REFERENCES leagues(tier),
  sort_order INTEGER NOT NULL DEFAULT 0
);

INSERT INTO badges (slug, name, description, league_tier, sort_order) VALUES
  ('liga-chiguiro-superada',        'Liga Chigüiro superada',        'Dejaste la Llanura y llegaste al Manglar.',                 1, 1),
  ('liga-cangrejo-azul-superada',   'Liga Cangrejo azul superada',   'Saliste del Manglar y entraste a la Selva.',                 2, 2),
  ('liga-guacamaya-superada',       'Liga Guacamaya superada',       'Cruzaste la Selva y subiste al Cafetal.',                    3, 3),
  ('liga-colibri-superada',         'Liga Colibrí superada',         'Dejaste el Cafetal y entraste al Bosque de niebla.',         4, 4),
  ('liga-oso-de-anteojos-superada', 'Liga Oso de anteojos superada', 'Atravesaste el Bosque de niebla y llegaste al Páramo.',       5, 5),
  ('liga-frailejon-superada',       'Liga Frailejón superada',       'Superaste el Páramo y llegaste al Nevado.',                  6, 6),
  ('cima-del-nevado',               'Cima del Nevado',               'Terminaste una semana entre los mejores de la Liga Cóndor.', 7, 7)
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name, description = EXCLUDED.description,
  league_tier = EXCLUDED.league_tier, sort_order = EXCLUDED.sort_order;

CREATE TABLE IF NOT EXISTS user_badges (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  badge_slug VARCHAR(60) NOT NULL REFERENCES badges(slug) ON DELETE CASCADE,
  earned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  week_start DATE,
  PRIMARY KEY (user_id, badge_slug)
);

-- Lunes (hora de Colombia) de la semana de un instante
CREATE OR REPLACE FUNCTION rutseg_week_start(p_at TIMESTAMPTZ)
RETURNS DATE
LANGUAGE sql
STABLE
SET search_path = public, pg_temp
AS $$ SELECT date_trunc('week', rutseg_day(p_at))::date $$;

CREATE OR REPLACE FUNCTION league_weekly_xp(p_user uuid, p_week_start DATE)
RETURNS INTEGER
LANGUAGE sql
STABLE
SET search_path = public, pg_temp
AS $$
  SELECT COALESCE(SUM(xp), 0)::int FROM user_daily_activity
  WHERE user_id = p_user AND day BETWEEN p_week_start AND p_week_start + 6
$$;

-- Cierra todas las semanas pasadas que sigan abiertas (en orden). Idempotente.
CREATE OR REPLACE FUNCTION close_pending_league_weeks()
RETURNS INTEGER
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  g RECORD;
  v_closed INTEGER := 0;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('rutseg_league_close'));
  FOR g IN
    SELECT * FROM league_groups
    WHERE closed_at IS NULL AND week_start < rutseg_week_start(now())
    ORDER BY week_start, tier, created_at
  LOOP
    WITH ranked AS (
      SELECT m.user_id,
             league_weekly_xp(m.user_id, g.week_start) AS xp,
             ROW_NUMBER() OVER (ORDER BY league_weekly_xp(m.user_id, g.week_start) DESC, m.joined_at) AS pos,
             COUNT(*) OVER () AS n
      FROM league_memberships m
      WHERE m.group_id = g.id
    ),
    decided AS (
      SELECT user_id, xp, pos,
        CASE
          WHEN pos <= GREATEST(1, CEIL(n * 0.25)) AND xp >= 50 AND g.tier = 7 THEN 'summit'
          WHEN pos <= GREATEST(1, CEIL(n * 0.25)) AND xp >= 50 THEN 'promoted'
          WHEN g.tier > 1 AND pos > n - FLOOR(n * 0.20) THEN 'demoted'
          ELSE 'stayed'
        END AS outcome
      FROM ranked
    )
    UPDATE league_memberships m
    SET weekly_xp = d.xp, final_position = d.pos, outcome = d.outcome
    FROM decided d
    WHERE m.group_id = g.id AND m.user_id = d.user_id;

    UPDATE users u
    SET league_tier = LEAST(7, GREATEST(1, u.league_tier + CASE m.outcome WHEN 'promoted' THEN 1 WHEN 'demoted' THEN -1 ELSE 0 END))
    FROM league_memberships m
    WHERE m.group_id = g.id AND m.user_id = u.id AND m.outcome IN ('promoted', 'demoted');

    INSERT INTO user_badges (user_id, badge_slug, week_start)
    SELECT m.user_id, b.slug, g.week_start
    FROM league_memberships m
    JOIN badges b ON b.league_tier = g.tier
    WHERE m.group_id = g.id AND m.outcome IN ('promoted', 'summit')
    ON CONFLICT (user_id, badge_slug) DO NOTHING;

    UPDATE league_groups SET closed_at = now() WHERE id = g.id;
    v_closed := v_closed + 1;
  END LOOP;
  RETURN v_closed;
END;
$$;

-- Mete al usuario en un grupo de su liga para la semana actual (si aún no está).
CREATE OR REPLACE FUNCTION ensure_league_membership(p_user uuid)
RETURNS uuid
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  v_week DATE := rutseg_week_start(now());
  v_tier SMALLINT;
  v_group uuid;
BEGIN
  SELECT group_id INTO v_group FROM league_memberships WHERE user_id = p_user AND week_start = v_week;
  IF v_group IS NOT NULL THEN
    RETURN v_group;
  END IF;

  PERFORM close_pending_league_weeks();  -- la liga de esta semana depende del cierre de la anterior

  SELECT league_tier INTO v_tier FROM users WHERE id = p_user;
  IF v_tier IS NULL THEN
    RETURN NULL;
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext('rutseg_league_assign:' || v_week::text || ':' || v_tier::text));

  SELECT g.id INTO v_group
  FROM league_groups g
  WHERE g.week_start = v_week AND g.tier = v_tier
    AND (SELECT COUNT(*) FROM league_memberships m WHERE m.group_id = g.id) < 20
  ORDER BY g.created_at
  LIMIT 1;

  IF v_group IS NULL THEN
    INSERT INTO league_groups (week_start, tier) VALUES (v_week, v_tier) RETURNING id INTO v_group;
  END IF;

  INSERT INTO league_memberships (user_id, week_start, group_id, tier)
  VALUES (p_user, v_week, v_group, v_tier)
  ON CONFLICT (user_id, week_start) DO NOTHING;

  SELECT group_id INTO v_group FROM league_memberships WHERE user_id = p_user AND week_start = v_week;
  RETURN v_group;
END;
$$;

-- add_daily_xp ahora también inscribe en la liga de la semana al ganar XP
CREATE OR REPLACE FUNCTION add_daily_xp(
  p_user uuid, p_at TIMESTAMPTZ, p_xp INTEGER, p_quizzes INTEGER, p_activities INTEGER, p_labs INTEGER
)
RETURNS void
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  INSERT INTO user_daily_activity (user_id, day, xp, quizzes, activities, labs_completed)
  VALUES (p_user, rutseg_day(p_at), p_xp, p_quizzes, p_activities, p_labs)
  ON CONFLICT (user_id, day) DO UPDATE SET
    xp = user_daily_activity.xp + EXCLUDED.xp,
    quizzes = user_daily_activity.quizzes + EXCLUDED.quizzes,
    activities = user_daily_activity.activities + EXCLUDED.activities,
    labs_completed = user_daily_activity.labs_completed + EXCLUDED.labs_completed,
    updated_at = now();

  IF p_xp > 0 AND rutseg_week_start(p_at) = rutseg_week_start(now()) THEN
    PERFORM ensure_league_membership(p_user);
  END IF;
END;
$$;

-- Solo el backend (rol postgres) accede a estas tablas
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON TABLE leagues, league_groups, league_memberships, badges, user_badges FROM anon, authenticated;
  END IF;
END $$;
ALTER TABLE leagues ENABLE ROW LEVEL SECURITY;
ALTER TABLE league_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE league_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_badges ENABLE ROW LEVEL SECURITY;
