-- =============================================================================
-- 2026-11-27 — Insignias nuevas: La Ruta de 9 ligas y 9 logros
--
-- Según "Sistema de insignias — La Ruta y Logros" (ilustraciones de Simón,
-- frontend/public/insignias/webp/<slug>.webp):
--
--   1) La Ruta pasa de 7 a 9 ligas, en orden conmemorativo del mar a la cima:
--      Ballena jorobada (Mar) → Cangrejo azul (Manglar) → Delfín rosado (Río) →
--      Cardenal guajiro (Desierto) → Tití cabeciblanco (Bosque seco) →
--      Chigüiro (Llanura) → Jaguar (Amazonía) → Oso de anteojos (Bosque andino) →
--      Cóndor (Nevado). Superar cada liga da su insignia; terminar arriba en la
--      Liga Cóndor da "Cima del Nevado".
--   2) Los logros pasan a la colección inicial acordada (9):
--      Primeros pasos, Colibrí veloz, Destello dorado, Constancia, Explorador,
--      Resistente, Adaptable, Guardián y Logro especial.
--      "Actividad" = lab aprobado o actividad interactiva lograda.
--      "Categoría" = curso. "Tipo" = tipo de actividad interactiva.
--   3) Se quitan Jornada cumplida, Luna llena, Cien días de camino y
--      Cordillera OWASP. Primer tramo → Primeros pasos, Siete soles →
--      Constancia y Primera cumbre → Logro especial (mismas condiciones;
--      se conservan fecha y "visto").
--
-- Estado en producción al aplicarla: los 23 usuarios en la liga 1, sin grupos
-- ni semanas cerradas y sin insignias de liga, así que renumerar es seguro.
-- No toca puntos, XP, progreso ni certificados. Idempotente.
-- =============================================================================
BEGIN;

-- ── 1. Ligas: de 7 a 9 ──────────────────────────────────────────────────────
ALTER TABLE leagues DROP CONSTRAINT IF EXISTS leagues_tier_check;
ALTER TABLE leagues ADD CONSTRAINT leagues_tier_check CHECK (tier BETWEEN 1 AND 9);

-- Slugs temporales para no chocar con el UNIQUE al reordenar
UPDATE leagues SET slug = 'tmp-' || tier WHERE slug NOT LIKE 'tmp-%';

INSERT INTO leagues (tier, slug, name, habitat, description) VALUES
  (1, 'mar-ballena-jorobada',          'Ballena jorobada',  'Mar',           'El inicio de la Ruta, en el océano. Cada año la ballena jorobada viaja miles de kilómetros hasta las costas de Colombia: todo gran recorrido empieza con el primer salto.'),
  (2, 'manglar-cangrejo-azul',         'Cangrejo azul',     'Manglar',       'Donde se encuentran la tierra y el agua. El cangrejo azul se mueve de lado, pero siempre encuentra el camino.'),
  (3, 'rio-delfin-rosado',             'Delfín rosado',     'Río',           'Los ríos conectan territorios. El delfín rosado navega el Amazonas y el Orinoco guiándose por el eco.'),
  (4, 'desierto-cardenal-guajiro',     'Cardenal guajiro',  'Desierto',      'Los paisajes áridos de La Guajira. El cardenal guajiro pone el rojo entre cactus, viento y arena.'),
  (5, 'bosque-seco-titi-cabeciblanco', 'Tití cabeciblanco', 'Bosque seco',   'El bosque seco del Caribe, uno de los ecosistemas más amenazados del país. El tití cabeciblanco solo vive en Colombia.'),
  (6, 'llanura-chiguiro',              'Chigüiro',          'Llanura',       'La sabana de los Llanos. El chigüiro, el roedor más grande del mundo, avanza tranquilo pero nunca se detiene.'),
  (7, 'amazonia-jaguar',               'Jaguar',            'Amazonía',      'El corazón salvaje de la selva. El jaguar no se apura: observa, espera y acierta.'),
  (8, 'bosque-andino-oso-de-anteojos', 'Oso de anteojos',   'Bosque andino', 'Bosques andinos cubiertos de musgo y neblina. El oso de anteojos, el único oso de Suramérica, es el guardián de los Andes.'),
  (9, 'nevado-condor',                 'Cóndor',            'Nevado',        'La cima de la Ruta. El cóndor de los Andes, símbolo de libertad, vuela sobre todos los paisajes que cruzaste.')
