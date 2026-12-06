-- §10 Correo "te falta 1 lab para el certificado" (2026-12-05)
-- Nuevo tipo de correo en email_log: 'casi'. Su ref es el slug del curso (hasta 35 caracteres hoy),
-- así se envía una sola vez por curso. Aditiva: el backend anterior sigue funcionando.
ALTER TABLE email_log ALTER COLUMN ref TYPE varchar(80);
ALTER TABLE email_log DROP CONSTRAINT IF EXISTS email_log_kind_check;
ALTER TABLE email_log ADD CONSTRAINT email_log_kind_check CHECK (kind IN ('racha', 'semanal', 'casi'));
