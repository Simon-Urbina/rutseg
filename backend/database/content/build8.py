"""
Genera el SQL de la tanda 8 (OWASP A09 Registro y alertas + A10 Condiciones excepcionales).

    python3 build8.py --check    # solo valida
    python3 build8.py            # escribe los seeds y la migración

Salidas:
  ../cursos/owasp9_logging.sql
  ../cursos/owasp10_excepciones.sql
  ../migrations/2026-11-28_tanda8_owasp_a09_a10.sql
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

from rutseg_content import SYNC_FUNCTION, course_json, validate
from a09 import CURSO as A09
from a10 import CURSO as A10

AQUI = Path(__file__).resolve().parent
CURSOS = AQUI.parent / 'cursos'
MIGRACIONES = AQUI.parent / 'migrations'

SEEDS = {A09.slug: 'owasp9_logging.sql', A10.slug: 'owasp10_excepciones.sql'}

# Labs partidos: quien completó el origen recibe completado el destino, sin puntos extra.
# En A09 y A10 no había avance de estudiantes: no hay créditos por labs partidos.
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
-- 2026-11-28 — Remodelación, tanda 8: OWASP A09 + A10 (última tanda)
--
--   A09 Registro y alertas: 3 módulos, 6 labs (antes 4). Nuevos: datos sensibles
--   y formato de los registros, y centralizar, conservar y responder. La
--   inyección en registros ya no usa httpbin.org (Campus simulado y Log4Shell).
--   A10 Condiciones excepcionales: 3 módulos, 6 labs (antes 4). Nuevos:
--   transacciones y estados a medias, y probar lo inesperado (pruebas
--   negativas, fuzzing e inyección de fallas). Sin httpbin.org.
--   Sin créditos: nadie tenía avance en estos cursos.
--
--   Lo genera backend/database/content/build8.py. Requiere sync_course_content().
--
-- Idempotente. Puntos de usuarios y certificados no cambian; los labs completados
-- solo aumentan en los créditos por labs partidos.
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
  RAISE NOTICE 'Tanda 8 aplicada: % créditos por labs partidos.', c;
END $$;

COMMIT;
"""


def main() -> int:
    for curso in (A09, A10):
        errs = validate(curso)
        if errs:
            print('Contenido inválido:\n  ' + '\n  '.join(errs))
            return 1
        labs = sum(len(m.labs) for m in curso.modules)
        acts = sum(1 for m in curso.modules for l in m.labs for q in l.questions if q.activity)
        print(f'{curso.slug}: {len(curso.modules)} módulos, {labs} labs, {acts} actividades — válido')
    if '--check' in sys.argv:
        return 0

    for curso in (A09, A10):
        (CURSOS / SEEDS[curso.slug]).write_text('BEGIN;\n' + doc_literal(curso) + '\nCOMMIT;\n', encoding='utf-8')

    partes = [ENCABEZADO, SYNC_FUNCTION,
              '\n-- ── OWASP A09: Registro y alertas ─────────────────────────────────────────\n',
              doc_literal(A09),
              '\n-- ── OWASP A10: Condiciones excepcionales ──────────────────────────────────\n',
              doc_literal(A10),
              '\n-- ── Créditos por labs partidos (triggers de puntos y XP apagados) ───────────\n',
              'ALTER TABLE user_laboratory_progress DISABLE TRIGGER user_laboratory_progress_award_points_trg;',
              'ALTER TABLE user_laboratory_progress DISABLE TRIGGER user_laboratory_progress_daily_xp_trg;']
    for c in CREDITOS:
        partes.append(credito_sql(*c))
    partes += ['\nALTER TABLE user_laboratory_progress ENABLE TRIGGER user_laboratory_progress_award_points_trg;',
               'ALTER TABLE user_laboratory_progress ENABLE TRIGGER user_laboratory_progress_daily_xp_trg;',
               CIERRE]
    (MIGRACIONES / '2026-11-28_tanda8_owasp_a09_a10.sql').write_text('\n'.join(partes), encoding='utf-8')
    print('Escrita la migración de la tanda 8.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
