"""
Genera el SQL del curso nuevo "Ética y legislación en ciberseguridad" (§14).

    python3 build10.py --check    # solo valida
    python3 build10.py            # escribe el seed y la migración

Salidas:
  ../cursos/etica-legislacion.sql
  ../migrations/2026-11-29_curso_etica_legislacion.sql

Es un curso nuevo: nadie tiene avance en él, así que no hay créditos por labs partidos.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

from rutseg_content import SYNC_FUNCTION, course_json, validate
from etica import CURSO

AQUI = Path(__file__).resolve().parent
CURSOS = AQUI.parent / 'cursos'
MIGRACIONES = AQUI.parent / 'migrations'
SEED = 'etica-legislacion.sql'
MIGRACION = '2026-11-29_curso_etica_legislacion.sql'


def doc_literal(curso) -> str:
    doc = json.dumps(course_json(curso), ensure_ascii=False, separators=(',', ':'))
    assert '$curso$' not in doc
    return f'SELECT sync_course_content($curso${doc}$curso$::jsonb);'


ENCABEZADO = """-- =============================================================================
-- 2026-11-29 — Curso nuevo (§14): Ética y legislación en ciberseguridad
--
--   Principiante, 3 módulos, 10 labs: las reglas del oficio (códigos de ética,
--   Ley 1273 de 2009, Ley 2502 de 2025 y tratados, datos personales), autorización
--   y alcance (carta, alcance y nube, evidencias) y reportar y divulgar (CVE y
--   ColCERT, bug bounty y puerto seguro, caso final). Normas revisadas el 2026-11-29.
--
--   Lo genera backend/database/content/build10.py. Requiere sync_course_content().
--
-- Idempotente. No toca el progreso, los puntos ni los certificados de nadie.
-- =============================================================================
BEGIN;

CREATE TEMP TABLE _antes ON COMMIT DROP AS
SELECT
  (SELECT COUNT(*) FROM user_laboratory_progress WHERE status = 'completed') AS labs_completados,
  (SELECT COALESCE(SUM(points), 0) FROM users)                              AS puntos_usuarios,
  (SELECT COUNT(*) FROM certificates)                                       AS certificados;
"""

CIERRE = """
-- ── Verificación ─────────────────────────────────────────────────────────────
DO $$
DECLARE a record;
BEGIN
  SELECT * INTO a FROM _antes;
  IF a.labs_completados <> (SELECT COUNT(*) FROM user_laboratory_progress WHERE status = 'completed')
     OR a.puntos_usuarios <> (SELECT COALESCE(SUM(points), 0) FROM users)
     OR a.certificados <> (SELECT COUNT(*) FROM certificates) THEN
    RAISE EXCEPTION 'La migración cambió progreso, puntos o certificados; se revierte.';
  END IF;
  RAISE NOTICE 'Curso de Ética y legislación aplicado: % labs.',
    (SELECT COUNT(*) FROM laboratories l JOIN course_modules cm ON cm.id = l.module_id
     JOIN courses c ON c.id = cm.course_id WHERE c.slug = 'etica-legislacion-ciberseguridad');
END $$;

COMMIT;
"""


def main() -> int:
    errs = validate(CURSO)
    if errs:
        print('Contenido inválido:\n  ' + '\n  '.join(errs))
        return 1
    labs = sum(len(m.labs) for m in CURSO.modules)
    preguntas = sum(len(l.questions) for m in CURSO.modules for l in m.labs)
    acts = sum(1 for m in CURSO.modules for l in m.labs for q in l.questions if q.activity)
    print(f'{CURSO.slug}: {len(CURSO.modules)} módulos, {labs} labs, {preguntas} preguntas, {acts} actividades — válido')
    if '--check' in sys.argv:
        return 0

    (CURSOS / SEED).write_text('BEGIN;\n' + doc_literal(CURSO) + '\nCOMMIT;\n', encoding='utf-8')
    partes = [ENCABEZADO, SYNC_FUNCTION,
              '\n-- ── Ética y legislación en ciberseguridad ─────────────────────────────────\n',
              doc_literal(CURSO), CIERRE]
    (MIGRACIONES / MIGRACION).write_text('\n'.join(partes), encoding='utf-8')
    print(f'Escritos cursos/{SEED} y migrations/{MIGRACION}.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
