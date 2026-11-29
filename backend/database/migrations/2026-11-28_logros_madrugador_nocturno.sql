-- =============================================================================
-- 2026-11-28 — Logros Guacharaca madrugadora y Mono nocturno (§2 "Más logros")
--
--   Guacharaca madrugadora: aprobar un laboratorio entre las 4:00 y las 7:59.
--   Mono nocturno: aprobar un laboratorio entre las 22:00 y las 3:59.
--   Hora de Colombia, con la hora en que se aprobó el lab (user_laboratory_progress.completed_at).
--   Retroactivos: al final se corre award_achievements() para todos (cada quien ve la
--   celebración una vez, como con los demás logros). Las ilustraciones están pendientes:
--   mientras tanto el frontend muestra insignias/pendiente.svg.
--   Idempotente.
-- =============================================================================
BEGIN;

INSERT INTO badges (slug, name, description, league_tier, sort_order, category) VALUES
  ('guacharaca-madrugadora', 'Guacharaca madrugadora', 'Aprobaste un laboratorio de madrugada, entre las 4:00 y las 7:59.', NULL, 110, 'logro'),
  ('mono-nocturno',          'Mono nocturno',          'Aprobaste un laboratorio de noche, entre las 22:00 y las 3:59.',    NULL, 111, 'logro')
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name, description = EXCLUDED.description, league_tier = EXCLUDED.league_tier,
  sort_order = EXCLUDED.sort_order, category = EXCLUDED.category;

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

  -- Guacharaca madrugadora y Mono nocturno: aprobar un lab de madrugada (4:00–7:59)
  -- o de noche (22:00–3:59), en hora de Colombia; la fecha es la del primero
  INSERT INTO user_badges (user_id, badge_slug, earned_at)
  SELECT p_user, x.slug, MIN(x.completed_at)
  FROM (
    SELECT ulp.completed_at,
      CASE WHEN t.h BETWEEN 4 AND 7 THEN 'guacharaca-madrugadora'
           WHEN t.h >= 22 OR t.h < 4 THEN 'mono-nocturno' END AS slug
    FROM user_laboratory_progress ulp,
      LATERAL (SELECT EXTRACT(HOUR FROM ulp.completed_at AT TIME ZONE 'America/Bogota')::int AS h) t
    WHERE ulp.user_id = p_user AND ulp.status = 'completed' AND ulp.completed_at IS NOT NULL
  ) x
  WHERE x.slug IS NOT NULL
  GROUP BY x.slug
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

-- Relleno para todos
DO $$
DECLARE u record;
BEGIN
  FOR u IN SELECT id FROM users WHERE deleted_at IS NULL LOOP
    PERFORM award_achievements(u.id);
  END LOOP;
END $$;

COMMIT;
