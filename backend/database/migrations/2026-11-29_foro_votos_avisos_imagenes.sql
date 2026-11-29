-- =============================================================================
-- 2026-11-29 — §8 Foro: votos "útil", respuesta aceptada, avisos e imágenes
--
--   1) forum_votes: un voto "útil" por persona y comentario; nunca en lo propio.
--   2) forum_comments.accepted_reply_id: la respuesta aceptada de un hilo (la marca el
--      autor del hilo o el admin; no puede ser una respuesta del propio autor del hilo).
--      La primera vez que se acepta una respuesta, su autor gana 15 XP del día (racha y
--      liga, no puntos del ranking), con un tope de 3 aceptadas con XP por día, y el logro
--      "Respuesta útil". forum_accepted_log guarda cada aceptación para no pagarla dos veces.
--   3) notifications: avisos de la campana (respuesta a tu hilo, mención, aceptada, voto).
--   4) forum_images: imágenes de los comentarios (bucket público "forum" de Supabase
--      Storage, WebP re-codificado por el backend, sin EXIF), con texto alternativo.
--   Tablas con RLS activo y sin políticas, como las demás: solo el backend las usa.
-- Idempotente.
-- =============================================================================
BEGIN;

-- ── 1. Votos ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS forum_votes (
  comment_id uuid        NOT NULL REFERENCES forum_comments(id) ON DELETE CASCADE,
  user_id    uuid        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (comment_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_forum_votes_comment ON forum_votes(comment_id);
REVOKE ALL ON TABLE forum_votes FROM anon, authenticated;
ALTER TABLE forum_votes ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION trg_forum_vote_check()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM forum_comments WHERE id = NEW.comment_id AND user_id = NEW.user_id) THEN
    RAISE EXCEPTION 'No puedes votar tu propio comentario' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS forum_votes_check ON forum_votes;
CREATE TRIGGER forum_votes_check BEFORE INSERT ON forum_votes
FOR EACH ROW EXECUTE FUNCTION trg_forum_vote_check();

-- ── 2. Respuesta aceptada ────────────────────────────────────────────────────
ALTER TABLE forum_comments
  ADD COLUMN IF NOT EXISTS accepted_reply_id uuid REFERENCES forum_comments(id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS forum_accepted_log (
  reply_id    uuid        PRIMARY KEY REFERENCES forum_comments(id) ON DELETE CASCADE,
  user_id     uuid        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  accepted_at timestamptz NOT NULL DEFAULT now(),
  xp          integer     NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_forum_accepted_user ON forum_accepted_log(user_id, accepted_at);
REVOKE ALL ON TABLE forum_accepted_log FROM anon, authenticated;
ALTER TABLE forum_accepted_log ENABLE ROW LEVEL SECURITY;

-- Solo una respuesta (no borrada) del mismo hilo y que no sea del autor del hilo
CREATE OR REPLACE FUNCTION trg_forum_accept_check()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE v_author uuid;
BEGIN
  IF NEW.accepted_reply_id IS NULL OR NEW.accepted_reply_id IS NOT DISTINCT FROM OLD.accepted_reply_id THEN
    RETURN NEW;
  END IF;
  IF NEW.parent_id IS NOT NULL THEN
    RAISE EXCEPTION 'Solo los hilos tienen respuesta aceptada' USING ERRCODE = '23514';
  END IF;
  SELECT user_id INTO v_author FROM forum_comments
   WHERE id = NEW.accepted_reply_id AND parent_id = NEW.id AND deleted_at IS NULL;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Esa respuesta no es de este hilo' USING ERRCODE = '23514';
  END IF;
  IF v_author IS NOT NULL AND v_author = NEW.user_id THEN
    RAISE EXCEPTION 'No puedes aceptar tu propia respuesta' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS forum_comments_accept_check ON forum_comments;
CREATE TRIGGER forum_comments_accept_check BEFORE UPDATE OF accepted_reply_id ON forum_comments
FOR EACH ROW EXECUTE FUNCTION trg_forum_accept_check();

-- Premio: la primera vez que se acepta una respuesta; 15 XP, máximo 3 con XP por día
CREATE OR REPLACE FUNCTION trg_forum_accept_reward()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE v_author uuid; v_today integer; v_xp integer := 15;
BEGIN
  IF NEW.accepted_reply_id IS NULL OR NEW.accepted_reply_id IS NOT DISTINCT FROM OLD.accepted_reply_id THEN
    RETURN NEW;
  END IF;
  IF EXISTS (SELECT 1 FROM forum_accepted_log WHERE reply_id = NEW.accepted_reply_id) THEN
    RETURN NEW;
  END IF;
  SELECT user_id INTO v_author FROM forum_comments WHERE id = NEW.accepted_reply_id;
  IF v_author IS NULL THEN RETURN NEW; END IF;
  SELECT count(*) INTO v_today FROM forum_accepted_log
   WHERE user_id = v_author AND xp > 0 AND rutseg_day(accepted_at) = rutseg_day(now());
  IF v_today >= 3 THEN v_xp := 0; END IF;
  INSERT INTO forum_accepted_log (reply_id, user_id, accepted_at, xp) VALUES (NEW.accepted_reply_id, v_author, now(), v_xp);
  IF v_xp > 0 THEN
    PERFORM add_daily_xp(v_author, now(), v_xp, 0, 0, 0);   -- también otorga los logros
  ELSE
    PERFORM award_achievements(v_author);
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS forum_comments_accept_reward ON forum_comments;
CREATE TRIGGER forum_comments_accept_reward AFTER UPDATE OF accepted_reply_id ON forum_comments
FOR EACH ROW EXECUTE FUNCTION trg_forum_accept_reward();

-- Logro "Respuesta útil"
INSERT INTO badges (slug, name, description, league_tier, sort_order, category)
VALUES ('respuesta-util', 'Respuesta útil', 'Una de tus respuestas en el foro fue marcada como la aceptada.', NULL, 112, 'logro')
ON CONFLICT (slug) DO NOTHING;

-- ── 3. Avisos (campana) ──────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS notifications (
  id         uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind       text        NOT NULL CHECK (kind IN ('respuesta', 'mencion', 'aceptada', 'voto')),
  actor_id   uuid        REFERENCES users(id) ON DELETE CASCADE,
  comment_id uuid        REFERENCES forum_comments(id) ON DELETE CASCADE,
  thread_id  uuid        REFERENCES forum_comments(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  read_at    timestamptz,
  UNIQUE (user_id, kind, comment_id, actor_id)
);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_unread ON notifications(user_id) WHERE read_at IS NULL;
REVOKE ALL ON TABLE notifications FROM anon, authenticated;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- ── 4. Imágenes ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS forum_images (
  id           uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  comment_id   uuid        NOT NULL REFERENCES forum_comments(id) ON DELETE CASCADE,
  storage_path text        NOT NULL UNIQUE,
  alt          text        NOT NULL CHECK (char_length(alt) BETWEEN 1 AND 200),
  width        integer     NOT NULL,
  height       integer     NOT NULL,
  bytes        integer     NOT NULL,
  position     smallint    NOT NULL DEFAULT 1,
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_forum_images_comment ON forum_images(comment_id);
REVOKE ALL ON TABLE forum_images FROM anon, authenticated;
ALTER TABLE forum_images ENABLE ROW LEVEL SECURITY;

-- Bucket público de solo lectura: el backend sube con la llave de servicio
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('forum', 'forum', TRUE, 2097152, ARRAY['image/webp'])
ON CONFLICT (id) DO NOTHING;

-- award_achievements(): otorgar "Respuesta útil" (se inserta antes de "Guardián")
DO $$
DECLARE def text; anchor text := E'  INSERT INTO user_badges (user_id, badge_slug, earned_at)\n  SELECT p_user, ''guardian'', now()';
BEGIN
  def := pg_get_functiondef('award_achievements(uuid)'::regprocedure);
  IF position('respuesta-util' in def) = 0 THEN
    IF position(anchor in def) = 0 THEN
      RAISE EXCEPTION 'award_achievements cambió: no se encontró el bloque de Guardián';
    END IF;
    def := replace(def, anchor,
      E'  -- Respuesta útil: una de sus respuestas del foro fue aceptada\n'
      || E'  INSERT INTO user_badges (user_id, badge_slug, earned_at)\n'
      || E'  SELECT p_user, ''respuesta-util'', MIN(accepted_at)\n'
      || E'  FROM forum_accepted_log WHERE user_id = p_user\n'
      || E'  HAVING COUNT(*) > 0\n'
      || E'  ON CONFLICT DO NOTHING;\n\n'
      || anchor);
    EXECUTE def;
  END IF;
END $$;

COMMIT;
