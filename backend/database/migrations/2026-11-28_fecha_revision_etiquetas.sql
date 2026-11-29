-- §7 Cursos con la versión de OWASP visible (2026-11-28)
--   1. sync_course_content deja content_reviewed_at en el día en que se aplica un curso.
--   2. content_reviewed_at de los 13 cursos = fecha de su tanda de la remodelación.
--   3. Etiqueta de los cursos que no son OWASP: "Punto de partida" (Fundamentos) y
--      "Complementario" (Redes y Pentesting). También quedan en sus definiciones
--      (content/fundamentos.py, redes.py y pentest.py) para que un sync no las borre.
-- Idempotente.

BEGIN;
-- Sincroniza un curso completo desde su definición en JSON (la genera
-- backend/database/content/build.py). Idempotente:
--   · actualiza en su lugar curso, módulos (por slug), labs (por slug dentro del
--     curso; si cambió de módulo se mueve con su progreso), preguntas (por número),
--     opciones (por número) y actividades (por pregunta);
--   · borra preguntas y opciones sobrantes, y módulos que quedaron vacíos;
--   · si una actividad cambia de tipo o de respuesta, borra su avance anterior;
--   · recalcula preguntas requeridas, minutos estimados y puntos de cada lab;
--   · falla si el curso tiene labs que no están en la definición.
--   · deja la fecha de revisión del curso (content_reviewed_at) en el día en que se aplica (hora de Colombia).
CREATE OR REPLACE FUNCTION sync_course_content(p jsonb)
RETURNS void
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $fn$
DECLARE
  v_course uuid; v_mod uuid; v_lab uuid; v_q uuid;
  m jsonb; l jsonb; q jsonb; a jsonb;
  mpos int := 0; lpos int; qpos int; opos int; v_expected text;
BEGIN
  INSERT INTO courses (slug, title, description, difficulty, is_published, standard_reference, content_reviewed_at, created_by)
  VALUES (p->>'slug', p->>'title', p->>'description', (p->>'difficulty')::course_diff, COALESCE((p->>'published')::boolean, TRUE),
    p->>'standard_reference', (now() AT TIME ZONE 'America/Bogota')::date,
    (SELECT id FROM users WHERE role = 'admin' ORDER BY created_at LIMIT 1))
  ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, description = EXCLUDED.description,
    difficulty = EXCLUDED.difficulty, is_published = EXCLUDED.is_published, standard_reference = EXCLUDED.standard_reference,
    content_reviewed_at = EXCLUDED.content_reviewed_at
  RETURNING id INTO v_course;

  -- Libera las posiciones para reordenar sin chocar con los índices únicos
  UPDATE course_modules SET position = position + 1000 WHERE course_id = v_course AND position < 1000;
  UPDATE laboratories l SET position = l.position + 1000 FROM course_modules cm
  WHERE cm.id = l.module_id AND cm.course_id = v_course AND l.position < 1000;

  FOR m IN SELECT * FROM jsonb_array_elements(p->'modules') LOOP
    mpos := mpos + 1;
    INSERT INTO course_modules (course_id, slug, title, description, position)
    VALUES (v_course, m->>'slug', m->>'title', m->>'description', mpos)
    ON CONFLICT (course_id, slug) DO UPDATE SET title = EXCLUDED.title, description = EXCLUDED.description, position = EXCLUDED.position
    RETURNING id INTO v_mod;

    lpos := 0;
    FOR l IN SELECT * FROM jsonb_array_elements(m->'labs') LOOP
      lpos := lpos + 1;
      -- Si el lab ya existe en otro módulo del curso, se mueve (conserva su progreso).
      -- Llega con una posición temporal propia (3000 + destino) para no chocar con
      -- las posiciones temporales (1000 + n) de los labs que siguen en ese módulo.
      UPDATE laboratories SET module_id = v_mod, position = 3000 + lpos WHERE id = (
        SELECT lb.id FROM laboratories lb JOIN course_modules cm ON cm.id = lb.module_id
        WHERE cm.course_id = v_course AND lb.slug = l->>'slug' AND lb.module_id <> v_mod LIMIT 1);
      INSERT INTO laboratories (module_id, slug, title, content_markdown, position, estimated_minutes,
        quiz_questions_required, points, is_published, ethics_notice)
      VALUES (v_mod, l->>'slug', l->>'title', l->>'content', lpos, 10, jsonb_array_length(l->'questions'), 100,
        COALESCE((l->>'published')::boolean, TRUE), COALESCE((l->>'ethics')::boolean, FALSE))
      ON CONFLICT (module_id, slug) DO UPDATE SET title = EXCLUDED.title, content_markdown = EXCLUDED.content_markdown,
        position = EXCLUDED.position, is_published = EXCLUDED.is_published, ethics_notice = EXCLUDED.ethics_notice
      RETURNING id INTO v_lab;

      qpos := 0;
      FOR q IN SELECT * FROM jsonb_array_elements(l->'questions') LOOP
        qpos := qpos + 1;
        a := q->'activity';
        INSERT INTO laboratory_questions (laboratory_id, question_order, question_type, question_text, explanation)
        VALUES (v_lab, qpos, CASE WHEN a IS NULL OR a = 'null'::jsonb THEN 'multiple_choice' ELSE 'activity_response' END,
          q->>'text', q->>'explanation')
        ON CONFLICT (laboratory_id, question_order) DO UPDATE SET question_type = EXCLUDED.question_type,
          question_text = EXCLUDED.question_text, explanation = EXCLUDED.explanation
        RETURNING id INTO v_q;

        IF a IS NULL OR a = 'null'::jsonb THEN
          DELETE FROM question_activities WHERE question_id = v_q;
          DELETE FROM laboratory_question_options WHERE question_id = v_q AND option_order > jsonb_array_length(q->'options');
          opos := 0;
          FOR a IN SELECT * FROM jsonb_array_elements(q->'options') LOOP
            opos := opos + 1;
            INSERT INTO laboratory_question_options (question_id, option_order, option_text, is_correct)
            VALUES (v_q, opos, a->>0, (a->>1)::boolean)
            ON CONFLICT (question_id, option_order) DO UPDATE SET option_text = EXCLUDED.option_text, is_correct = EXCLUDED.is_correct;
          END LOOP;
        ELSE
          v_expected := CASE WHEN a->>'type' = 'terminal' THEN a->>'expected' ELSE a->>'type' END;
          DELETE FROM laboratory_question_options WHERE question_id = v_q;
          -- Si la actividad cambió de tipo o de respuesta, su avance anterior ya no aplica
          DELETE FROM user_activity_progress WHERE activity_id IN (SELECT id FROM question_activities WHERE question_id = v_q
            AND (activity_type IS DISTINCT FROM a->>'type' OR expected_action_key IS DISTINCT FROM v_expected));
          INSERT INTO question_activities (question_id, title, instructions_markdown, expected_action_key, success_feedback,
            is_published, activity_type, config, solution, accepted_action_keys, hint)
          VALUES (v_q, a->>'title', a->>'instructions', v_expected, a->>'success', TRUE, a->>'type',
            COALESCE(a->'config', '{}'::jsonb), COALESCE(a->'solution', '{}'::jsonb),
            ARRAY(SELECT jsonb_array_elements_text(COALESCE(a->'accepted', '[]'::jsonb))), a->>'hint')
          ON CONFLICT (question_id) DO UPDATE SET title = EXCLUDED.title, instructions_markdown = EXCLUDED.instructions_markdown,
            expected_action_key = EXCLUDED.expected_action_key, success_feedback = EXCLUDED.success_feedback, is_published = TRUE,
            activity_type = EXCLUDED.activity_type, config = EXCLUDED.config, solution = EXCLUDED.solution,
            accepted_action_keys = EXCLUDED.accepted_action_keys, hint = EXCLUDED.hint;
        END IF;
      END LOOP;

      DELETE FROM laboratory_questions WHERE laboratory_id = v_lab AND question_order > qpos;
      UPDATE laboratories SET quiz_questions_required = qpos,
        estimated_minutes = estimate_lab_minutes(v_lab), points = recommended_lab_points(v_lab) WHERE id = v_lab;
    END LOOP;
  END LOOP;

  -- Módulos que ya no existen (solo si quedaron vacíos)
  DELETE FROM course_modules cm WHERE cm.course_id = v_course
    AND cm.slug NOT IN (SELECT x->>'slug' FROM jsonb_array_elements(p->'modules') x)
    AND NOT EXISTS (SELECT 1 FROM laboratories lb WHERE lb.module_id = cm.id);
  IF EXISTS (SELECT 1 FROM laboratories lb JOIN course_modules cm ON cm.id = lb.module_id
             WHERE cm.course_id = v_course AND lb.position >= 1000) THEN
    RAISE EXCEPTION 'El curso % tiene labs que no están en la definición: muévelos o agrégalos.', p->>'slug';
  END IF;