ON CONFLICT (tier) DO UPDATE SET
  slug = EXCLUDED.slug, name = EXCLUDED.name, habitat = EXCLUDED.habitat, description = EXCLUDED.description;

-- ── 2. Catálogo de insignias ────────────────────────────────────────────────
INSERT INTO badges (slug, name, description, league_tier, sort_order, category) VALUES
  ('liga-ballena-jorobada-superada',  'Liga Ballena jorobada superada',  'Dejaste el Mar y llegaste al Manglar.',                        1, 1, 'liga'),
  ('liga-cangrejo-azul-superada',     'Liga Cangrejo azul superada',     'Saliste del Manglar y seguiste el Río.',                       2, 2, 'liga'),
  ('liga-delfin-rosado-superada',     'Liga Delfín rosado superada',     'Remontaste el Río y llegaste al Desierto.',                    3, 3, 'liga'),
  ('liga-cardenal-guajiro-superada',  'Liga Cardenal guajiro superada',  'Cruzaste el Desierto y entraste al Bosque seco.',              4, 4, 'liga'),
  ('liga-titi-cabeciblanco-superada', 'Liga Tití cabeciblanco superada', 'Dejaste el Bosque seco y bajaste a la Llanura.',              5, 5, 'liga'),
  ('liga-chiguiro-superada',          'Liga Chigüiro superada',          'Atravesaste la Llanura y llegaste a la Amazonía.',             6, 6, 'liga'),
  ('liga-jaguar-superada',            'Liga Jaguar superada',            'Saliste de la Amazonía y subiste al Bosque andino.',           7, 7, 'liga'),
  ('liga-oso-de-anteojos-superada',   'Liga Oso de anteojos superada',   'Atravesaste el Bosque andino y llegaste al Nevado.',           8, 8, 'liga'),
  ('cima-del-nevado',                 'Cima del Nevado',                 'Terminaste una semana entre los mejores de la Liga Cóndor: llegaste a la cima de la Ruta.', 9, 9, 'liga'),
  ('primeros-pasos',  'Primeros pasos',  'Completaste tu primera actividad.',                                  NULL, 101, 'logro'),
  ('colibri-veloz',   'Colibrí veloz',   'Completaste 5 actividades.',                                         NULL, 102, 'logro'),
  ('destello-dorado', 'Destello dorado', 'Sacaste puntuación perfecta (100 %) en 5 laboratorios.',            NULL, 103, 'logro'),
  ('constancia',      'Constancia',      'Mantuviste una racha de 7 días.',                                    NULL, 104, 'logro'),
  ('explorador',      'Explorador',      'Probaste 3 cursos diferentes.',                                      NULL, 105, 'logro'),
  ('resistente',      'Resistente',      'Superaste una actividad después de varios intentos.',               NULL, 106, 'logro'),
  ('adaptable',       'Adaptable',       'Completaste actividades de 5 tipos diferentes.',                     NULL, 107, 'logro'),
  ('guardian',        'Guardián',        'Desbloqueaste 10 insignias.',                                        NULL, 108, 'logro'),
  ('logro-especial',  'Logro especial',  'Completaste un curso al 100 % y ganaste tu certificado.',           NULL, 109, 'logro')
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name, description = EXCLUDED.description, league_tier = EXCLUDED.league_tier,
  sort_order = EXCLUDED.sort_order, category = EXCLUDED.category;

