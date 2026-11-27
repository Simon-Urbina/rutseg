"""
Genera el SQL de los cursos definidos como código.

    python3 build.py            # valida y escribe los archivos
    python3 build.py --check    # solo valida

Salidas:
  ../cursos/fundamentos-ciberseguridad.sql            semilla del curso (idempotente)
  ../migrations/2026-11-27_tanda2_fundamentos.sql     migración para bases existentes
"""
from __future__ import annotations

import sys
from pathlib import Path

from rutseg_content import SYNC_FUNCTION, course_sql, validate
from fundamentos import CURSO as FUNDAMENTOS

AQUI = Path(__file__).resolve().parent
CURSOS = AQUI.parent / 'cursos'
MIGRACIONES = AQUI.parent / 'migrations'

MOVER_MIMIKATZ = """
-- ── 1. Mimikatz pasa a Pentesting avanzado ─────────────────────────────────
-- Volcar credenciales de Windows no es tema de un curso para principiantes.
-- Los dos labs se mueven (con su progreso) a un módulo nuevo de Pentesting.
INSERT INTO course_modules (course_id, slug, title, description, position)
SELECT c.id, 'active-directory', 'Active Directory y credenciales en Windows',
  'Cómo se guardan y se roban las credenciales en un dominio Windows, y cómo se defiende un Active Directory.',
  COALESCE((SELECT MAX(position) FROM course_modules WHERE course_id = c.id AND position < 1000), 0) + 1
FROM courses c WHERE c.slug = 'pentesting-avanzado'
ON CONFLICT (course_id, slug) DO NOTHING;

UPDATE laboratories l SET module_id = ad.id, position = 1000 + l.position
FROM course_modules origen, courses cf, course_modules ad, courses cp
WHERE l.module_id = origen.id AND origen.course_id = cf.id AND cf.slug = 'fundamentos-ciberseguridad'
  AND ad.course_id = cp.id AND cp.slug = 'pentesting-avanzado' AND ad.slug = 'active-directory'
  AND l.slug IN ('mimikatz-intro', 'mimikatz-avanzado');

UPDATE laboratories l SET position = CASE l.slug WHEN 'mimikatz-intro' THEN 1 ELSE 2 END
FROM course_modules ad JOIN courses cp ON cp.id = ad.course_id
WHERE l.module_id = ad.id AND cp.slug = 'pentesting-avanzado' AND ad.slug = 'active-directory'
  AND l.slug IN ('mimikatz-intro', 'mimikatz-avanzado') AND l.position >= 1000;

-- Los puntos del lab siguen la dificultad de su nuevo curso (no cambia lo ya ganado)
UPDATE laboratories l SET points = recommended_lab_points(l.id)
FROM course_modules ad JOIN courses cp ON cp.id = ad.course_id
WHERE l.module_id = ad.id AND cp.slug = 'pentesting-avanzado' AND ad.slug = 'active-directory';
"""

CREDITOS = """
-- ── 3. Crédito: quien completó "reconocimiento-web" ya practicó curl ──────────
-- El lab antiguo tenía Gobuster y curl juntos; ahora curl es su propio lab.
-- Se marca completado con la misma fecha y nota, sin sumar puntos ni XP
-- (los triggers de puntos y de meta diaria se apagan solo durante el INSERT).
ALTER TABLE user_laboratory_progress DISABLE TRIGGER user_laboratory_progress_award_points_trg;
ALTER TABLE user_laboratory_progress DISABLE TRIGGER user_laboratory_progress_daily_xp_trg;

WITH origen AS (
  SELECT p.* FROM user_laboratory_progress p
  JOIN laboratories l ON l.id = p.laboratory_id
  JOIN course_modules cm ON cm.id = l.module_id JOIN courses c ON c.id = cm.course_id
  WHERE c.slug = 'fundamentos-ciberseguridad' AND l.slug = 'reconocimiento-web' AND p.status = 'completed'
), destino AS (
  SELECT l.id FROM laboratories l JOIN course_modules cm ON cm.id = l.module_id JOIN courses c ON c.id = cm.course_id
  WHERE c.slug = 'fundamentos-ciberseguridad' AND l.slug = 'cabeceras-con-curl'
), nuevos AS (
  INSERT INTO user_laboratory_progress (user_id, laboratory_id, status, attempts_count, best_score_percent,
    last_score_percent, completed_at, last_submission_at)
  SELECT o.user_id, d.id, 'completed', 0, o.best_score_percent, o.last_score_percent, o.completed_at, o.last_submission_at
  FROM origen o CROSS JOIN destino d
  ON CONFLICT (user_id, laboratory_id) DO NOTHING
  RETURNING 1
)
INSERT INTO _creditos SELECT COUNT(*) FROM nuevos;

ALTER TABLE user_laboratory_progress ENABLE TRIGGER user_laboratory_progress_award_points_trg;
ALTER TABLE user_laboratory_progress ENABLE TRIGGER user_laboratory_progress_daily_xp_trg;
"""

ENCABEZADO = """-- =============================================================================
-- 2026-11-27 — Remodelación, tanda 2: Fundamentos de Ciberseguridad
--
--   Curso modelo de la remodelación: 3 módulos y 11 labs cortos, cada uno con
--   objetivo, escenario en el Campus RutSeg, concepto, ejemplo, práctica,
--   errores comunes e idea clave. 5 preguntas de opción múltiple con opciones
--   de largo parecido y al menos una actividad interactiva por lab.
--
--   1) Los labs de Mimikatz pasan a Pentesting avanzado (módulo nuevo
--      "Active Directory y credenciales en Windows"), con su progreso.
--   2) Contenido nuevo del curso. Lo genera backend/database/content/build.py;
--      es el mismo SQL de cursos/fundamentos-ciberseguridad.sql.
--   3) Crédito: quien completó "reconocimiento-web" recibe completado el lab
--      nuevo "cabeceras-con-curl", sin puntos extra.
--
-- Idempotente. Puntos de usuarios y certificados no cambian; los labs
-- completados solo aumentan en los créditos del paso 3.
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
  RAISE NOTICE 'Tanda 2 aplicada: % créditos de cabeceras-con-curl.', c;
END $$;

COMMIT;
"""


def main() -> int:
    errores = validate(FUNDAMENTOS)
    if errores:
        print('Contenido inválido:\n  ' + '\n  '.join(errores))
        return 1
    n_labs = sum(len(m.labs) for m in FUNDAMENTOS.modules)
    print(f'{FUNDAMENTOS.slug}: {len(FUNDAMENTOS.modules)} módulos, {n_labs} labs — válido')
    if '--check' in sys.argv:
        return 0

    sql = course_sql(FUNDAMENTOS)
    (CURSOS / 'fundamentos-ciberseguridad.sql').write_text(
        'BEGIN;\n' + SYNC_FUNCTION + MOVER_MIMIKATZ + '\n' + sql + '\nCOMMIT;\n', encoding='utf-8')
    migracion = ENCABEZADO + SYNC_FUNCTION + MOVER_MIMIKATZ + '\n-- ── 2. Contenido del curso ──────────────────────────────────────────────────\n' \
        + sql + CREDITOS + CIERRE
    (MIGRACIONES / '2026-11-27_tanda2_fundamentos.sql').write_text(migracion, encoding='utf-8')
    print('Escritos: cursos/fundamentos-ciberseguridad.sql y migrations/2026-11-27_tanda2_fundamentos.sql')
    return 0


if __name__ == '__main__':
    sys.exit(main())
