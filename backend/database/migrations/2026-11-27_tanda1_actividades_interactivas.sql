-- =============================================================================
-- 2026-11-27 — Remodelación, tanda 1: base común para todos los cursos
--
--   1) Actividades interactivas: además de la terminal, cinco tipos nuevos
--      (revisión de código, clasificar, ordenar pasos, editor HTTP, análisis
--      de logs). `config` es lo que ve el estudiante; `solution` es privado y
--      solo lo lee el backend para validar.
--   2) Terminal más justa: varias respuestas válidas (`accepted_action_keys`)
--      y una pista (`hint`) que aparece tras dos intentos fallidos.
--   3) Aviso de uso ético y legal (`laboratories.ethics_notice`) en los labs
--      donde se practican técnicas ofensivas.
--   4) Puntos por lab con una regla fija: base por dificultad del curso
--      (100 / 150 / 200) + 50 por actividad. No cambia los puntos ya ganados.
--
-- Idempotente. No toca progreso, envíos ni puntos de usuarios.
-- =============================================================================
BEGIN;

CREATE TEMP TABLE _antes ON COMMIT DROP AS
SELECT
  (SELECT COUNT(*) FROM user_laboratory_progress WHERE status = 'completed') AS labs_completados,
  (SELECT COALESCE(SUM(points), 0) FROM users)                              AS puntos_usuarios,
  (SELECT COUNT(*) FROM certificates)                                       AS certificados;

-- ── 1. Tipos de actividad ───────────────────────────────────────────────────
ALTER TABLE question_activities ADD COLUMN IF NOT EXISTS activity_type VARCHAR(20) NOT NULL DEFAULT 'terminal';
ALTER TABLE question_activities DROP CONSTRAINT IF EXISTS question_activities_type_chk;
ALTER TABLE question_activities ADD CONSTRAINT question_activities_type_chk
  CHECK (activity_type IN ('terminal', 'code_review', 'classify', 'order', 'http', 'log'));
ALTER TABLE question_activities ADD COLUMN IF NOT EXISTS config JSONB NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE question_activities ADD COLUMN IF NOT EXISTS solution JSONB NOT NULL DEFAULT '{}'::jsonb;

-- ── 2. Terminal: respuestas alternativas y pista ────────────────────────────
ALTER TABLE question_activities ADD COLUMN IF NOT EXISTS accepted_action_keys TEXT[] NOT NULL DEFAULT '{}';
ALTER TABLE question_activities ADD COLUMN IF NOT EXISTS hint TEXT;

-- El texto viejo pedía copiar la salida; desde hace tiempo se registra sola.
UPDATE question_activities
SET success_feedback = regexp_replace(success_feedback, '\s*Copia esta respuesta[^.!]*[.!]?', '', 'g')
WHERE success_feedback ~ 'Copia esta respuesta';
UPDATE question_activities
SET instructions_markdown = regexp_replace(instructions_markdown, '\n*[ \t]*(\d+\.[ \t]*)?Copia la \*\*respuesta generada\*\*[^\n]*', '', 'g')
WHERE instructions_markdown ~ 'Copia la \*\*respuesta generada\*\*';
UPDATE question_activities
SET instructions_markdown = regexp_replace(instructions_markdown, 'Copia el \*\*comando exacto\*\* que usarías', 'Escribe en la terminal el **comando** que usarías', 'g')
WHERE instructions_markdown ~ 'Copia el \*\*comando exacto\*\*';
UPDATE question_activities
SET instructions_markdown = replace(replace(instructions_markdown,
      ' La respuesta generada por este segundo comando es la que debes copiar y pegar en la pregunta del quiz.', ' Es el que completa la actividad.'),
      E'\n\n> **Importante:** copia la salida de `sekurlsa::logonpasswords`, no la de `privilege::debug`.', '')
WHERE instructions_markdown ~ 'copiar y pegar en la pregunta del quiz';
UPDATE laboratory_questions
SET question_text = regexp_replace(question_text, '\s*Copia la respuesta generada\.?', '', 'g')
WHERE question_type = 'activity_response' AND question_text ~ 'Copia la respuesta generada';

-- Respuestas alternativas que ya sabemos que son correctas
UPDATE question_activities SET accepted_action_keys = ARRAY[
  'grep -c "LOGIN_FAILED" auth.log', 'grep -c LOGIN_FAILED auth.log', 'grep LOGIN_FAILED auth.log | wc -l',
  'grep ''LOGIN_FAILED'' auth.log | wc -l', 'grep -c ''LOGIN_FAILED'' auth.log', 'cat auth.log | grep "LOGIN_FAILED" | wc -l'
]
WHERE expected_action_key = 'grep "LOGIN_FAILED" auth.log | wc -l';