-- Logros con la misma condición: se pasan con su fecha y su "visto"
UPDATE user_badges ub SET badge_slug = v.new
FROM (VALUES ('primer-laboratorio', 'primeros-pasos'), ('racha-7', 'constancia'), ('primer-curso', 'logro-especial')) AS v(old, new)
WHERE ub.badge_slug = v.old
  AND NOT EXISTS (SELECT 1 FROM user_badges x WHERE x.user_id = ub.user_id AND x.badge_slug = v.new);

-- Lo que ya no existe (borra también las insignias ganadas de esos logros)
DELETE FROM badges WHERE slug IN (
  'primer-laboratorio', 'meta-cumplida', 'racha-7', 'racha-30', 'racha-100', 'primer-curso', 'owasp-top10-completo',
  'liga-guacamaya-superada', 'liga-colibri-superada', 'liga-frailejon-superada'
);

-- ── 3. Cierre semanal con 9 ligas ───────────────────────────────────────────
CREATE OR REPLACE FUNCTION close_pending_league_weeks()
RETURNS INTEGER
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  g RECORD;
  v_closed INTEGER := 0;
  v_top SMALLINT;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('rutseg_league_close'));
  SELECT MAX(tier) INTO v_top FROM leagues;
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
          WHEN pos <= GREATEST(1, CEIL(n * 0.25)) AND xp >= 50 AND g.tier = v_top THEN 'summit'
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
    SET league_tier = LEAST(v_top, GREATEST(1, u.league_tier + CASE m.outcome WHEN 'promoted' THEN 1 WHEN 'demoted' THEN -1 ELSE 0 END))
    FROM league_memberships m
    WHERE m.group_id = g.id AND m.user_id = u.id AND m.outcome IN ('promoted', 'demoted');

    INSERT INTO user_badges (user_id, badge_slug, week_start)
    SELECT m.user_id, b.slug, g.week_start
    FROM league_memberships m
    JOIN badges b ON b.league_tier = g.tier AND b.category = 'liga'
    WHERE m.group_id = g.id AND m.outcome IN ('promoted', 'summit')
    ON CONFLICT (user_id, badge_slug) DO NOTHING;

    UPDATE league_groups SET closed_at = now() WHERE id = g.id;
    v_closed := v_closed + 1;
  END LOOP;

  -- Guardián (10 insignias) también puede llegar con una insignia de liga
  IF v_closed > 0 THEN
    PERFORM award_achievements(x.user_id)
    FROM (SELECT DISTINCT m.user_id FROM league_memberships m
          JOIN league_groups lg ON lg.id = m.group_id
          WHERE lg.closed_at = now() AND m.outcome IN ('promoted', 'summit')) x;
  END IF;
  RETURN v_closed;
END;
$$;

