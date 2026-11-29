"""
Genera el SQL del lab de entrada de A01: "Del Top 10:2021 al 2025: qué cambió" (§7).

    python3 build9.py --check    # solo valida
    python3 build9.py            # escribe el seed de A01, la migración y el parche corto

Salidas:
  ../cursos/owasp1_controlAccess.sql
  ../migrations/2026-11-28_a01_cambios_2021_2025.sql     (canónica: sincroniza A01 completo)
  ../migrations/2026-11-28_a01_cambios_2021_2025_parche.sql  (lo mismo, solo el lab nuevo; se
      aplicó así en producción porque es mucho más corto, y verifica que A01 quede igual a la definición)
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

from rutseg_content import SYNC_FUNCTION, course_json, validate
from a01 import CURSO as A01

AQUI = Path(__file__).resolve().parent
CURSOS = AQUI.parent / 'cursos'
MIGRACIONES = AQUI.parent / 'migrations'

SEEDS = {A01.slug: 'owasp1_controlAccess.sql'}
NUEVO = 'que-cambio-del-2021-al-2025'

# Lab nuevo de contenido: no se da por completado a nadie (no hay créditos).
CREDITOS = []


def lit(s: str) -> str:
    return "'" + s.replace("'", "''") + "'"


def doc_literal(curso) -> str:
    doc = json.dumps(course_json(curso), ensure_ascii=False, separators=(',', ':'))
    assert '$curso$' not in doc
    return f'SELECT sync_course_content($curso${doc}$curso$::jsonb);'


def credito_sql(curso_slug, origen, destino) -> str:
    return f"""
-- Crédito: quien completó {origen} recibe completado {destino}
WITH origen AS (
  SELECT p.* FROM user_laboratory_progress p
  JOIN laboratories l ON l.id = p.laboratory_id
  JOIN course_modules cm ON cm.id = l.module_id JOIN courses c ON c.id = cm.course_id
  WHERE c.slug = {lit(curso_slug)} AND l.slug = {lit(origen)} AND p.status = 'completed'
), destino AS (
  SELECT l.id FROM laboratories l JOIN course_modules cm ON cm.id = l.module_id JOIN courses c ON c.id = cm.course_id
  WHERE c.slug = {lit(curso_slug)} AND l.slug = {lit(destino)}
), nuevos AS (
  INSERT INTO user_laboratory_progress (user_id, laboratory_id, status, attempts_count, best_score_percent,
    last_score_percent, completed_at, last_submission_at)
  SELECT o.user_id, d.id, 'completed', 0, o.best_score_percent, o.last_score_percent, o.completed_at, o.last_submission_at
  FROM origen o CROSS JOIN destino d
  ON CONFLICT (user_id, laboratory_id) DO NOTHING
  RETURNING 1
)
INSERT INTO _creditos SELECT COUNT(*) FROM nuevos;"""


ENCABEZADO = """-- =============================================================================
-- 2026-11-28 — A01: lab de entrada "Del Top 10:2021 al 2025: qué cambió" (§7)
--
--   Primer lab del módulo 1 de A01: qué cambió entre las listas (2 categorías
--   nuevas, SSRF dentro de A01, renombres de A07 y A09 y los movimientos de
--   puesto), con una actividad de clasificar. Los demás labs de A01 no cambian.
--   Sin créditos: es contenido nuevo. Nadie tenía el certificado de A01.
--
--   Lo genera backend/database/content/build9.py. Requiere sync_course_content().
--
-- Idempotente. Puntos de usuarios, labs completados y certificados no cambian.
-- =============================================================================
BEGIN;

CREATE TEMP TABLE _antes ON COMMIT DROP AS
SELECT
  (SELECT COUNT(*) FROM user_laboratory_progress WHERE status = 'completed') AS labs_completados,
  (SELECT COALESCE(SUM(points), 0) FROM users)                              AS puntos_usuarios,
  (SELECT COUNT(*) FROM certificates)                                       AS certificados;
