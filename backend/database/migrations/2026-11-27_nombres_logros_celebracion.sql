-- =============================================================================
-- 2026-11-27 — Nombres con sabor para los logros + insignias "sin ver"
--
--   1) Los logros pasan a nombres de La Ruta: Primer tramo, Jornada cumplida,
--      Siete soles, Luna llena, Cien días de camino, Primera cumbre y
--      Cordillera OWASP (los slugs no cambian).
--   2) user_badges.seen_at: cuándo vio el usuario la celebración de esa
--      insignia. Las ya ganadas quedan sin ver, para que quien vuelva a
--      entrar las celebre una vez.
--
-- Idempotente. No toca puntos, progreso ni XP.
-- =============================================================================
BEGIN;

UPDATE badges AS b SET name = v.name, description = v.description
FROM (VALUES
  ('primer-laboratorio',   'Primer tramo',        'Aprobaste tu primer laboratorio: arrancó tu ruta.'),
  ('meta-cumplida',        'Jornada cumplida',    'Cumpliste tu meta diaria por primera vez.'),
  ('racha-7',              'Siete soles',         'Practicaste 7 días seguidos.'),
  ('racha-30',             'Luna llena',          'Practicaste 30 días seguidos: una luna completa.'),
  ('racha-100',            'Cien días de camino', 'Practicaste 100 días seguidos.'),
  ('primer-curso',         'Primera cumbre',      'Terminaste todos los laboratorios de un curso y ganaste tu certificado.'),
  ('owasp-top10-completo', 'Cordillera OWASP',    'Completaste los 10 cursos del OWASP Top 10:2025.')
) AS v(slug, name, description)
WHERE b.slug = v.slug;

ALTER TABLE user_badges ADD COLUMN IF NOT EXISTS seen_at TIMESTAMPTZ;
CREATE INDEX IF NOT EXISTS idx_user_badges_unseen ON user_badges(user_id) WHERE seen_at IS NULL;

COMMIT;