-- ── 4. Logros ───────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION award_achievements(p_user uuid)
RETURNS void
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  v_longest INTEGER;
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

  -- Actividades completadas: labs aprobados + actividades interactivas logradas
  -- Primeros pasos (1) y Colibrí veloz (5): la fecha es la de la actividad n.º 1 / n.º 5
  INSERT INTO user_badges (user_id, badge_slug, earned_at)
  SELECT p_user, v.slug, COALESCE(a.done_at, now())
  FROM (VALUES ('primeros-pasos', 1), ('colibri-veloz', 5)) AS v(slug, n)
  JOIN LATERAL (
    SELECT done_at FROM (
      SELECT completed_at AS done_at FROM user_laboratory_progress
      WHERE user_id = p_user AND status = 'completed'
      UNION ALL
      SELECT completed_at FROM user_activity_progress
      WHERE user_id = p_user AND status = 'completed'
    ) x
    ORDER BY done_at NULLS LAST
    OFFSET v.n - 1 LIMIT 1
  ) a ON TRUE
  ON CONFLICT DO NOTHING;

  -- Destello dorado: 100 % en el quiz de 5 labs distintos
  INSERT INTO user_badges (user_id, badge_slug, earned_at)
  SELECT p_user, 'destello-dorado', now()
  FROM user_laboratory_progress
  WHERE user_id = p_user AND best_score_percent >= 100
  HAVING COUNT(*) >= 5
  ON CONFLICT DO NOTHING;

  -- Constancia: racha de 7 días
  SELECT longest_streak INTO v_longest FROM user_streak(p_user);
  INSERT INTO user_badges (user_id, badge_slug, earned_at)
  SELECT p_user, 'constancia', now()
  WHERE COALESCE(v_longest, 0) >= 7
  ON CONFLICT DO NOTHING;

  -- Explorador: quiz enviado o actividad intentada en 3 cursos distintos
  INSERT INTO user_badges (user_id, badge_slug, earned_at)
  SELECT p_user, 'explorador', now()
  FROM (
    SELECT cm.course_id
    FROM submissions s
    JOIN laboratories l ON l.id = s.laboratory_id
    JOIN course_modules cm ON cm.id = l.module_id
    WHERE s.user_id = p_user
    UNION
    SELECT cm.course_id
    FROM activity_action_logs al
    JOIN question_activities a ON a.id = al.activity_id
    JOIN laboratory_questions q ON q.id = a.question_id
    JOIN laboratories l ON l.id = q.laboratory_id
    JOIN course_modules cm ON cm.id = l.module_id
    WHERE al.user_id = p_user
  ) c
  HAVING COUNT(*) >= 3
  ON CONFLICT DO NOTHING;

  -- Resistente: lab aprobado después de reprobar el quiz, o actividad lograda tras 2+ fallos
  INSERT INTO user_badges (user_id, badge_slug, earned_at)
  SELECT p_user, 'resistente', now()
  WHERE EXISTS (
    SELECT 1 FROM user_laboratory_progress ulp
    WHERE ulp.user_id = p_user AND ulp.status = 'completed'
      AND EXISTS (SELECT 1 FROM submissions s
                  WHERE s.user_id = p_user AND s.laboratory_id = ulp.laboratory_id AND s.score_percent < 60
                    AND s.submitted_at <= COALESCE(ulp.completed_at, now()))
  ) OR EXISTS (
    SELECT 1 FROM user_activity_progress uap
    WHERE uap.user_id = p_user AND uap.status = 'completed'
      AND (SELECT COUNT(*) FROM activity_action_logs al
           WHERE al.user_id = p_user AND al.activity_id = uap.activity_id AND NOT al.is_correct
             AND al.created_at <= COALESCE(uap.completed_at, now())) >= 2
  )
  ON CONFLICT DO NOTHING;

  -- Adaptable: actividades interactivas logradas de 5 tipos distintos
  INSERT INTO user_badges (user_id, badge_slug, earned_at)
  SELECT p_user, 'adaptable', now()
  FROM user_activity_progress uap
  JOIN question_activities a ON a.id = uap.activity_id
  WHERE uap.user_id = p_user AND uap.status = 'completed'
  HAVING COUNT(DISTINCT a.activity_type) >= 5
  ON CONFLICT DO NOTHING;

  -- Logro especial: un curso al 100 %
  INSERT INTO user_badges (user_id, badge_slug, earned_at)
  SELECT p_user, 'logro-especial', MIN(issued_at)
  FROM certificates WHERE user_id = p_user
  HAVING COUNT(*) > 0
  ON CONFLICT DO NOTHING;

  -- Guardián: 10 insignias de cualquier tipo (va de último)
  INSERT INTO user_badges (user_id, badge_slug, earned_at)
  SELECT p_user, 'guardian', now()
  FROM user_badges
  WHERE user_id = p_user AND badge_slug <> 'guardian'
  HAVING COUNT(*) >= 10
  ON CONFLICT DO NOTHING;
END;
$$;

-- ── 5. Relleno para todos ───────────────────────────────────────────────────
DO $$
DECLARE u record;
BEGIN
  FOR u IN SELECT id FROM users WHERE deleted_at IS NULL LOOP
    PERFORM award_achievements(u.id);
  END LOOP;
END $$;

COMMIT;