CREATE TEMP TABLE _creditos (n bigint) ON COMMIT DROP;
"""

CIERRE = """
-- ── Verificación ─────────────────────────────────────────────────────────────
DO $$
DECLARE a record; c bigint;
BEGIN
  SELECT * INTO a FROM _antes;
  SELECT COALESCE(SUM(n), 0) INTO c FROM _creditos;
  IF a.labs_completados + c <> (SELECT COUNT(*) FROM user_laboratory_progress WHERE status = 'completed')
     OR a.puntos_usuarios <> (SELECT COALESCE(SUM(points), 0) FROM users)
     OR a.certificados <> (SELECT COUNT(*) FROM certificates) THEN
    RAISE EXCEPTION 'La migración cambió progreso, puntos o certificados más de lo previsto; se revierte.';
  END IF;
  RAISE NOTICE 'Lab de entrada de A01 aplicado.';
END $$;

COMMIT;
"""


def q(v) -> str:
    return 'NULL' if v is None else lit(v)


def jb(v) -> str:
    doc = json.dumps(v, ensure_ascii=False, separators=(',', ':'))
    assert '$j$' not in doc
    return f'$j${doc}$j$::jsonb'


def parche_sql(curso) -> str:
    """El lab nuevo con las mismas reglas de sync_course_content, más una verificación de A01 entero."""
    c = course_json(curso)
    mod_i, mod = next((i, m) for i, m in enumerate(c['modules']) if any(l['slug'] == NUEVO for l in m['labs']))
    pos, lab = next((i + 1, l) for i, l in enumerate(mod['labs']) if l['slug'] == NUEVO)
    orden = [l['slug'] for m in c['modules'] for l in m['labs']]
    p = [f"""-- Parche corto (aplicado en producción): solo el lab {NUEVO} de {c['slug']}.
-- Equivale a la migración canónica 2026-11-28_a01_cambios_2021_2025.sql. Lo genera build9.py.
DO $parche$
DECLARE v_mod uuid; v_lab uuid; v_q uuid; v_ok boolean;
BEGIN
  SELECT cm.id INTO v_mod FROM course_modules cm JOIN courses co ON co.id = cm.course_id
  WHERE co.slug = {lit(c['slug'])} AND cm.slug = {lit(mod['slug'])};
  IF v_mod IS NULL THEN RAISE EXCEPTION 'No existe el módulo {mod['slug']}'; END IF;

  IF NOT EXISTS (SELECT 1 FROM laboratories WHERE module_id = v_mod AND slug = {lit(NUEVO)}) THEN
    -- Correr los labs del módulo desde la posición {pos} (en dos pasos, por el índice único)
    UPDATE laboratories SET position = position + 1000 WHERE module_id = v_mod AND position >= {pos};
    UPDATE laboratories SET position = position - 999 WHERE module_id = v_mod AND position >= 1000;
  END IF;

  INSERT INTO laboratories (module_id, slug, title, content_markdown, position, estimated_minutes,
    quiz_questions_required, points, is_published, ethics_notice)
  VALUES (v_mod, {lit(lab['slug'])}, {lit(lab['title'])}, {lit(lab['content'])}, {pos}, 10, {len(lab['questions'])}, 100,
    {'TRUE' if lab.get('published', True) else 'FALSE'}, {'TRUE' if lab.get('ethics') else 'FALSE'})
  ON CONFLICT (module_id, slug) DO UPDATE SET title = EXCLUDED.title, content_markdown = EXCLUDED.content_markdown,
    position = EXCLUDED.position, is_published = EXCLUDED.is_published, ethics_notice = EXCLUDED.ethics_notice
  RETURNING id INTO v_lab;