END;
$fn$;

-- Solo el dueño de la base (migraciones) puede sincronizar contenido
REVOKE EXECUTE ON FUNCTION sync_course_content(jsonb) FROM PUBLIC;
DO $r$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    EXECUTE 'REVOKE EXECUTE ON FUNCTION sync_course_content(jsonb) FROM anon, authenticated';
  END IF;
END $r$;

UPDATE courses c SET content_reviewed_at = v.d
FROM (VALUES
  ('fundamentos-ciberseguridad', DATE '2026-11-27'),
  ('redes-criptografia', DATE '2026-11-27'),
  ('pentesting-avanzado', DATE '2026-11-27'),
  ('owasp-a01-control-acceso', DATE '2026-11-27'),
  ('owasp-a02-configuracion', DATE '2026-11-27'),
  ('owasp-a03-cadena-suministro', DATE '2026-11-27'),
  ('owasp-a04-fallos-criptograficos', DATE '2026-11-27'),
  ('owasp-a05-inyeccion', DATE '2026-11-27'),
  ('owasp-a06-diseno-inseguro', DATE '2026-11-27'),
  ('owasp-a07-fallos-autenticacion', DATE '2026-11-28'),
  ('owasp-a08-integridad-software', DATE '2026-11-28'),
  ('owasp-a09-logging-alertas', DATE '2026-11-28'),
  ('owasp-a10-condiciones-excepcionales', DATE '2026-11-28')
) AS v(slug, d)
WHERE c.slug = v.slug AND c.content_reviewed_at IS DISTINCT FROM v.d;

UPDATE courses c SET standard_reference = v.ref
FROM (VALUES
  ('fundamentos-ciberseguridad', 'Punto de partida'),
  ('redes-criptografia', 'Complementario'),
  ('pentesting-avanzado', 'Complementario')
) AS v(slug, ref)
WHERE c.slug = v.slug AND c.standard_reference IS DISTINCT FROM v.ref;
COMMIT;
