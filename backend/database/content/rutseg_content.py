"""
Generador de contenido de RutSeg.

Cada curso se escribe como datos de Python (ver fundamentos.py) y este módulo
produce el SQL que lo deja igual en cualquier base de datos:

  - Es idempotente: se puede correr muchas veces.
  - Actualiza en su lugar lo que ya existe (mismo slug de lab, mismo número de
    pregunta), así el progreso de los estudiantes sigue apuntando a sus labs.
  - Mueve un lab de módulo si cambió de lugar dentro del curso.
  - Recalcula preguntas requeridas, minutos estimados y puntos.

No borra labs: si un lab del curso no aparece en la definición, el SQL falla
para obligar a decidir qué hacer con él (moverlo a otro curso, por ejemplo).
"""
from __future__ import annotations

import json
from dataclasses import dataclass, field


# ─── Modelo ──────────────────────────────────────────────────────────────────

@dataclass
class Activity:
    type: str                     # terminal | code_review | classify | order | http | log
    title: str
    instructions: str
    success: str
    expected: str = ''            # solo terminal
    accepted: list[str] = field(default_factory=list)
    hint: str | None = None
    config: dict = field(default_factory=dict)
    solution: dict = field(default_factory=dict)


@dataclass
class Question:
    text: str
    explanation: str
    options: list[tuple[str, bool]] = field(default_factory=list)   # opción múltiple
    activity: Activity | None = None                                # o actividad


@dataclass
class Lab:
    slug: str
    title: str
    content: str
    questions: list[Question]
    ethics: bool = False
    published: bool = True


@dataclass
class Module:
    slug: str
    title: str
    description: str
    labs: list[Lab]


@dataclass
class Course:
    slug: str
    title: str
    description: str
    difficulty: str               # principiante | intermedio | avanzado
    modules: list[Module]
    standard_reference: str | None = None
    published: bool = True


def mc(text: str, explanation: str, correct: str, *wrong: str, correct_at: int = 0) -> Question:
    """Pregunta de opción múltiple. `correct_at` fija la posición de la correcta (la API igual baraja)."""
    opts = [(w, False) for w in wrong]
    opts.insert(correct_at, (correct, True))
    return Question(text=text, explanation=explanation, options=opts)


def act(text: str, explanation: str, activity: Activity) -> Question:
    return Question(text=text, explanation=explanation, activity=activity)


# ─── Validación ──────────────────────────────────────────────────────────────

def validate(course: Course) -> list[str]:
    errors: list[str] = []
    seen: set[str] = set()
    for m in course.modules:
        for lab in m.labs:
            where = f'{course.slug}/{lab.slug}'
            if lab.slug in seen:
                errors.append(f'{where}: slug repetido en el curso')
            seen.add(lab.slug)
            if not 5 <= len(lab.questions) <= 20:
                errors.append(f'{where}: debe tener entre 5 y 20 preguntas')
            pos = [[ok for _, ok in q.options].index(True) for q in lab.questions if q.activity is None and any(ok for _, ok in q.options)]
            if len(pos) >= 4 and max(pos.count(x) for x in set(pos)) >= 4:
                errors.append(f'{where}: la opción correcta queda casi siempre en la misma posición {pos}')
            for i, q in enumerate(lab.questions, 1):
                if q.activity is None:
                    if len(q.options) < 3:
                        errors.append(f'{where} P{i}: menos de 3 opciones')
                    if sum(1 for _, ok in q.options if ok) != 1:
                        errors.append(f'{where} P{i}: debe haber exactamente una correcta')
                    right = next(len(t) for t, ok in q.options if ok)
                    wrong = [len(t) for t, ok in q.options if not ok]
                    if right > max(wrong) and right > 1.3 * (sum(wrong) / len(wrong)):
                        errors.append(f'{where} P{i}: la correcta es mucho más larga que las demás ({right} vs {round(sum(wrong) / len(wrong))})')
                else:
                    a = q.activity
                    if a.type == 'terminal' and not a.expected:
                        errors.append(f'{where} P{i}: actividad de terminal sin comando esperado')
                    if a.type != 'terminal' and not (a.config and a.solution):
                        errors.append(f'{where} P{i}: actividad interactiva sin config o solution')
    return errors


# ─── SQL ─────────────────────────────────────────────────────────────────────

SYNC_FUNCTION = r"""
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
"""


def course_json(course: Course) -> dict:
    def activity(a: Activity | None):
        if a is None:
            return None
        d = {'type': a.type, 'title': a.title, 'instructions': a.instructions.strip(), 'success': a.success,
             'config': a.config, 'solution': a.solution}
        if a.type == 'terminal':
            d.update(expected=a.expected, accepted=a.accepted)
        if a.hint:
            d['hint'] = a.hint
        return d
    return {
        'slug': course.slug, 'title': course.title, 'description': course.description, 'difficulty': course.difficulty,
        'published': course.published, 'standard_reference': course.standard_reference,
        'modules': [{
            'slug': m.slug, 'title': m.title, 'description': m.description,
            'labs': [{
                'slug': l.slug, 'title': l.title, 'content': l.content.strip() + '\n', 'ethics': l.ethics, 'published': l.published,
                'questions': [{'text': q.text, 'explanation': q.explanation,
                               'options': [[t, ok] for t, ok in q.options], 'activity': activity(q.activity)} for q in l.questions],
            } for l in m.labs],
        } for m in course.modules],
    }


def course_sql(course: Course) -> str:
    errors = validate(course)
    if errors:
        raise ValueError('Contenido inválido:\n  ' + '\n  '.join(errors))
    n_labs = sum(len(m.labs) for m in course.modules)
    n_q = sum(len(l.questions) for m in course.modules for l in m.labs)
    n_act = sum(1 for m in course.modules for l in m.labs for q in l.questions if q.activity)
    doc = json.dumps(course_json(course), ensure_ascii=False, separators=(',', ':'))
    assert '$curso$' not in doc
    return '\n'.join([
        '-- ' + '=' * 77,
        f'-- {course.title}',
        f'-- {len(course.modules)} módulos, {n_labs} labs, {n_q} preguntas, {n_act} actividades.',
        '-- Generado por backend/database/content/build.py — no editar a mano: edita la',
        '-- definición del curso y vuelve a generar. Requiere sync_course_content().',
        '-- ' + '=' * 77,
        'SELECT sync_course_content($curso$' + doc + '$curso$::jsonb);',
        '',
    ])
