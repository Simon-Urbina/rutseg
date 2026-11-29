-- =============================================================================
-- 2026-11-29 — §8 Foro: moderación y categorías
--
--   1) forum_comments: hidden_at / hidden_reason (oculto mientras se revisa) y
--      course_id / laboratory_id (etiqueta opcional de los hilos; las respuestas no la llevan).
--   2) forum_reports: un reporte por persona y comentario, con motivo. Cuando 3 personas
--      distintas tienen un reporte abierto sobre el mismo comentario, se oculta solo hasta
--      que el admin lo revise (restaurar, borrar o descartar).
--   3) forum_bans: baneo solo del foro, con motivo y fecha de fin (NULL = permanente).
--   El límite de publicaciones (3/min y 30/día; cuentas de menos de 24 h: 1/min y 10/día)
--   lo aplica el backend contando en forum_comments.
--   Tablas con RLS activo y sin políticas, como las demás: solo el backend las usa.
-- Idempotente.
-- =============================================================================
BEGIN;

-- ── 1. Comentarios: oculto y etiquetas ───────────────────────────────────────
ALTER TABLE forum_comments
  ADD COLUMN IF NOT EXISTS hidden_at     timestamptz,
  ADD COLUMN IF NOT EXISTS hidden_reason text,
  ADD COLUMN IF NOT EXISTS course_id     uuid REFERENCES courses(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS laboratory_id uuid REFERENCES laboratories(id) ON DELETE SET NULL;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'forum_comments_hidden_reason_chk') THEN
    ALTER TABLE forum_comments ADD CONSTRAINT forum_comments_hidden_reason_chk
      CHECK (hidden_reason IS NULL OR hidden_reason IN ('reportes', 'admin'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_forum_comments_course ON forum_comments(course_id) WHERE parent_id IS NULL;
CREATE INDEX IF NOT EXISTS idx_forum_comments_lab    ON forum_comments(laboratory_id) WHERE parent_id IS NULL;
CREATE INDEX IF NOT EXISTS idx_forum_comments_user_created ON forum_comments(user_id, created_at DESC);

-- Solo los hilos llevan etiqueta, y un lab etiquetado tiene que ser del curso etiquetado
CREATE OR REPLACE FUNCTION trg_forum_tag_check()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.parent_id IS NOT NULL THEN
    NEW.course_id := NULL;
    NEW.laboratory_id := NULL;
    RETURN NEW;
  END IF;
  IF NEW.laboratory_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM laboratories l JOIN course_modules m ON m.id = l.module_id
    WHERE l.id = NEW.laboratory_id AND m.course_id = NEW.course_id
  ) THEN
    RAISE EXCEPTION 'El laboratorio no pertenece al curso del hilo' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS forum_comments_tag_check ON forum_comments;
CREATE TRIGGER forum_comments_tag_check
BEFORE INSERT OR UPDATE OF course_id, laboratory_id, parent_id ON forum_comments
FOR EACH ROW EXECUTE FUNCTION trg_forum_tag_check();

-- ── 2. Reportes ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS forum_reports (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  comment_id  uuid        NOT NULL REFERENCES forum_comments(id) ON DELETE CASCADE,
  reporter_id uuid        REFERENCES users(id) ON DELETE SET NULL,
  reason      text        NOT NULL CHECK (reason IN ('spam', 'ofensivo', 'spoiler', 'fuera_de_tema', 'otro')),
  detail      text        CHECK (detail IS NULL OR char_length(detail) <= 300),
  created_at  timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz,
  resolution  text        CHECK (resolution IS NULL OR resolution IN ('restaurado', 'borrado', 'descartado')),
  resolved_by uuid        REFERENCES users(id) ON DELETE SET NULL,
  UNIQUE (comment_id, reporter_id)
);
CREATE INDEX IF NOT EXISTS idx_forum_reports_open ON forum_reports(comment_id) WHERE resolved_at IS NULL;
REVOKE ALL ON TABLE forum_reports FROM anon, authenticated;
ALTER TABLE forum_reports ENABLE ROW LEVEL SECURITY;

-- Con 3 personas distintas reportándolo (reportes abiertos), el comentario se oculta solo
CREATE OR REPLACE FUNCTION trg_forum_auto_hide()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  UPDATE forum_comments
     SET hidden_at = now(), hidden_reason = 'reportes'
   WHERE id = NEW.comment_id
     AND hidden_at IS NULL
     AND deleted_at IS NULL
     AND (SELECT count(DISTINCT reporter_id) FROM forum_reports
           WHERE comment_id = NEW.comment_id AND resolved_at IS NULL) >= 3;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS forum_reports_auto_hide ON forum_reports;
CREATE TRIGGER forum_reports_auto_hide
AFTER INSERT ON forum_reports
FOR EACH ROW EXECUTE FUNCTION trg_forum_auto_hide();

-- ── 3. Baneos del foro ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS forum_bans (
  id         uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  banned_by  uuid        REFERENCES users(id) ON DELETE SET NULL,
  reason     text        NOT NULL CHECK (char_length(reason) BETWEEN 3 AND 300),
  created_at timestamptz NOT NULL DEFAULT now(),
  ends_at    timestamptz,                -- NULL = permanente
  lifted_at  timestamptz,
  lifted_by  uuid        REFERENCES users(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS idx_forum_bans_active ON forum_bans(user_id) WHERE lifted_at IS NULL;
REVOKE ALL ON TABLE forum_bans FROM anon, authenticated;
ALTER TABLE forum_bans ENABLE ROW LEVEL SECURITY;

COMMIT;