"""]
    for n, qu in enumerate(lab['questions'], 1):
        a = qu.get('activity')
        p.append(f"""
  INSERT INTO laboratory_questions (laboratory_id, question_order, question_type, question_text, explanation)
  VALUES (v_lab, {n}, {"'multiple_choice'" if a is None else "'activity_response'"}, {lit(qu['text'])}, {lit(qu['explanation'])})
  ON CONFLICT (laboratory_id, question_order) DO UPDATE SET question_type = EXCLUDED.question_type,
    question_text = EXCLUDED.question_text, explanation = EXCLUDED.explanation
  RETURNING id INTO v_q;""")
        if a is None:
            vals = ', '.join(f"(v_q, {k}, {lit(t)}, {'TRUE' if ok else 'FALSE'})" for k, (t, ok) in enumerate(qu['options'], 1))
            p.append(f"""  DELETE FROM question_activities WHERE question_id = v_q;
  INSERT INTO laboratory_question_options (question_id, option_order, option_text, is_correct) VALUES {vals}
  ON CONFLICT (question_id, option_order) DO UPDATE SET option_text = EXCLUDED.option_text, is_correct = EXCLUDED.is_correct;""")
        else:
            expected = a['expected'] if a['type'] == 'terminal' else a['type']
            accepted = a.get('accepted') or []
            arr = 'ARRAY[' + ', '.join(lit(x) for x in accepted) + ']::text[]' if accepted else "'{}'::text[]"
            p.append(f"""  DELETE FROM laboratory_question_options WHERE question_id = v_q;
  INSERT INTO question_activities (question_id, title, instructions_markdown, expected_action_key, success_feedback,
    is_published, activity_type, config, solution, accepted_action_keys, hint)
  VALUES (v_q, {lit(a['title'])}, {lit(a['instructions'])}, {lit(expected)}, {lit(a['success'])}, TRUE, {lit(a['type'])},
    {jb(a.get('config') or {})}, {jb(a.get('solution') or {})}, {arr}, {q(a.get('hint'))})
  ON CONFLICT (question_id) DO UPDATE SET title = EXCLUDED.title, instructions_markdown = EXCLUDED.instructions_markdown,
    expected_action_key = EXCLUDED.expected_action_key, success_feedback = EXCLUDED.success_feedback, is_published = TRUE,
    activity_type = EXCLUDED.activity_type, config = EXCLUDED.config, solution = EXCLUDED.solution,
    accepted_action_keys = EXCLUDED.accepted_action_keys, hint = EXCLUDED.hint;""")
    p.append(f"""
  DELETE FROM laboratory_questions WHERE laboratory_id = v_lab AND question_order > {len(lab['questions'])};
  UPDATE laboratories SET quiz_questions_required = {len(lab['questions'])},
    estimated_minutes = estimate_lab_minutes(v_lab), points = recommended_lab_points(v_lab) WHERE id = v_lab;
  UPDATE courses SET content_reviewed_at = (now() AT TIME ZONE 'America/Bogota')::date WHERE slug = {lit(c['slug'])};

  -- Verificación: A01 queda con los labs de la definición, en su orden, y el lab nuevo con sus {len(lab['questions'])} preguntas
  SELECT array_agg(l.slug::text ORDER BY cm.position, l.position) = ARRAY[{', '.join(lit(x) for x in orden)}]::text[] INTO v_ok
  FROM laboratories l JOIN course_modules cm ON cm.id = l.module_id JOIN courses co ON co.id = cm.course_id
  WHERE co.slug = {lit(c['slug'])};
  IF NOT v_ok THEN RAISE EXCEPTION 'A01 no quedó con los labs de la definición'; END IF;
  IF (SELECT COUNT(*) FROM laboratory_questions WHERE laboratory_id = v_lab) <> {len(lab['questions'])}
     OR (SELECT COUNT(*) FROM laboratory_question_options o JOIN laboratory_questions lq ON lq.id = o.question_id
         WHERE lq.laboratory_id = v_lab) <> {sum(len(qu['options']) for qu in lab['questions'] if not qu.get('activity'))} THEN
    RAISE EXCEPTION 'El lab nuevo no quedó completo';
  END IF;
END $parche$;
""")
    return '\n'.join(p)


def main() -> int:
    for curso in (A01,):
        errs = validate(curso)
        if errs:
            print('Contenido inválido:\n  ' + '\n  '.join(errs))
            return 1
        labs = sum(len(m.labs) for m in curso.modules)
        acts = sum(1 for m in curso.modules for l in m.labs for q in l.questions if q.activity)
        print(f'{curso.slug}: {len(curso.modules)} módulos, {labs} labs, {acts} actividades — válido')
    if '--check' in sys.argv:
        return 0

    for curso in (A01,):
        (CURSOS / SEEDS[curso.slug]).write_text('BEGIN;\n' + doc_literal(curso) + '\nCOMMIT;\n', encoding='utf-8')

    partes = [ENCABEZADO, SYNC_FUNCTION,
              '\n-- ── OWASP A01: Control de acceso roto ─────────────────────────────────────\n',
              doc_literal(A01),
              CIERRE]
    (MIGRACIONES / '2026-11-28_a01_cambios_2021_2025.sql').write_text('\n'.join(partes), encoding='utf-8')
    (MIGRACIONES / '2026-11-28_a01_cambios_2021_2025_parche.sql').write_text(parche_sql(A01), encoding='utf-8')
    print('Escritas la migración y el parche del lab de entrada de A01.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
