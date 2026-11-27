"""
Genera el SQL de la tanda 3 (Redes y criptografía + Pentesting avanzado).

    python3 build3.py --check    # solo valida
    python3 build3.py            # escribe los seeds y la migración

Salidas:
  ../cursos/redes-criptografia.sql
  ../cursos/pentesting-avanzado.sql
  ../migrations/2026-11-27_tanda3_redes_pentesting.sql
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

from rutseg_content import SYNC_FUNCTION, course_json, validate
from redes import CURSO as REDES
from pentest import CURSO as PENTEST

AQUI = Path(__file__).resolve().parent
CURSOS = AQUI.parent / 'cursos'
MIGRACIONES = AQUI.parent / 'migrations'

# Labs partidos: quien completó el origen recibe completado el destino, sin puntos extra.
CREDITOS = [
    ('pentesting-avanzado', 'path-hijacking-cronjobs', 'cron-jobs-inseguros'),
    ('pentesting-avanzado', 'reverse-shell-persistencia', 'persistencia-linux'),
]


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


def lit(s: str) -> str:
    return "'" + s.replace("'", "''") + "'"


ENCABEZADO = """-- =============================================================================
-- 2026-11-27 — Remodelación, tanda 3: Redes y criptografía + Pentesting avanzado
--
--   Redes y criptografía: 3 módulos, 8 labs. Nuevo módulo "Protocolos por dentro"
--   (TCP/escaneos, DNS/túneles, TLS). Se amplían tráfico (visor de paquetes) y
--   criptografía (se añade asimétrica y firmas).
--   Pentesting avanzado: 4 módulos, 11 labs. Se parten PATH/cron y reverse/
--   persistencia; buffer overflow pasa a su módulo "Memoria y desbordamientos"
--   (visualizador de memoria + protecciones); Active Directory crece a 4 labs
--   con Kerberos, robo de credenciales, Pass-the-Hash/Kerberoasting y defensa.
--
--   Lo genera backend/database/content/build3.py. Requiere sync_course_content().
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
  RAISE NOTICE 'Tanda 3 aplicada: % créditos por labs partidos.', c;
END $$;

COMMIT;
"""


def main() -> int:
    for curso in (REDES, PENTEST):
        errs = validate(curso)
        if errs:
            print('Contenido inválido:\n  ' + '\n  '.join(errs))
            return 1
        print(f'{curso.slug}: {len(curso.modules)} módulos, {sum(len(m.labs) for m in curso.modules)} labs — válido')
    if '--check' in sys.argv:
        return 0

    for curso in (REDES, PENTEST):
        (CURSOS / f'{curso.slug}.sql').write_text('BEGIN;\n' + doc_literal(curso) + '\nCOMMIT;\n', encoding='utf-8')

    amplia_tipos = ("\n-- Amplía los tipos de actividad a los dos nuevos (visor de paquetes y memoria)\n"
                    "ALTER TABLE question_activities DROP CONSTRAINT IF EXISTS question_activities_type_chk;\n"
                    "ALTER TABLE question_activities ADD CONSTRAINT question_activities_type_chk\n"
                    "  CHECK (activity_type IN ('terminal', 'code_review', 'classify', 'order', 'http', 'log', 'packets', 'memory'));\n")
    partes = [ENCABEZADO, SYNC_FUNCTION, amplia_tipos,
              '\n-- ── Redes y criptografía ───────────────────────────────────────────────────\n',
              doc_literal(REDES),
              '\n-- ── Pentesting avanzado ────────────────────────────────────────────────────\n',
              doc_literal(PENTEST),
              '\n-- ── Créditos por labs partidos (triggers de puntos y XP apagados) ───────────\n',
              'ALTER TABLE user_laboratory_progress DISABLE TRIGGER user_laboratory_progress_award_points_trg;',
              'ALTER TABLE user_laboratory_progress DISABLE TRIGGER user_laboratory_progress_daily_xp_trg;']
    for c in CREDITOS:
        partes.append(credito_sql(*c))
    partes += ['\nALTER TABLE user_laboratory_progress ENABLE TRIGGER user_laboratory_progress_award_points_trg;',
               'ALTER TABLE user_laboratory_progress ENABLE TRIGGER user_laboratory_progress_daily_xp_trg;',
               CIERRE]
    (MIGRACIONES / '2026-11-27_tanda3_redes_pentesting.sql').write_text('\n'.join(partes), encoding='utf-8')
    print('Escrita la migración de la tanda 3.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
