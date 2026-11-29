-- =============================================================================
-- 2026-11-29 · §13 Políticas v2.0: edad mínima y prueba del consentimiento
--
--   1) users.age_group: 'adulto' (18 o más) o 'adolescente' (14 a 17). NULL = no se ha
--      preguntado (cuentas anteriores a la v2.0): se pregunta en el aviso al entrar.
--   2) users.guardian_authorized_at: cuándo se declaró que el papá, la mamá o el tutor
--      autoriza (obligatorio para 'adolescente'; Ley 1581 art. 7, Decreto 1074 de 2015).
--   3) policy_acceptances: historial de cada aceptación (versión, rango de edad y fecha)
--      para poder demostrar el consentimiento (principio de responsabilidad demostrada).
--      users.privacy_policy_version y privacy_accepted_at guardan la última.
--   Tablas con RLS activo y sin políticas, como las demás: solo el backend las usa.
-- Idempotente.
-- =============================================================================
BEGIN;

ALTER TABLE users ADD COLUMN IF NOT EXISTS age_group varchar(12);
ALTER TABLE users ADD COLUMN IF NOT EXISTS guardian_authorized_at timestamptz;
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_age_group_check;
ALTER TABLE users ADD CONSTRAINT users_age_group_check
  CHECK (age_group IS NULL OR age_group IN ('adulto', 'adolescente'));
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_guardian_check;
ALTER TABLE users ADD CONSTRAINT users_guardian_check
  CHECK (age_group IS DISTINCT FROM 'adolescente' OR guardian_authorized_at IS NOT NULL);

CREATE TABLE IF NOT EXISTS policy_acceptances (
  id                 uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id            uuid        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  version            varchar(10) NOT NULL,
  age_group          varchar(12) CHECK (age_group IS NULL OR age_group IN ('adulto', 'adolescente')),
  guardian_authorized boolean    NOT NULL DEFAULT false,
  source             varchar(12) NOT NULL CHECK (source IN ('registro', 'aviso')),
  accepted_at        timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_policy_acceptances_user ON policy_acceptances(user_id, accepted_at DESC);
REVOKE ALL ON TABLE policy_acceptances FROM anon, authenticated;
ALTER TABLE policy_acceptances ENABLE ROW LEVEL SECURITY;

COMMIT;