UPDATE question_activities SET accepted_action_keys = ARRAY[
  'gobuster dir -w /usr/share/wordlists/dirb/common.txt -u http://10.10.10.1',
  'gobuster dir --url http://10.10.10.1 --wordlist /usr/share/wordlists/dirb/common.txt',
  'gobuster dir -u http://10.10.10.1/ -w /usr/share/wordlists/dirb/common.txt'
]
WHERE expected_action_key = 'gobuster dir -u http://10.10.10.1 -w /usr/share/wordlists/dirb/common.txt';

UPDATE question_activities SET accepted_action_keys = ARRAY['curl --head http://10.10.10.1', 'curl -I http://10.10.10.1/']
WHERE expected_action_key = 'curl -I http://10.10.10.1';

-- La línea final "Completa el quiz … para ganar **N puntos**" se quita del
-- contenido: los puntos cambian con la regla nueva y la página ya los muestra.
UPDATE laboratories
SET content_markdown = rtrim(regexp_replace(content_markdown,
      '(\n[ \t]*-{3,}[ \t]*)?\n+[^\n]*Completa el quiz[^\n]*puntos\*\*\.?[ \t]*\n*$', '', 'g')) || E'\n'
WHERE content_markdown ~ 'Completa el quiz[^\n]*puntos\*\*';
-- En los Lab 1 de OWASP la línea quedó en medio (antes de "Pruébalo tú")
UPDATE laboratories
SET content_markdown = regexp_replace(content_markdown,
      '(\n[ \t]*-{3,}[ \t]*)?\n+[^\n]*Completa el quiz[^\n]*puntos\*\*\.?[ \t]*', '', 'g')
WHERE content_markdown ~ 'Completa el quiz[^\n]*puntos\*\*';

-- ── 3. Aviso ético ──────────────────────────────────────────────────────────
ALTER TABLE laboratories ADD COLUMN IF NOT EXISTS ethics_notice BOOLEAN NOT NULL DEFAULT FALSE;

UPDATE laboratories l SET ethics_notice = TRUE
FROM course_modules cm, courses c
WHERE cm.id = l.module_id AND c.id = cm.course_id
  AND (
    c.slug IN ('fundamentos-ciberseguridad', 'pentesting-avanzado', 'owasp-a01-control-acceso', 'owasp-a05-inyeccion')
    OR (c.slug = 'redes-criptografia' AND cm.position = 2)
    OR (c.slug = 'owasp-a02-configuracion' AND cm.position = 1 AND l.position = 2)
    OR (c.slug = 'owasp-a06-diseno-inseguro' AND cm.position = 1 AND l.position = 2)
    OR (c.slug = 'owasp-a07-fallos-autenticacion' AND cm.position = 1 AND l.position = 1)
    OR (c.slug = 'owasp-a10-condiciones-excepcionales' AND cm.position = 2 AND l.position = 1)
  );

-- ── 4. Regla de puntos ──────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION recommended_lab_points(p_lab uuid)
RETURNS INTEGER
LANGUAGE sql
STABLE
SET search_path = public, pg_temp
AS $$
  SELECT (CASE c.difficulty::text WHEN 'principiante' THEN 100 WHEN 'intermedio' THEN 150 ELSE 200 END)
       + 50 * (
           SELECT COUNT(*)::int
           FROM question_activities a
           JOIN laboratory_questions q ON q.id = a.question_id
           WHERE q.laboratory_id = l.id AND a.is_published
         )
  FROM laboratories l
  JOIN course_modules cm ON cm.id = l.module_id
  JOIN courses c ON c.id = cm.course_id
  WHERE l.id = p_lab
$$;

UPDATE laboratories SET points = recommended_lab_points(id)
WHERE points IS DISTINCT FROM recommended_lab_points(id);

-- ── 5. Nada de lo ganado cambió ─────────────────────────────────────────────
DO $$
DECLARE a record;
BEGIN
  SELECT * INTO a FROM _antes;
  IF a.labs_completados <> (SELECT COUNT(*) FROM user_laboratory_progress WHERE status = 'completed')
     OR a.puntos_usuarios <> (SELECT COALESCE(SUM(points), 0) FROM users)
     OR a.certificados <> (SELECT COUNT(*) FROM certificates) THEN
    RAISE EXCEPTION 'La migración cambió progreso, puntos o certificados; se revierte.';
  END IF;
END $$;

COMMIT;
