-- =============================================================================
-- 2026-11-29 · §11 Accesibilidad: preferencias en el perfil y reportes de barreras
--
--   1) users.a11y_prefs: las preferencias del menú "Accesibilidad" (tamaño de letra,
--      animaciones, daltonismo, contraste, botones, tipo de letra, espaciado, enlaces).
--      NULL = nunca se guardaron; el backend valida cada campo. Al iniciar sesión en
--      otro equipo, el frontend aplica las del perfil.
--   2) accessibility_reports: reportes de barreras de accesibilidad desde /accesibilidad,
--      con o sin sesión. El correo es opcional (para responder a quien no tiene cuenta).
--      No se guarda la IP. El admin los revisa en /admin/accesibilidad.
--   Tablas con RLS activo y sin políticas, como las demás: solo el backend las usa.
-- Idempotente.
-- =============================================================================
BEGIN;

-- ── 1. Preferencias ──────────────────────────────────────────────────────────
ALTER TABLE users ADD COLUMN IF NOT EXISTS a11y_prefs jsonb;
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_a11y_prefs_check;
ALTER TABLE users ADD CONSTRAINT users_a11y_prefs_check
  CHECK (a11y_prefs IS NULL OR (jsonb_typeof(a11y_prefs) = 'object' AND pg_column_size(a11y_prefs) < 1024));

-- ── 2. Reportes de barreras ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS accessibility_reports (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid        REFERENCES users(id) ON DELETE SET NULL,
  page        text        CHECK (page IS NULL OR char_length(page) <= 300),
  category    text        NOT NULL CHECK (category IN ('lector','teclado','contraste','tamano','daltonismo','movil','video','otro')),
  description text        NOT NULL CHECK (char_length(description) BETWEEN 10 AND 2000),
  assistive   text        CHECK (assistive IS NULL OR char_length(assistive) <= 200),
  email       text        CHECK (email IS NULL OR char_length(email) <= 254),
  created_at  timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz,
  admin_note  text        CHECK (admin_note IS NULL OR char_length(admin_note) <= 1000)
);
CREATE INDEX IF NOT EXISTS idx_a11y_reports_open ON accessibility_reports(created_at DESC) WHERE resolved_at IS NULL;
REVOKE ALL ON TABLE accessibility_reports FROM anon, authenticated;
ALTER TABLE accessibility_reports ENABLE ROW LEVEL SECURITY;

COMMIT;
