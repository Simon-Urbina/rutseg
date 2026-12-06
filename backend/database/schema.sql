CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ENUMS
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
    CREATE TYPE user_role AS ENUM ('user', 'admin');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'laboratory_progress_status') THEN
    CREATE TYPE laboratory_progress_status AS ENUM ('not_started', 'in_progress', 'completed');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'activity_progress_status') THEN
    CREATE TYPE activity_progress_status AS ENUM ('not_started', 'in_progress', 'completed');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'course_diff') THEN
    CREATE TYPE course_diff AS ENUM ('principiante', 'intermedio', 'avanzado');
  END IF;

  IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'course_diff') THEN
    ALTER TYPE course_diff ADD VALUE IF NOT EXISTS 'principiante';
    ALTER TYPE course_diff ADD VALUE IF NOT EXISTS 'intermedio';
    ALTER TYPE course_diff ADD VALUE IF NOT EXISTS 'avanzado';
  END IF;
END$$;

-- FUNCION GENERICA PARA updated_at
CREATE OR REPLACE FUNCTION trg_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- USERS
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  username VARCHAR(50) UNIQUE NOT NULL,
  email VARCHAR(120) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role user_role NOT NULL DEFAULT 'user',
  bio TEXT,
  profile_image BYTEA,
  points INTEGER NOT NULL DEFAULT 0 CHECK (points >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

DROP TRIGGER IF EXISTS users_updated_at_trg ON users;
CREATE TRIGGER users_updated_at_trg
BEFORE UPDATE ON users
FOR EACH ROW EXECUTE FUNCTION trg_updated_at();

-- Privacy consent columns (idempotent migration — safe to re-run)
ALTER TABLE users ADD COLUMN IF NOT EXISTS privacy_accepted_at TIMESTAMPTZ;
ALTER TABLE users ADD COLUMN IF NOT EXISTS privacy_policy_version VARCHAR(10);

-- COURSES -> MODULES -> LABORATORIES
CREATE TABLE IF NOT EXISTS courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug VARCHAR(120) UNIQUE NOT NULL,
  title VARCHAR(180) NOT NULL,
  description TEXT,
  difficulty course_diff NOT NULL DEFAULT 'principiante',
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  created_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DO $$
DECLARE
  difficulty_udt text;
  c record;
BEGIN
  SELECT udt_name
  INTO difficulty_udt
  FROM information_schema.columns
  WHERE table_schema = 'public'
    AND table_name = 'courses'
    AND column_name = 'difficulty';

  IF difficulty_udt IS NULL THEN
    RETURN;
  END IF;

  FOR c IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'courses'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%difficulty%'
  LOOP
    EXECUTE format('ALTER TABLE courses DROP CONSTRAINT %I', c.conname);
  END LOOP;

  IF difficulty_udt <> 'course_diff' THEN
    EXECUTE $sql$
      ALTER TABLE courses
      ALTER COLUMN difficulty TYPE course_diff
      USING (
        CASE lower(difficulty::text)
          WHEN 'beginner' THEN 'principiante'
          WHEN 'intermediate' THEN 'intermedio'
          WHEN 'advanced' THEN 'avanzado'
          WHEN 'principiante' THEN 'principiante'
          WHEN 'intermedio' THEN 'intermedio'
          WHEN 'avanzado' THEN 'avanzado'
          ELSE 'principiante'
        END
      )::course_diff
    $sql$;
  END IF;

  ALTER TABLE courses
  ALTER COLUMN difficulty SET DEFAULT 'principiante';
END$$;

DROP TRIGGER IF EXISTS courses_updated_at_trg ON courses;
CREATE TRIGGER courses_updated_at_trg
BEFORE UPDATE ON courses
FOR EACH ROW EXECUTE FUNCTION trg_updated_at();

-- MODULES (antes course_units)
-- Estándar de referencia del curso (p. ej. "OWASP Top 10:2025 · A01") y fecha de la
-- última revisión del contenido contra ese estándar. NULL = curso sin estándar externo.
ALTER TABLE courses ADD COLUMN IF NOT EXISTS standard_reference VARCHAR(80);
ALTER TABLE courses ADD COLUMN IF NOT EXISTS content_reviewed_at DATE;

CREATE TABLE IF NOT EXISTS course_modules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  slug VARCHAR(120) NOT NULL,
  title VARCHAR(180) NOT NULL,
  description TEXT,
  position INTEGER NOT NULL CHECK (position > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(course_id, slug),
  UNIQUE(course_id, position)
);

CREATE INDEX IF NOT EXISTS idx_course_modules_course_id ON course_modules(course_id);

DROP TRIGGER IF EXISTS course_modules_updated_at_trg ON course_modules;
CREATE TRIGGER course_modules_updated_at_trg
BEFORE UPDATE ON course_modules
FOR EACH ROW EXECUTE FUNCTION trg_updated_at();

-- LABORATORIES (antes lessons)
CREATE TABLE IF NOT EXISTS laboratories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id uuid NOT NULL REFERENCES course_modules(id) ON DELETE CASCADE,
  slug VARCHAR(120) NOT NULL,
  title VARCHAR(180) NOT NULL,
  content_markdown TEXT NOT NULL,
  position INTEGER NOT NULL CHECK (position > 0),
  estimated_minutes INTEGER NOT NULL DEFAULT 10 CHECK (estimated_minutes > 0),
  quiz_questions_required SMALLINT NOT NULL DEFAULT 5
    CONSTRAINT laboratories_quiz_questions_chk CHECK (quiz_questions_required BETWEEN 5 AND 20),
  points INTEGER NOT NULL DEFAULT 0 CHECK (points >= 0),
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(module_id, slug),
  UNIQUE(module_id, position)
);

CREATE INDEX IF NOT EXISTS idx_laboratories_module_id ON laboratories(module_id);

DROP TRIGGER IF EXISTS laboratories_updated_at_trg ON laboratories;
CREATE TRIGGER laboratories_updated_at_trg
BEFORE UPDATE ON laboratories
FOR EACH ROW EXECUTE FUNCTION trg_updated_at();

-- QUIZ DE CADA LABORATORIO
CREATE TABLE IF NOT EXISTS laboratory_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  laboratory_id uuid NOT NULL REFERENCES laboratories(id) ON DELETE CASCADE,
  question_order SMALLINT NOT NULL
    CONSTRAINT laboratory_questions_order_chk CHECK (question_order BETWEEN 1 AND 20),
  question_type VARCHAR(20) NOT NULL DEFAULT 'multiple_choice',
  question_text TEXT NOT NULL,
  explanation TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT laboratory_questions_type_chk
    CHECK (question_type IN ('multiple_choice', 'activity_response')),
  UNIQUE(laboratory_id, question_order)
);

CREATE INDEX IF NOT EXISTS idx_laboratory_questions_laboratory_id ON laboratory_questions(laboratory_id);

DROP TRIGGER IF EXISTS laboratory_questions_updated_at_trg ON laboratory_questions;
CREATE TRIGGER laboratory_questions_updated_at_trg
BEFORE UPDATE ON laboratory_questions
FOR EACH ROW EXECUTE FUNCTION trg_updated_at();

-- ACTIVIDAD POR PREGUNTA 1:1 (antes question_labs)
CREATE TABLE IF NOT EXISTS question_activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id uuid NOT NULL UNIQUE REFERENCES laboratory_questions(id) ON DELETE CASCADE,
  title VARCHAR(180) NOT NULL,
  instructions_markdown TEXT NOT NULL,
  expected_action_key VARCHAR(120) NOT NULL,
  success_feedback TEXT NOT NULL DEFAULT 'Accion correcta. Usa esta respuesta en el quiz.',
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_question_activities_question_id ON question_activities(question_id);

DROP TRIGGER IF EXISTS question_activities_updated_at_trg ON question_activities;
CREATE TRIGGER question_activities_updated_at_trg
BEFORE UPDATE ON question_activities
FOR EACH ROW EXECUTE FUNCTION trg_updated_at();

-- PROGRESO DE ACTIVIDAD POR USUARIO (antes user_laboratory_progress)
CREATE TABLE IF NOT EXISTS user_activity_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  activity_id uuid NOT NULL REFERENCES question_activities(id) ON DELETE CASCADE,
  status activity_progress_status NOT NULL DEFAULT 'not_started',
  attempts_count INTEGER NOT NULL DEFAULT 0 CHECK (attempts_count >= 0),
  generated_response TEXT,
  generated_response_issued_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  last_action_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, activity_id)
);

CREATE INDEX IF NOT EXISTS idx_user_activity_progress_user_id ON user_activity_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_user_activity_progress_activity_id ON user_activity_progress(activity_id);

DROP TRIGGER IF EXISTS user_activity_progress_updated_at_trg ON user_activity_progress;
CREATE TRIGGER user_activity_progress_updated_at_trg
BEFORE UPDATE ON user_activity_progress
FOR EACH ROW EXECUTE FUNCTION trg_updated_at();

-- REGISTRO DE ACCIONES DEL USUARIO EN LA ACTIVIDAD (antes lab_action_logs)
CREATE TABLE IF NOT EXISTS activity_action_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  activity_id uuid NOT NULL REFERENCES question_activities(id) ON DELETE CASCADE,
  action_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_correct BOOLEAN NOT NULL DEFAULT FALSE,
  feedback TEXT,
  generated_response TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_activity_action_logs_user_activity ON activity_action_logs(user_id, activity_id);
CREATE INDEX IF NOT EXISTS idx_activity_action_logs_created_at ON activity_action_logs(created_at);

-- Migracion de FK
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name = 'user_activity_progress'
  ) THEN
    ALTER TABLE user_activity_progress
      DROP CONSTRAINT IF EXISTS user_activity_progress_activity_id_fkey;

    ALTER TABLE user_activity_progress
      ADD CONSTRAINT user_activity_progress_activity_id_fkey
      FOREIGN KEY (activity_id) REFERENCES question_activities(id) ON DELETE CASCADE NOT VALID;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name = 'activity_action_logs'
  ) THEN
    ALTER TABLE activity_action_logs
      DROP CONSTRAINT IF EXISTS activity_action_logs_activity_id_fkey;

    ALTER TABLE activity_action_logs
      ADD CONSTRAINT activity_action_logs_activity_id_fkey
      FOREIGN KEY (activity_id) REFERENCES question_activities(id) ON DELETE CASCADE NOT VALID;
  END IF;
END$$;

CREATE OR REPLACE FUNCTION trg_sync_user_activity_progress_from_action()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  INSERT INTO user_activity_progress (
    user_id,
    activity_id,
    status,
    attempts_count,
    generated_response,
    generated_response_issued_at,
    completed_at,
    last_action_payload
  )
  VALUES (
    NEW.user_id,
    NEW.activity_id,
    CASE WHEN NEW.is_correct THEN 'completed'::activity_progress_status ELSE 'in_progress'::activity_progress_status END,
    1,
    CASE WHEN NEW.is_correct THEN NEW.generated_response ELSE NULL END,
    CASE WHEN NEW.is_correct AND NEW.generated_response IS NOT NULL THEN NEW.created_at ELSE NULL END,
    CASE WHEN NEW.is_correct THEN NEW.created_at ELSE NULL END,
    NEW.action_payload
  )
  ON CONFLICT (user_id, activity_id)
  DO UPDATE SET
    status = CASE
      WHEN NEW.is_correct THEN 'completed'::activity_progress_status
      WHEN user_activity_progress.status = 'not_started' THEN 'in_progress'::activity_progress_status
      ELSE user_activity_progress.status
    END,
    attempts_count = user_activity_progress.attempts_count + 1,
    generated_response = CASE
      WHEN NEW.is_correct AND NEW.generated_response IS NOT NULL THEN NEW.generated_response
      ELSE user_activity_progress.generated_response
    END,
    generated_response_issued_at = CASE
      WHEN NEW.is_correct AND NEW.generated_response IS NOT NULL
        THEN COALESCE(user_activity_progress.generated_response_issued_at, NEW.created_at)
      ELSE user_activity_progress.generated_response_issued_at
    END,
    completed_at = CASE
      WHEN NEW.is_correct THEN COALESCE(user_activity_progress.completed_at, NEW.created_at)
      ELSE user_activity_progress.completed_at
    END,
    last_action_payload = NEW.action_payload,
    updated_at = now();

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS activity_action_logs_sync_progress_trg ON activity_action_logs;
CREATE TRIGGER activity_action_logs_sync_progress_trg
AFTER INSERT ON activity_action_logs
FOR EACH ROW EXECUTE FUNCTION trg_sync_user_activity_progress_from_action();

-- OPCIONES DE PREGUNTA (antes lesson_question_options)
CREATE TABLE IF NOT EXISTS laboratory_question_options (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id uuid NOT NULL REFERENCES laboratory_questions(id) ON DELETE CASCADE,
  option_order SMALLINT NOT NULL CHECK (option_order > 0),
  option_text TEXT NOT NULL,
  is_correct BOOLEAN NOT NULL DEFAULT FALSE,
  UNIQUE(question_id, option_order)
);

CREATE INDEX IF NOT EXISTS idx_laboratory_question_options_question_id ON laboratory_question_options(question_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_laboratory_question_single_correct_option
  ON laboratory_question_options(question_id)
  WHERE is_correct = TRUE;

-- ENROLLMENT DE USUARIO EN CURSO
CREATE TABLE IF NOT EXISTS course_enrollments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  enrolled_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, course_id)
);

CREATE INDEX IF NOT EXISTS idx_course_enrollments_user_id ON course_enrollments(user_id);
CREATE INDEX IF NOT EXISTS idx_course_enrollments_course_id ON course_enrollments(course_id);

-- SUBMISSIONS (1 intento = 5 preguntas respondidas)
CREATE TABLE IF NOT EXISTS submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  laboratory_id uuid NOT NULL REFERENCES laboratories(id) ON DELETE CASCADE,
  attempt_number INTEGER NOT NULL CHECK (attempt_number > 0),
  answers JSONB NOT NULL,
  answered_questions_count SMALLINT NOT NULL DEFAULT 5,
  correct_answers_count SMALLINT NOT NULL,
  score_percent NUMERIC(5,2) NOT NULL CHECK (score_percent BETWEEN 0 AND 100),
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, laboratory_id, attempt_number),
  CHECK (jsonb_typeof(answers) = 'array'),
  CONSTRAINT submissions_answered_count_chk CHECK (answered_questions_count BETWEEN 5 AND 20),
  CONSTRAINT submissions_correct_count_chk CHECK (correct_answers_count BETWEEN 0 AND answered_questions_count),
  CONSTRAINT submissions_answers_length_chk CHECK (jsonb_array_length(answers) = answered_questions_count)
);

CREATE INDEX IF NOT EXISTS idx_submissions_user_laboratory ON submissions(user_id, laboratory_id);
CREATE INDEX IF NOT EXISTS idx_submissions_submitted_at ON submissions(submitted_at);

-- PROGRESO POR USUARIO/LABORATORIO (antes user_lesson_progress)
CREATE TABLE IF NOT EXISTS user_laboratory_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  laboratory_id uuid NOT NULL REFERENCES laboratories(id) ON DELETE CASCADE,
  status laboratory_progress_status NOT NULL DEFAULT 'not_started',
  attempts_count INTEGER NOT NULL DEFAULT 0 CHECK (attempts_count >= 0),
  best_score_percent NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (best_score_percent BETWEEN 0 AND 100),
  last_score_percent NUMERIC(5,2) CHECK (last_score_percent BETWEEN 0 AND 100),
  completed_at TIMESTAMPTZ,
  last_submission_at TIMESTAMPTZ,
  last_submission_id uuid REFERENCES submissions(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, laboratory_id)
);

CREATE INDEX IF NOT EXISTS idx_user_laboratory_progress_user_id ON user_laboratory_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_user_laboratory_progress_laboratory_id ON user_laboratory_progress(laboratory_id);

DROP TRIGGER IF EXISTS user_laboratory_progress_updated_at_trg ON user_laboratory_progress;
CREATE TRIGGER user_laboratory_progress_updated_at_trg
BEFORE UPDATE ON user_laboratory_progress
FOR EACH ROW EXECUTE FUNCTION trg_updated_at();

-- Trigger: submission -> actualiza user_laboratory_progress
CREATE OR REPLACE FUNCTION trg_sync_user_laboratory_progress_from_submission()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  -- Nota mínima para aprobar (debe coincidir con Submission.PASSING_SCORE del backend).
  -- Un intento por debajo deja el lab 'in_progress': no lo completa ni da puntos.
  -- Lo que ya está 'completed' nunca vuelve atrás.
  v_passed BOOLEAN := NEW.score_percent >= 60;
BEGIN
  INSERT INTO user_laboratory_progress (
    user_id,
    laboratory_id,
    status,
    attempts_count,
    best_score_percent,
    last_score_percent,
    completed_at,
    last_submission_at,
    last_submission_id
  )
  VALUES (
    NEW.user_id,
    NEW.laboratory_id,
    CASE WHEN v_passed THEN 'completed' ELSE 'in_progress' END::laboratory_progress_status,
    1,
    NEW.score_percent,
    NEW.score_percent,
    CASE WHEN v_passed THEN NEW.submitted_at END,
    NEW.submitted_at,
    NEW.id
  )
  ON CONFLICT (user_id, laboratory_id)
  DO UPDATE SET
    status = CASE
      WHEN user_laboratory_progress.status = 'completed' OR v_passed THEN 'completed'
      ELSE 'in_progress'
    END::laboratory_progress_status,
    attempts_count = user_laboratory_progress.attempts_count + 1,
    best_score_percent = GREATEST(user_laboratory_progress.best_score_percent, NEW.score_percent),
    last_score_percent = NEW.score_percent,
    completed_at = COALESCE(user_laboratory_progress.completed_at, CASE WHEN v_passed THEN NEW.submitted_at END),
    last_submission_at = NEW.submitted_at,
    last_submission_id = NEW.id,
    updated_at = now();

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS submissions_sync_progress_trg ON submissions;
CREATE TRIGGER submissions_sync_progress_trg
AFTER INSERT ON submissions
FOR EACH ROW EXECUTE FUNCTION trg_sync_user_laboratory_progress_from_submission();

-- Trigger: suma points del laboratorio al usuario al completarlo por primera vez
CREATE OR REPLACE FUNCTION trg_award_laboratory_points()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  v_lab_points INTEGER;
  v_already_completed BOOLEAN;
BEGIN
  -- Solo actuar cuando el laboratorio pasa a 'completed' por primera vez
  SELECT (OLD.status = 'completed') INTO v_already_completed;
  IF v_already_completed THEN
    RETURN NEW;
  END IF;

  IF NEW.status <> 'completed' THEN
    RETURN NEW;
  END IF;

  SELECT points INTO v_lab_points
  FROM laboratories
  WHERE id = NEW.laboratory_id;

  IF v_lab_points > 0 THEN
    UPDATE users
    SET points = points + v_lab_points
    WHERE id = NEW.user_id;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS user_laboratory_progress_award_points_trg ON user_laboratory_progress;
CREATE TRIGGER user_laboratory_progress_award_points_trg
AFTER INSERT OR UPDATE OF status ON user_laboratory_progress
FOR EACH ROW EXECUTE FUNCTION trg_award_laboratory_points();

-- SEED opcional (admin inicial)
INSERT INTO users (username, email, password_hash, role)
VALUES ('admin', 'admin@example.com', '<hash-aqui>', 'admin')
ON CONFLICT DO NOTHING;

-- Notas:
-- 1) Arquitectura recomendada: Routes -> Controllers -> Services -> DAO -> Database.
-- 2) El backend debe validar que haya una respuesta por cada pregunta del laboratorio (mínimo 5) y que pertenezcan a él.
-- 3) score_percent y correct_answers_count se calculan en Services antes de insertar en submissions.
-- 4) Para preguntas de tipo 'activity_response', Services debe comparar response_text contra user_activity_progress.generated_response.
-- 5) El trigger trg_award_laboratory_points suma laboratories.points a users.points al completar un laboratorio por primera vez.

-- FORUM COMMENTS
CREATE TABLE IF NOT EXISTS forum_comments (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid REFERENCES users(id) ON DELETE SET NULL,
  content    TEXT NOT NULL CHECK (char_length(content) >= 1 AND char_length(content) <= 2000),
  parent_id  uuid REFERENCES forum_comments(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_forum_comments_parent  ON forum_comments(parent_id);
CREATE INDEX IF NOT EXISTS idx_forum_comments_user    ON forum_comments(user_id);
CREATE INDEX IF NOT EXISTS idx_forum_comments_created ON forum_comments(created_at DESC);

DROP TRIGGER IF EXISTS forum_comments_updated_at_trg ON forum_comments;
CREATE TRIGGER forum_comments_updated_at_trg
BEFORE UPDATE ON forum_comments
FOR EACH ROW EXECUTE FUNCTION trg_updated_at();

-- LOGIN SOCIAL (Google / Microsoft)
-- Las cuentas creadas vía OAuth no tienen contraseña propia.
ALTER TABLE users ALTER COLUMN password_hash DROP NOT NULL;

-- Identidades externas vinculadas a una cuenta. Un mismo usuario puede tener
-- Google Y Microsoft enganchados (una fila por proveedor), pero cada identidad
-- externa (provider + provider_user_id) solo puede pertenecer a un usuario.
CREATE TABLE IF NOT EXISTS user_oauth_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider VARCHAR(20) NOT NULL,
  provider_user_id VARCHAR(255) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT user_oauth_accounts_provider_chk CHECK (provider IN ('google', 'microsoft')),
  UNIQUE(provider, provider_user_id),
  UNIQUE(user_id, provider)
);

CREATE INDEX IF NOT EXISTS idx_user_oauth_accounts_user_id ON user_oauth_accounts(user_id);

-- SEGURIDAD: esta app nunca usa la Data API de Supabase (PostgREST/supabase-js);
-- todo el acceso pasa por backend/src/db (conexión directa con el rol `postgres`,
-- que tiene BYPASSRLS). Sin RLS, cualquiera con la URL del proyecto y la anon key
-- puede leer/escribir estas tablas saltándose por completo el backend.
-- Se revocan los grants a anon/authenticated y se habilita RLS sin policies
-- (deniega todo por defecto a esos roles); el backend sigue funcionando igual.
REVOKE ALL ON TABLE forum_comments FROM anon, authenticated;
REVOKE ALL ON TABLE user_oauth_accounts FROM anon, authenticated;

ALTER TABLE forum_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_oauth_accounts ENABLE ROW LEVEL SECURITY;

-- CERTIFICADOS EMITIDOS
-- Se guarda una fila la primera vez que el usuario llega al 100 % de un curso.
-- Así, agregar laboratorios o preguntas después no le quita el certificado.
-- El código de verificación sigue siendo el HMAC(user_id, course_id) de utils/certificate.ts.
CREATE TABLE IF NOT EXISTS certificates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  labs_count_at_issue INTEGER NOT NULL CHECK (labs_count_at_issue > 0),
  issued_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, course_id)
);

CREATE INDEX IF NOT EXISTS idx_certificates_user_id ON certificates(user_id);

-- Igual que forum_comments: solo el backend (rol postgres) accede a esta tabla.
REVOKE ALL ON TABLE certificates FROM anon, authenticated;
ALTER TABLE certificates ENABLE ROW LEVEL SECURITY;

-- RLS en TODAS las tablas (así está en producción desde 2026-11): el backend usa el rol
-- postgres (BYPASSRLS); sin policies, anon/authenticated no pueden leer ni escribir nada.
ALTER TABLE users                       ENABLE ROW LEVEL SECURITY;
ALTER TABLE courses                     ENABLE ROW LEVEL SECURITY;
ALTER TABLE course_modules              ENABLE ROW LEVEL SECURITY;
ALTER TABLE laboratories                ENABLE ROW LEVEL SECURITY;
ALTER TABLE laboratory_questions        ENABLE ROW LEVEL SECURITY;
ALTER TABLE laboratory_question_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE question_activities         ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_activity_progress      ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_action_logs        ENABLE ROW LEVEL SECURITY;
ALTER TABLE course_enrollments          ENABLE ROW LEVEL SECURITY;
ALTER TABLE submissions                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_laboratory_progress    ENABLE ROW LEVEL SECURITY;

-- ANALÍTICAS DE ABANDONO (ver migrations/2026-11-26_analiticas_abandono.sql)
-- Quién abrió cada lab (una fila por usuario/lab, con contador).
CREATE TABLE IF NOT EXISTS user_laboratory_views (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  laboratory_id uuid NOT NULL REFERENCES laboratories(id) ON DELETE CASCADE,
  first_viewed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_viewed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  view_count INTEGER NOT NULL DEFAULT 1 CHECK (view_count > 0),
  PRIMARY KEY (user_id, laboratory_id)
);
CREATE INDEX IF NOT EXISTS idx_user_laboratory_views_lab ON user_laboratory_views(laboratory_id);

-- Inscripciones y abandonos (al abandonar se borra course_enrollments; esto conserva el rastro).
CREATE TABLE IF NOT EXISTS learning_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id uuid REFERENCES courses(id) ON DELETE CASCADE,  -- nulo: pregunta a Uchi fuera de un lab
  event_type VARCHAR(30) NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT learning_events_type_chk CHECK (event_type IN (
    'course_enrolled', 'course_abandoned',
    -- §6 (2026-11-30): tiempo en el lab, terminal abierta, preguntas a Uchi (sin texto) y pistas mostradas
    'lab_time', 'terminal_opened', 'uchi_question', 'hint_shown'))
);
CREATE INDEX IF NOT EXISTS idx_learning_events_course_type ON learning_events(course_id, event_type);
CREATE INDEX IF NOT EXISTS idx_learning_events_user ON learning_events(user_id);
CREATE INDEX IF NOT EXISTS idx_learning_events_type_time ON learning_events(event_type, created_at);

REVOKE ALL ON TABLE user_laboratory_views FROM anon, authenticated;
REVOKE ALL ON TABLE learning_events FROM anon, authenticated;
ALTER TABLE user_laboratory_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE learning_events ENABLE ROW LEVEL SECURITY;

-- TIEMPO ESTIMADO DE CADA LAB (ver migrations/2026-11-26_tiempos_estimados.sql)
-- Lectura (contenido + instrucciones de actividades) a 150 palabras/min + 0,75 min por
-- pregunta de selección múltiple + 3 min por actividad de terminal; mínimo 5 min.
-- Recalcular tras editar labs: UPDATE laboratories SET estimated_minutes = estimate_lab_minutes(id);
CREATE OR REPLACE FUNCTION estimate_lab_minutes(p_lab_id uuid)
RETURNS integer
LANGUAGE sql
STABLE
SET search_path = public, pg_temp
AS $$
  WITH counts AS (
    SELECT
      (SELECT COUNT(*) FROM regexp_split_to_table(btrim(l.content_markdown), '\s+') w WHERE w <> '') AS content_words,
      (SELECT COALESCE(SUM((
          SELECT COUNT(*) FROM regexp_split_to_table(btrim(qa.instructions_markdown), '\s+') w WHERE w <> '')), 0)
        FROM question_activities qa
        JOIN laboratory_questions q ON q.id = qa.question_id
        WHERE q.laboratory_id = l.id) AS instruction_words,
      (SELECT COUNT(*) FROM laboratory_questions q
        WHERE q.laboratory_id = l.id AND q.question_type = 'multiple_choice') AS mc_questions,
      (SELECT COUNT(*) FROM laboratory_questions q
        WHERE q.laboratory_id = l.id AND q.question_type = 'activity_response') AS terminal_activities
    FROM laboratories l
    WHERE l.id = p_lab_id
  )
  SELECT GREATEST(5, CEIL(
           (content_words + instruction_words) / 150.0
           + 0.75 * mc_questions
           + 3 * terminal_activities
         ))::int
  FROM counts
$$;

-- RACHAS Y METAS DIARIAS (ver migrations/2026-11-26_rachas_metas_diarias.sql)
-- XP diario: +10 primer quiz de un lab en el día, +10 actividad lograda, +30 lab completado.
-- Día en hora de Colombia. Racha = días seguidos con XP > 0. Meta: 20, 50 o 100 XP.
ALTER TABLE users ADD COLUMN IF NOT EXISTS daily_goal_xp SMALLINT NOT NULL DEFAULT 50;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'users_daily_goal_chk') THEN
    ALTER TABLE users ADD CONSTRAINT users_daily_goal_chk CHECK (daily_goal_xp IN (20, 50, 100));
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS user_daily_activity (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day DATE NOT NULL,
  xp INTEGER NOT NULL DEFAULT 0 CHECK (xp >= 0),
  quizzes INTEGER NOT NULL DEFAULT 0 CHECK (quizzes >= 0),
  activities INTEGER NOT NULL DEFAULT 0 CHECK (activities >= 0),
  labs_completed INTEGER NOT NULL DEFAULT 0 CHECK (labs_completed >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, day)
);

-- Día "de RutSeg" de un instante (hora de Colombia)
CREATE OR REPLACE FUNCTION rutseg_day(p_at TIMESTAMPTZ)
RETURNS DATE
LANGUAGE sql
STABLE
SET search_path = public, pg_temp
AS $$ SELECT (p_at AT TIME ZONE 'America/Bogota')::date $$;

CREATE OR REPLACE FUNCTION add_daily_xp(
  p_user uuid, p_at TIMESTAMPTZ, p_xp INTEGER, p_quizzes INTEGER, p_activities INTEGER, p_labs INTEGER
)
RETURNS void
LANGUAGE sql
SET search_path = public, pg_temp
AS $$
  INSERT INTO user_daily_activity (user_id, day, xp, quizzes, activities, labs_completed)
  VALUES (p_user, rutseg_day(p_at), p_xp, p_quizzes, p_activities, p_labs)
  ON CONFLICT (user_id, day) DO UPDATE SET
    xp = user_daily_activity.xp + EXCLUDED.xp,
    quizzes = user_daily_activity.quizzes + EXCLUDED.quizzes,
    activities = user_daily_activity.activities + EXCLUDED.activities,
    labs_completed = user_daily_activity.labs_completed + EXCLUDED.labs_completed,
    updated_at = now();
$$;

-- Quiz enviado: +10 XP solo el primer envío de ese lab en el día (evita farmear reintentos)
CREATE OR REPLACE FUNCTION trg_daily_xp_from_submission()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  v_first BOOLEAN;
BEGIN
  SELECT NOT EXISTS (
    SELECT 1 FROM submissions s
    WHERE s.user_id = NEW.user_id AND s.laboratory_id = NEW.laboratory_id
      AND rutseg_day(s.submitted_at) = rutseg_day(NEW.submitted_at)
      AND (s.submitted_at, s.id) < (NEW.submitted_at, NEW.id)
  ) INTO v_first;
  PERFORM add_daily_xp(NEW.user_id, NEW.submitted_at, CASE WHEN v_first THEN 10 ELSE 0 END, 1, 0, 0);
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS submissions_daily_xp_trg ON submissions;
CREATE TRIGGER submissions_daily_xp_trg
AFTER INSERT ON submissions
FOR EACH ROW EXECUTE FUNCTION trg_daily_xp_from_submission();

-- Actividad de terminal lograda: +10 XP
CREATE OR REPLACE FUNCTION trg_daily_xp_from_activity()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.is_correct THEN
    PERFORM add_daily_xp(NEW.user_id, NEW.created_at, 10, 0, 1, 0);
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS activity_action_logs_daily_xp_trg ON activity_action_logs;
CREATE TRIGGER activity_action_logs_daily_xp_trg
AFTER INSERT ON activity_action_logs
FOR EACH ROW EXECUTE FUNCTION trg_daily_xp_from_activity();

-- Lab completado por primera vez: +30 XP
CREATE OR REPLACE FUNCTION trg_daily_xp_from_lab_completion()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.status = 'completed' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'completed') THEN
    PERFORM add_daily_xp(NEW.user_id, COALESCE(NEW.completed_at, now()), 30, 0, 0, 1);
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS user_laboratory_progress_daily_xp_trg ON user_laboratory_progress;
CREATE TRIGGER user_laboratory_progress_daily_xp_trg
AFTER INSERT OR UPDATE OF status ON user_laboratory_progress
FOR EACH ROW EXECUTE FUNCTION trg_daily_xp_from_lab_completion();

-- Racha actual y récord (islas de días consecutivos con XP > 0)
-- (Se redefine más abajo con el protector de racha; el DROP permite re-ejecutar el schema)
DROP FUNCTION IF EXISTS user_streak(uuid);
CREATE OR REPLACE FUNCTION user_streak(p_user uuid)
RETURNS TABLE (current_streak INTEGER, longest_streak INTEGER, active_today BOOLEAN)
LANGUAGE sql
STABLE
SET search_path = public, pg_temp
AS $$
  WITH days AS (
    SELECT day, day - (ROW_NUMBER() OVER (ORDER BY day))::int AS grp
    FROM user_daily_activity
    WHERE user_id = p_user AND xp > 0
  ),
  islands AS (
    SELECT MIN(day) AS start_day, MAX(day) AS end_day, COUNT(*)::int AS len
    FROM days GROUP BY grp
  )
  SELECT
    COALESCE((SELECT len FROM islands WHERE end_day >= rutseg_day(now()) - 1 ORDER BY end_day DESC LIMIT 1), 0),
    COALESCE((SELECT MAX(len) FROM islands), 0),
    EXISTS (SELECT 1 FROM user_daily_activity WHERE user_id = p_user AND day = rutseg_day(now()) AND xp > 0)
$$;

-- Relleno con la actividad que ya existía (solo si la tabla está vacía)
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM user_daily_activity) THEN
    INSERT INTO user_daily_activity (user_id, day, xp, quizzes, activities, labs_completed)
    SELECT user_id, day, SUM(xp)::int, SUM(q)::int, SUM(a)::int, SUM(l)::int
    FROM (
      -- quizzes: 10 XP por (usuario, lab, día) + todos los envíos cuentan como quiz
      SELECT user_id, rutseg_day(submitted_at) AS day,
             CASE WHEN ROW_NUMBER() OVER (PARTITION BY user_id, laboratory_id, rutseg_day(submitted_at) ORDER BY submitted_at) = 1 THEN 10 ELSE 0 END AS xp,
             1 AS q, 0 AS a, 0 AS l
      FROM submissions
      UNION ALL
      SELECT user_id, rutseg_day(created_at), 10, 0, 1, 0 FROM activity_action_logs WHERE is_correct
      UNION ALL
      SELECT user_id, rutseg_day(completed_at), 30, 0, 0, 1 FROM user_laboratory_progress
      WHERE status = 'completed' AND completed_at IS NOT NULL
    ) t
    GROUP BY user_id, day;
  END IF;
END $$;

-- Solo el backend (rol postgres) accede a esta tabla
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON TABLE user_daily_activity FROM anon, authenticated;
  END IF;
END $$;
ALTER TABLE user_daily_activity ENABLE ROW LEVEL SECURITY;

-- LIGAS SEMANALES "LA RUTA" (ver migrations/2026-11-26_ligas_la_ruta.sql)
-- (Versión inicial de 7 ligas; desde 2026-11-27 son 9, del Mar al Nevado: ver la sección
-- "Insignias nuevas" al final del archivo.)
-- Semana lunes–domingo (hora de Colombia), grupos de hasta 20. Sube el 25 % de arriba (>= 50 XP),
-- baja el 20 % de abajo. Cierre perezoso e idempotente: close_pending_league_weeks().
-- (Redefine add_daily_xp de la sección de rachas para inscribir en la liga al ganar XP.)
CREATE TABLE IF NOT EXISTS leagues (
  tier SMALLINT PRIMARY KEY CHECK (tier BETWEEN 1 AND 7),
  slug VARCHAR(60) UNIQUE NOT NULL,
  name VARCHAR(60) NOT NULL,
  habitat VARCHAR(60) NOT NULL,
  description TEXT NOT NULL
);

INSERT INTO leagues (tier, slug, name, habitat, description) VALUES
  (1, 'llanura-chiguiro',               'Chigüiro',        'Llanura',          'El inicio de la Ruta, en la sabana de los Llanos. El chigüiro, el roedor más grande del mundo, avanza tranquilo pero nunca se detiene.'),
  (2, 'manglar-cangrejo-azul',          'Cangrejo Azul',   'Manglar',          'Entre raíces y agua salada. El cangrejo azul se mueve de lado, pero siempre encuentra el camino.'),
  (3, 'selva-guacamaya',                'Guacamaya',       'Selva',            'La selva húmeda, ruidosa y llena de vida. La guacamaya se hace notar y no le teme a las alturas.'),
  (4, 'cafetal-colibri',                'Colibrí',         'Cafetal',          'Las laderas del Eje Cafetero. El colibrí es pequeño, pero bate las alas hasta 80 veces por segundo.'),
  (5, 'bosque-de-niebla-oso-de-anteojos','Oso de Anteojos','Bosque de niebla', 'Bosques andinos cubiertos de musgo y neblina. El oso de anteojos, el único oso de Suramérica, conoce cada sendero.'),
  (6, 'paramo-frailejon',               'Frailejón',       'Páramo',           'Sobre los 3.000 metros. El frailejón crece apenas un centímetro al año y produce el agua de medio país: paciencia pura.'),
  (7, 'nevado-condor',                  'Cóndor',          'Nevado',           'La cima de la Ruta. El cóndor de los Andes vuela más alto que nadie.')
ON CONFLICT (tier) DO UPDATE SET
  slug = EXCLUDED.slug, name = EXCLUDED.name, habitat = EXCLUDED.habitat, description = EXCLUDED.description;

ALTER TABLE users ADD COLUMN IF NOT EXISTS league_tier SMALLINT NOT NULL DEFAULT 1;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'users_league_tier_fkey') THEN
    ALTER TABLE users ADD CONSTRAINT users_league_tier_fkey FOREIGN KEY (league_tier) REFERENCES leagues(tier);
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS league_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  week_start DATE NOT NULL CHECK (EXTRACT(ISODOW FROM week_start) = 1),
  tier SMALLINT NOT NULL REFERENCES leagues(tier),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  closed_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_league_groups_week_tier ON league_groups(week_start, tier);

CREATE TABLE IF NOT EXISTS league_memberships (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  week_start DATE NOT NULL,
  group_id uuid NOT NULL REFERENCES league_groups(id) ON DELETE CASCADE,
  tier SMALLINT NOT NULL REFERENCES leagues(tier),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  weekly_xp INTEGER,           -- se fija al cerrar la semana
  final_position INTEGER,      -- se fija al cerrar la semana
  outcome VARCHAR(10) CHECK (outcome IN ('promoted', 'stayed', 'demoted', 'summit')),
  PRIMARY KEY (user_id, week_start)
);
CREATE INDEX IF NOT EXISTS idx_league_memberships_group ON league_memberships(group_id);

CREATE TABLE IF NOT EXISTS badges (
  slug VARCHAR(60) PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  description TEXT NOT NULL,
  league_tier SMALLINT REFERENCES leagues(tier),
  sort_order INTEGER NOT NULL DEFAULT 0
);

INSERT INTO badges (slug, name, description, league_tier, sort_order) VALUES
  ('liga-chiguiro-superada',        'Liga Chigüiro superada',        'Dejaste la Llanura y llegaste al Manglar.',                 1, 1),
  ('liga-cangrejo-azul-superada',   'Liga Cangrejo Azul superada',   'Saliste del Manglar y entraste a la Selva.',                 2, 2),
  ('liga-guacamaya-superada',       'Liga Guacamaya superada',       'Cruzaste la Selva y subiste al Cafetal.',                    3, 3),
  ('liga-colibri-superada',         'Liga Colibrí superada',         'Dejaste el Cafetal y entraste al Bosque de niebla.',         4, 4),
  ('liga-oso-de-anteojos-superada', 'Liga Oso de Anteojos superada', 'Atravesaste el Bosque de niebla y llegaste al Páramo.',       5, 5),
  ('liga-frailejon-superada',       'Liga Frailejón superada',       'Superaste el Páramo y llegaste al Nevado.',                  6, 6),
  ('cima-del-nevado',               'Cima del Nevado',               'Terminaste una semana entre los mejores de la Liga Cóndor.', 7, 7)
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name, description = EXCLUDED.description,
  league_tier = EXCLUDED.league_tier, sort_order = EXCLUDED.sort_order;

CREATE TABLE IF NOT EXISTS user_badges (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  badge_slug VARCHAR(60) NOT NULL REFERENCES badges(slug) ON DELETE CASCADE,
  earned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  week_start DATE,
  PRIMARY KEY (user_id, badge_slug)
);

-- Lunes (hora de Colombia) de la semana de un instante
CREATE OR REPLACE FUNCTION rutseg_week_start(p_at TIMESTAMPTZ)
RETURNS DATE
LANGUAGE sql
STABLE
SET search_path = public, pg_temp
AS $$ SELECT date_trunc('week', rutseg_day(p_at))::date $$;

CREATE OR REPLACE FUNCTION league_weekly_xp(p_user uuid, p_week_start DATE)
RETURNS INTEGER
LANGUAGE sql
STABLE
SET search_path = public, pg_temp
AS $$
  SELECT COALESCE(SUM(xp), 0)::int FROM user_daily_activity
  WHERE user_id = p_user AND day BETWEEN p_week_start AND p_week_start + 6
$$;

-- Cierra todas las semanas pasadas que sigan abiertas (en orden). Idempotente.
CREATE OR REPLACE FUNCTION close_pending_league_weeks()
RETURNS INTEGER
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  g RECORD;
  v_closed INTEGER := 0;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('rutseg_league_close'));
  FOR g IN
    SELECT * FROM league_groups
    WHERE closed_at IS NULL AND week_start < rutseg_week_start(now())
    ORDER BY week_start, tier, created_at
  LOOP
    WITH ranked AS (
      SELECT m.user_id,
             league_weekly_xp(m.user_id, g.week_start) AS xp,
             ROW_NUMBER() OVER (ORDER BY league_weekly_xp(m.user_id, g.week_start) DESC, m.joined_at) AS pos,
             COUNT(*) OVER () AS n
      FROM league_memberships m
      WHERE m.group_id = g.id
    ),
    decided AS (
      SELECT user_id, xp, pos,
        CASE
          WHEN pos <= GREATEST(1, CEIL(n * 0.25)) AND xp >= 50 AND g.tier = 7 THEN 'summit'
          WHEN pos <= GREATEST(1, CEIL(n * 0.25)) AND xp >= 50 THEN 'promoted'
          WHEN g.tier > 1 AND pos > n - FLOOR(n * 0.20) THEN 'demoted'
          ELSE 'stayed'
        END AS outcome
      FROM ranked
    )
    UPDATE league_memberships m
    SET weekly_xp = d.xp, final_position = d.pos, outcome = d.outcome
    FROM decided d
    WHERE m.group_id = g.id AND m.user_id = d.user_id;

    UPDATE users u
    SET league_tier = LEAST(7, GREATEST(1, u.league_tier + CASE m.outcome WHEN 'promoted' THEN 1 WHEN 'demoted' THEN -1 ELSE 0 END))
    FROM league_memberships m
    WHERE m.group_id = g.id AND m.user_id = u.id AND m.outcome IN ('promoted', 'demoted');

    INSERT INTO user_badges (user_id, badge_slug, week_start)
    SELECT m.user_id, b.slug, g.week_start
    FROM league_memberships m
    JOIN badges b ON b.league_tier = g.tier
    WHERE m.group_id = g.id AND m.outcome IN ('promoted', 'summit')
    ON CONFLICT (user_id, badge_slug) DO NOTHING;

    UPDATE league_groups SET closed_at = now() WHERE id = g.id;
    v_closed := v_closed + 1;
  END LOOP;
  RETURN v_closed;
END;
$$;

-- Mete al usuario en un grupo de su liga para la semana actual (si aún no está).
CREATE OR REPLACE FUNCTION ensure_league_membership(p_user uuid)
RETURNS uuid
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  v_week DATE := rutseg_week_start(now());
  v_tier SMALLINT;
  v_group uuid;
BEGIN
  SELECT group_id INTO v_group FROM league_memberships WHERE user_id = p_user AND week_start = v_week;
  IF v_group IS NOT NULL THEN
    RETURN v_group;
  END IF;

  PERFORM close_pending_league_weeks();  -- la liga de esta semana depende del cierre de la anterior

  SELECT league_tier INTO v_tier FROM users WHERE id = p_user;
  IF v_tier IS NULL THEN
    RETURN NULL;
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext('rutseg_league_assign:' || v_week::text || ':' || v_tier::text));

  SELECT g.id INTO v_group
  FROM league_groups g
  WHERE g.week_start = v_week AND g.tier = v_tier
    AND (SELECT COUNT(*) FROM league_memberships m WHERE m.group_id = g.id) < 20
  ORDER BY g.created_at
  LIMIT 1;

  IF v_group IS NULL THEN
    INSERT INTO league_groups (week_start, tier) VALUES (v_week, v_tier) RETURNING id INTO v_group;
  END IF;

  INSERT INTO league_memberships (user_id, week_start, group_id, tier)
  VALUES (p_user, v_week, v_group, v_tier)
  ON CONFLICT (user_id, week_start) DO NOTHING;

  SELECT group_id INTO v_group FROM league_memberships WHERE user_id = p_user AND week_start = v_week;
  RETURN v_group;
END;
$$;

-- add_daily_xp ahora también inscribe en la liga de la semana al ganar XP
CREATE OR REPLACE FUNCTION add_daily_xp(
  p_user uuid, p_at TIMESTAMPTZ, p_xp INTEGER, p_quizzes INTEGER, p_activities INTEGER, p_labs INTEGER
)
RETURNS void
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  INSERT INTO user_daily_activity (user_id, day, xp, quizzes, activities, labs_completed)
  VALUES (p_user, rutseg_day(p_at), p_xp, p_quizzes, p_activities, p_labs)
  ON CONFLICT (user_id, day) DO UPDATE SET
    xp = user_daily_activity.xp + EXCLUDED.xp,
    quizzes = user_daily_activity.quizzes + EXCLUDED.quizzes,
    activities = user_daily_activity.activities + EXCLUDED.activities,
    labs_completed = user_daily_activity.labs_completed + EXCLUDED.labs_completed,
    updated_at = now();

  IF p_xp > 0 AND rutseg_week_start(p_at) = rutseg_week_start(now()) THEN
    PERFORM ensure_league_membership(p_user);
  END IF;
END;
$$;

-- Solo el backend (rol postgres) accede a estas tablas
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON TABLE leagues, league_groups, league_memberships, badges, user_badges FROM anon, authenticated;
  END IF;
END $$;
ALTER TABLE leagues ENABLE ROW LEVEL SECURITY;
ALTER TABLE league_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE league_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_badges ENABLE ROW LEVEL SECURITY;

-- =============================================================================
-- Insignias de logros, protector de racha y perfil público (2026-11-27)
-- =============================================================================
-- ── 1. Columnas nuevas ──────────────────────────────────────────────────────
ALTER TABLE badges ADD COLUMN IF NOT EXISTS category VARCHAR(10) NOT NULL DEFAULT 'liga';
ALTER TABLE badges DROP CONSTRAINT IF EXISTS badges_category_chk;
ALTER TABLE badges ADD CONSTRAINT badges_category_chk CHECK (category IN ('liga', 'logro'));

ALTER TABLE users ADD COLUMN IF NOT EXISTS streak_freezes SMALLINT NOT NULL DEFAULT 0;
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_streak_freezes_chk;
ALTER TABLE users ADD CONSTRAINT users_streak_freezes_chk CHECK (streak_freezes BETWEEN 0 AND 2);

ALTER TABLE users ADD COLUMN IF NOT EXISTS profile_public BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE user_daily_activity ADD COLUMN IF NOT EXISTS protected BOOLEAN NOT NULL DEFAULT FALSE;

-- ── 2. Catálogo de logros ───────────────────────────────────────────────────
INSERT INTO badges (slug, name, description, league_tier, sort_order, category) VALUES
  ('primer-laboratorio',   'Primer laboratorio',    'Aprobaste tu primer laboratorio.',                                    NULL, 101, 'logro'),
  ('meta-cumplida',        'Meta cumplida',         'Cumpliste tu meta diaria por primera vez.',                           NULL, 102, 'logro'),
  ('racha-7',              'Racha de 7 días',       'Practicaste 7 días seguidos.',                                        NULL, 103, 'logro'),
  ('racha-30',             'Racha de 30 días',      'Practicaste 30 días seguidos.',                                       NULL, 104, 'logro'),
  ('racha-100',            'Racha de 100 días',     'Practicaste 100 días seguidos.',                                      NULL, 105, 'logro'),
  ('primer-curso',         'Primer curso completo', 'Terminaste todos los laboratorios de un curso y ganaste tu certificado.', NULL, 106, 'logro'),
  ('owasp-top10-completo', 'OWASP Top 10 completo', 'Completaste los 10 cursos del OWASP Top 10:2025.',                    NULL, 107, 'logro')
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name, description = EXCLUDED.description, league_tier = EXCLUDED.league_tier,
  sort_order = EXCLUDED.sort_order, category = EXCLUDED.category;

-- ── 3. Racha con protector ──────────────────────────────────────────────────
-- Los días protegidos unen la racha pero no suman a su largo.
-- La racha sigue "viva" si los días perdidos desde la última actividad se
-- pueden cubrir con los protectores que tiene el usuario (se gastan al volver).
DROP FUNCTION IF EXISTS user_streak(uuid);
CREATE FUNCTION user_streak(p_user uuid)
RETURNS TABLE (
  current_streak INTEGER, longest_streak INTEGER, active_today BOOLEAN,
  freezes INTEGER, freezes_pending INTEGER
)
LANGUAGE sql
STABLE
SET search_path = public, pg_temp
AS $$
  WITH d AS (
    SELECT day, xp > 0 AS active
    FROM user_daily_activity
    WHERE user_id = p_user AND (xp > 0 OR protected)
  ),
  g AS (
    SELECT day, active, day - (ROW_NUMBER() OVER (ORDER BY day))::int AS grp FROM d
  ),
  islands AS (
    SELECT MAX(day) AS end_day, (COUNT(*) FILTER (WHERE active))::int AS len FROM g GROUP BY grp
  ),
  last_island AS (SELECT end_day, len FROM islands ORDER BY end_day DESC LIMIT 1),
  f AS (SELECT COALESCE((SELECT streak_freezes FROM users WHERE id = p_user), 0)::int AS n),
  missed AS (
    SELECT GREATEST(0, rutseg_day(now()) - li.end_day - 1) AS n, li.len
    FROM last_island li
  )
  SELECT
    COALESCE((SELECT m.len FROM missed m, f WHERE m.n <= f.n), 0),
    COALESCE((SELECT MAX(len) FROM islands), 0),
    EXISTS (SELECT 1 FROM user_daily_activity WHERE user_id = p_user AND day = rutseg_day(now()) AND xp > 0),
    (SELECT n FROM f),
    COALESCE((SELECT m.n FROM missed m, f WHERE m.n <= f.n AND m.len > 0), 0)
$$;

-- ── 4. Logros (y certificados al 100 %) ─────────────────────────────────────
CREATE OR REPLACE FUNCTION award_achievements(p_user uuid)
RETURNS void
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  v_longest INTEGER;
  v_goal INTEGER;
BEGIN
  -- Certificado de todo curso inscrito con el 100 % de sus labs publicados
  INSERT INTO certificates (user_id, course_id, labs_count_at_issue, issued_at)
  SELECT ce.user_id, ce.course_id, t.lab_count, COALESCE(d.last_completed_at, now())
  FROM course_enrollments ce
  JOIN (
    SELECT cm.course_id, COUNT(DISTINCT l.id) AS lab_count
    FROM course_modules cm
    JOIN laboratories l ON l.module_id = cm.id AND l.is_published
    GROUP BY cm.course_id
  ) t ON t.course_id = ce.course_id
  JOIN LATERAL (
    SELECT COUNT(DISTINCT ulp.laboratory_id) AS done, MAX(ulp.completed_at) AS last_completed_at
    FROM user_laboratory_progress ulp
    JOIN laboratories l ON l.id = ulp.laboratory_id AND l.is_published
    JOIN course_modules cm ON cm.id = l.module_id
    WHERE ulp.user_id = ce.user_id AND cm.course_id = ce.course_id AND ulp.status = 'completed'
  ) d ON TRUE
  WHERE ce.user_id = p_user AND t.lab_count > 0 AND d.done = t.lab_count
  ON CONFLICT (user_id, course_id) DO NOTHING;

  -- Primer laboratorio
  INSERT INTO user_badges (user_id, badge_slug, earned_at)
  SELECT p_user, 'primer-laboratorio', COALESCE(MIN(completed_at), now())
  FROM user_laboratory_progress
  WHERE user_id = p_user AND status = 'completed'
  HAVING COUNT(*) > 0
  ON CONFLICT DO NOTHING;

  -- Meta cumplida (con la meta que tiene hoy)
  SELECT daily_goal_xp INTO v_goal FROM users WHERE id = p_user;
  INSERT INTO user_badges (user_id, badge_slug, earned_at)
  SELECT p_user, 'meta-cumplida',
         CASE WHEN MIN(day) = rutseg_day(now()) THEN now()
              ELSE (MIN(day)::timestamp + interval '23 hours 59 minutes') AT TIME ZONE 'America/Bogota' END
  FROM user_daily_activity
  WHERE user_id = p_user AND xp >= COALESCE(v_goal, 50)
  HAVING COUNT(*) > 0
  ON CONFLICT DO NOTHING;

  -- Rachas
  SELECT longest_streak INTO v_longest FROM user_streak(p_user);
  INSERT INTO user_badges (user_id, badge_slug, earned_at)
  SELECT p_user, v.slug, now()
  FROM (VALUES ('racha-7', 7), ('racha-30', 30), ('racha-100', 100)) AS v(slug, days)
  WHERE COALESCE(v_longest, 0) >= v.days
  ON CONFLICT DO NOTHING;

  -- Primer curso completo
  INSERT INTO user_badges (user_id, badge_slug, earned_at)
  SELECT p_user, 'primer-curso', MIN(issued_at)
  FROM certificates WHERE user_id = p_user
  HAVING COUNT(*) > 0
  ON CONFLICT DO NOTHING;

  -- Los 10 cursos del OWASP Top 10:2025
  INSERT INTO user_badges (user_id, badge_slug, earned_at)
  SELECT p_user, 'owasp-top10-completo', MAX(ct.issued_at)
  FROM courses c
  LEFT JOIN certificates ct ON ct.course_id = c.id AND ct.user_id = p_user
  WHERE c.is_published AND c.standard_reference LIKE 'OWASP Top 10:2025%'
  HAVING COUNT(*) >= 10 AND COUNT(ct.id) = COUNT(*)
  ON CONFLICT DO NOTHING;
END;
$$;

-- ── 5. add_daily_xp: protector de racha + logros ────────────────────────────
CREATE OR REPLACE FUNCTION add_daily_xp(
  p_user uuid, p_at TIMESTAMPTZ, p_xp INTEGER, p_quizzes INTEGER, p_activities INTEGER, p_labs INTEGER
)
RETURNS void
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  v_day DATE := rutseg_day(p_at);
  v_first BOOLEAN;
  v_last DATE;
  v_missed INTEGER;
  v_freezes INTEGER;
  v_streak INTEGER;
BEGIN
  -- ¿Es el primer XP de hoy? (solo se aplica a la actividad del día actual)
  v_first := p_xp > 0 AND v_day = rutseg_day(now()) AND NOT EXISTS (
    SELECT 1 FROM user_daily_activity WHERE user_id = p_user AND day = v_day AND xp > 0
  );

  IF v_first THEN
    SELECT streak_freezes INTO v_freezes FROM users WHERE id = p_user FOR UPDATE;
    SELECT MAX(day) INTO v_last FROM user_daily_activity
    WHERE user_id = p_user AND day < v_day AND (xp > 0 OR protected);
    v_missed := v_day - v_last - 1;
    -- Si los días perdidos caben en los protectores, se cubren y la racha sigue
    IF v_last IS NOT NULL AND v_missed BETWEEN 1 AND COALESCE(v_freezes, 0) THEN
      INSERT INTO user_daily_activity (user_id, day, xp, protected)
      SELECT p_user, g::date, 0, TRUE
      FROM generate_series((v_last + 1)::timestamp, (v_day - 1)::timestamp, interval '1 day') AS g
      ON CONFLICT (user_id, day) DO UPDATE SET protected = TRUE, updated_at = now();
      UPDATE users SET streak_freezes = streak_freezes - v_missed WHERE id = p_user;
    END IF;
  END IF;

  INSERT INTO user_daily_activity (user_id, day, xp, quizzes, activities, labs_completed)
  VALUES (p_user, v_day, p_xp, p_quizzes, p_activities, p_labs)
  ON CONFLICT (user_id, day) DO UPDATE SET
    xp = user_daily_activity.xp + EXCLUDED.xp,
    quizzes = user_daily_activity.quizzes + EXCLUDED.quizzes,
    activities = user_daily_activity.activities + EXCLUDED.activities,
    labs_completed = user_daily_activity.labs_completed + EXCLUDED.labs_completed,
    updated_at = now();

  -- Cada 7 días de racha se gana un protector (máximo 2)
  IF v_first THEN
    SELECT current_streak INTO v_streak FROM user_streak(p_user);
    IF v_streak > 0 AND v_streak % 7 = 0 THEN
      UPDATE users SET streak_freezes = LEAST(2, streak_freezes + 1) WHERE id = p_user;
    END IF;
  END IF;

  IF p_xp > 0 AND rutseg_week_start(p_at) = rutseg_week_start(now()) THEN
    PERFORM ensure_league_membership(p_user);
  END IF;

  IF p_xp > 0 THEN
    PERFORM award_achievements(p_user);
  END IF;
END;
$$;

-- ── 6. Relleno de logros para todos ─────────────────────────────────────────
DO $$
DECLARE u record;
BEGIN
  FOR u IN SELECT id FROM users WHERE deleted_at IS NULL LOOP
    PERFORM award_achievements(u.id);
  END LOOP;
END $$;

-- Nombres de La Ruta para los logros + insignias sin ver (2026-11-27)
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

-- =============================================================================
-- Remodelación, tanda 1 (2026-11-27): actividades interactivas, terminal con
-- respuestas alternativas y pistas, aviso ético y regla de puntos.
-- El contenido de los cursos se ajusta en migrations/2026-11-27_tanda1_*.sql.
-- =============================================================================
ALTER TABLE question_activities ADD COLUMN IF NOT EXISTS activity_type VARCHAR(20) NOT NULL DEFAULT 'terminal';
ALTER TABLE question_activities DROP CONSTRAINT IF EXISTS question_activities_type_chk;
ALTER TABLE question_activities ADD CONSTRAINT question_activities_type_chk
  CHECK (activity_type IN ('terminal', 'code_review', 'classify', 'order', 'http', 'log', 'packets', 'memory'));
ALTER TABLE question_activities ADD COLUMN IF NOT EXISTS config JSONB NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE question_activities ADD COLUMN IF NOT EXISTS solution JSONB NOT NULL DEFAULT '{}'::jsonb;

-- ── 2. Terminal: respuestas alternativas y pista ────────────────────────────
ALTER TABLE question_activities ADD COLUMN IF NOT EXISTS accepted_action_keys TEXT[] NOT NULL DEFAULT '{}';
ALTER TABLE question_activities ADD COLUMN IF NOT EXISTS hint TEXT;

ALTER TABLE laboratories ADD COLUMN IF NOT EXISTS ethics_notice BOOLEAN NOT NULL DEFAULT FALSE;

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

-- ─── Contenido de cursos como código (2026-11-27, tanda 2) ─────────────────
-- Sincroniza un curso completo desde su definición en JSON (la genera
-- backend/database/content/build.py). Idempotente:
--   · actualiza en su lugar curso, módulos (por slug), labs (por slug dentro del
--     curso; si cambió de módulo se mueve con su progreso), preguntas (por número),
--     opciones (por número) y actividades (por pregunta);
--   · borra preguntas y opciones sobrantes, y módulos que quedaron vacíos;
--   · si una actividad cambia de tipo o de respuesta, borra su avance anterior;
--   · recalcula preguntas requeridas, minutos estimados y puntos de cada lab;
--   · falla si el curso tiene labs que no están en la definición.
--   · deja la fecha de revisión del curso (content_reviewed_at) en el día en que se aplica (hora de Colombia).
CREATE OR REPLACE FUNCTION sync_course_content(p jsonb)
RETURNS void
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $fn$
DECLARE
  v_course uuid; v_mod uuid; v_lab uuid; v_q uuid;
  m jsonb; l jsonb; q jsonb; a jsonb;
  mpos int := 0; lpos int; qpos int; opos int; v_expected text;
BEGIN
  INSERT INTO courses (slug, title, description, difficulty, is_published, standard_reference, content_reviewed_at, created_by)
  VALUES (p->>'slug', p->>'title', p->>'description', (p->>'difficulty')::course_diff, COALESCE((p->>'published')::boolean, TRUE),
    p->>'standard_reference', (now() AT TIME ZONE 'America/Bogota')::date,
    (SELECT id FROM users WHERE role = 'admin' ORDER BY created_at LIMIT 1))
  ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, description = EXCLUDED.description,
    difficulty = EXCLUDED.difficulty, is_published = EXCLUDED.is_published, standard_reference = EXCLUDED.standard_reference,
    content_reviewed_at = EXCLUDED.content_reviewed_at
  RETURNING id INTO v_course;

  -- Libera las posiciones para reordenar sin chocar con los índices únicos
  UPDATE course_modules SET position = position + 1000 WHERE course_id = v_course AND position < 1000;
  UPDATE laboratories l SET position = l.position + 1000 FROM course_modules cm
  WHERE cm.id = l.module_id AND cm.course_id = v_course AND l.position < 1000;

  FOR m IN SELECT * FROM jsonb_array_elements(p->'modules') LOOP
    mpos := mpos + 1;
    INSERT INTO course_modules (course_id, slug, title, description, position)
    VALUES (v_course, m->>'slug', m->>'title', m->>'description', mpos)
    ON CONFLICT (course_id, slug) DO UPDATE SET title = EXCLUDED.title, description = EXCLUDED.description, position = EXCLUDED.position
    RETURNING id INTO v_mod;

    lpos := 0;
    FOR l IN SELECT * FROM jsonb_array_elements(m->'labs') LOOP
      lpos := lpos + 1;
      -- Si el lab ya existe en otro módulo del curso, se mueve (conserva su progreso).
      -- Llega con una posición temporal propia (3000 + destino) para no chocar con
      -- las posiciones temporales (1000 + n) de los labs que siguen en ese módulo.
      UPDATE laboratories SET module_id = v_mod, position = 3000 + lpos WHERE id = (
        SELECT lb.id FROM laboratories lb JOIN course_modules cm ON cm.id = lb.module_id
        WHERE cm.course_id = v_course AND lb.slug = l->>'slug' AND lb.module_id <> v_mod LIMIT 1);
      INSERT INTO laboratories (module_id, slug, title, content_markdown, position, estimated_minutes,
        quiz_questions_required, points, is_published, ethics_notice)
      VALUES (v_mod, l->>'slug', l->>'title', l->>'content', lpos, 10, jsonb_array_length(l->'questions'), 100,
        COALESCE((l->>'published')::boolean, TRUE), COALESCE((l->>'ethics')::boolean, FALSE))
      ON CONFLICT (module_id, slug) DO UPDATE SET title = EXCLUDED.title, content_markdown = EXCLUDED.content_markdown,
        position = EXCLUDED.position, is_published = EXCLUDED.is_published, ethics_notice = EXCLUDED.ethics_notice
      RETURNING id INTO v_lab;

      qpos := 0;
      FOR q IN SELECT * FROM jsonb_array_elements(l->'questions') LOOP
        qpos := qpos + 1;
        a := q->'activity';
        INSERT INTO laboratory_questions (laboratory_id, question_order, question_type, question_text, explanation)
        VALUES (v_lab, qpos, CASE WHEN a IS NULL OR a = 'null'::jsonb THEN 'multiple_choice' ELSE 'activity_response' END,
          q->>'text', q->>'explanation')
        ON CONFLICT (laboratory_id, question_order) DO UPDATE SET question_type = EXCLUDED.question_type,
          question_text = EXCLUDED.question_text, explanation = EXCLUDED.explanation
        RETURNING id INTO v_q;

        IF a IS NULL OR a = 'null'::jsonb THEN
          DELETE FROM question_activities WHERE question_id = v_q;
          DELETE FROM laboratory_question_options WHERE question_id = v_q AND option_order > jsonb_array_length(q->'options');
          opos := 0;
          FOR a IN SELECT * FROM jsonb_array_elements(q->'options') LOOP
            opos := opos + 1;
            INSERT INTO laboratory_question_options (question_id, option_order, option_text, is_correct)
            VALUES (v_q, opos, a->>0, (a->>1)::boolean)
            ON CONFLICT (question_id, option_order) DO UPDATE SET option_text = EXCLUDED.option_text, is_correct = EXCLUDED.is_correct;
          END LOOP;
        ELSE
          v_expected := CASE WHEN a->>'type' = 'terminal' THEN a->>'expected' ELSE a->>'type' END;
          DELETE FROM laboratory_question_options WHERE question_id = v_q;
          -- Si la actividad cambió de tipo o de respuesta, su avance anterior ya no aplica
          DELETE FROM user_activity_progress WHERE activity_id IN (SELECT id FROM question_activities WHERE question_id = v_q
            AND (activity_type IS DISTINCT FROM a->>'type' OR expected_action_key IS DISTINCT FROM v_expected));
          INSERT INTO question_activities (question_id, title, instructions_markdown, expected_action_key, success_feedback,
            is_published, activity_type, config, solution, accepted_action_keys, hint)
          VALUES (v_q, a->>'title', a->>'instructions', v_expected, a->>'success', TRUE, a->>'type',
            COALESCE(a->'config', '{}'::jsonb), COALESCE(a->'solution', '{}'::jsonb),
            ARRAY(SELECT jsonb_array_elements_text(COALESCE(a->'accepted', '[]'::jsonb))), a->>'hint')
          ON CONFLICT (question_id) DO UPDATE SET title = EXCLUDED.title, instructions_markdown = EXCLUDED.instructions_markdown,
            expected_action_key = EXCLUDED.expected_action_key, success_feedback = EXCLUDED.success_feedback, is_published = TRUE,
            activity_type = EXCLUDED.activity_type, config = EXCLUDED.config, solution = EXCLUDED.solution,
            accepted_action_keys = EXCLUDED.accepted_action_keys, hint = EXCLUDED.hint;
        END IF;
      END LOOP;

      DELETE FROM laboratory_questions WHERE laboratory_id = v_lab AND question_order > qpos;
      UPDATE laboratories SET quiz_questions_required = qpos,
        estimated_minutes = estimate_lab_minutes(v_lab), points = recommended_lab_points(v_lab) WHERE id = v_lab;
    END LOOP;
  END LOOP;

  -- Módulos que ya no existen (solo si quedaron vacíos)
  DELETE FROM course_modules cm WHERE cm.course_id = v_course
    AND cm.slug NOT IN (SELECT x->>'slug' FROM jsonb_array_elements(p->'modules') x)
    AND NOT EXISTS (SELECT 1 FROM laboratories lb WHERE lb.module_id = cm.id);
  IF EXISTS (SELECT 1 FROM laboratories lb JOIN course_modules cm ON cm.id = lb.module_id
             WHERE cm.course_id = v_course AND lb.position >= 1000) THEN
    RAISE EXCEPTION 'El curso % tiene labs que no están en la definición: muévelos o agrégalos.', p->>'slug';
  END IF;
END;
$fn$;

-- Solo el dueño de la base (migraciones) puede sincronizar contenido
REVOKE EXECUTE ON FUNCTION sync_course_content(jsonb) FROM PUBLIC;
DO $r$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    EXECUTE 'REVOKE EXECUTE ON FUNCTION sync_course_content(jsonb) FROM anon, authenticated';
  END IF;
END $r$;

-- =============================================================================
-- Insignias nuevas (2026-11-27): La Ruta de 9 ligas (Mar → Nevado) y 9 logros.
-- Ver migrations/2026-11-27_insignias_la_ruta_logros.sql. Reemplaza las ligas,
-- insignias y award_achievements() de las secciones anteriores.
-- =============================================================================

-- ── 1. Ligas: de 7 a 9 ──────────────────────────────────────────────────────
ALTER TABLE leagues DROP CONSTRAINT IF EXISTS leagues_tier_check;
ALTER TABLE leagues ADD CONSTRAINT leagues_tier_check CHECK (tier BETWEEN 1 AND 9);

-- Slugs temporales para no chocar con el UNIQUE al reordenar
UPDATE leagues SET slug = 'tmp-' || tier WHERE slug NOT LIKE 'tmp-%';

INSERT INTO leagues (tier, slug, name, habitat, description) VALUES
  (1, 'mar-ballena-jorobada',          'Ballena Jorobada',  'Mar',           'El inicio de la Ruta, en el océano. Cada año la ballena jorobada viaja miles de kilómetros hasta las costas de Colombia: todo gran recorrido empieza con el primer salto.'),
  (2, 'manglar-cangrejo-azul',         'Cangrejo Azul',     'Manglar',       'Donde se encuentran la tierra y el agua. El cangrejo azul se mueve de lado, pero siempre encuentra el camino.'),
  (3, 'rio-delfin-rosado',             'Delfín Rosado',     'Río',           'Los ríos conectan territorios. El delfín rosado navega el Amazonas y el Orinoco guiándose por el eco.'),
  (4, 'desierto-cardenal-guajiro',     'Cardenal Guajiro',  'Desierto',      'Los paisajes áridos de La Guajira. El cardenal guajiro pone el rojo entre cactus, viento y arena.'),
  (5, 'bosque-seco-titi-cabeciblanco', 'Tití Cabeciblanco', 'Bosque Seco',   'El bosque seco del Caribe, uno de los ecosistemas más amenazados del país. El tití cabeciblanco solo vive en Colombia.'),
  (6, 'llanura-chiguiro',              'Chigüiro',          'Llanura',       'La sabana de los Llanos. El chigüiro, el roedor más grande del mundo, avanza tranquilo pero nunca se detiene.'),
  (7, 'amazonia-jaguar',               'Jaguar',            'Amazonía',      'El corazón salvaje de la selva. El jaguar no se apura: observa, espera y acierta.'),
  (8, 'bosque-andino-oso-de-anteojos', 'Oso de Anteojos',   'Bosque Andino', 'Bosques andinos cubiertos de musgo y neblina. El oso de anteojos, el único oso de Suramérica, es el guardián de los Andes.'),
  (9, 'nevado-condor',                 'Cóndor',            'Nevado',        'La cima de la Ruta. El cóndor de los Andes, símbolo de libertad, vuela sobre todos los paisajes que cruzaste.')
ON CONFLICT (tier) DO UPDATE SET
  slug = EXCLUDED.slug, name = EXCLUDED.name, habitat = EXCLUDED.habitat, description = EXCLUDED.description;

-- ── 2. Catálogo de insignias ────────────────────────────────────────────────
INSERT INTO badges (slug, name, description, league_tier, sort_order, category) VALUES
  ('liga-ballena-jorobada-superada',  'Liga Ballena Jorobada superada',  'Dejaste el Mar y llegaste al Manglar.',                        1, 1, 'liga'),
  ('liga-cangrejo-azul-superada',     'Liga Cangrejo Azul superada',     'Saliste del Manglar y seguiste el Río.',                       2, 2, 'liga'),
  ('liga-delfin-rosado-superada',     'Liga Delfín Rosado superada',     'Remontaste el Río y llegaste al Desierto.',                    3, 3, 'liga'),
  ('liga-cardenal-guajiro-superada',  'Liga Cardenal Guajiro superada',  'Cruzaste el Desierto y entraste al Bosque Seco.',              4, 4, 'liga'),
  ('liga-titi-cabeciblanco-superada', 'Liga Tití Cabeciblanco superada', 'Dejaste el Bosque Seco y bajaste a la Llanura.',              5, 5, 'liga'),
  ('liga-chiguiro-superada',          'Liga Chigüiro superada',          'Atravesaste la Llanura y llegaste a la Amazonía.',             6, 6, 'liga'),
  ('liga-jaguar-superada',            'Liga Jaguar superada',            'Saliste de la Amazonía y subiste al Bosque Andino.',           7, 7, 'liga'),
  ('liga-oso-de-anteojos-superada',   'Liga Oso de Anteojos superada',   'Atravesaste el Bosque Andino y llegaste al Nevado.',           8, 8, 'liga'),
  ('cima-del-nevado',                 'Cima del Nevado',                 'Terminaste una semana entre los mejores de la Liga Cóndor: llegaste a la cima de la Ruta.', 9, 9, 'liga'),
  ('primeros-pasos',  'Primeros pasos',  'Completaste tu primera actividad.',                                  NULL, 101, 'logro'),
  ('colibri-veloz',   'Colibrí veloz',   'Completaste 5 actividades.',                                         NULL, 102, 'logro'),
  ('destello-dorado', 'Destello dorado', 'Sacaste puntuación perfecta (100 %) en 5 laboratorios.',            NULL, 103, 'logro'),
  ('constancia',      'Constancia',      'Mantuviste una racha de 7 días.',                                    NULL, 104, 'logro'),
  ('explorador',      'Explorador',      'Probaste 3 cursos diferentes.',                                      NULL, 105, 'logro'),
  ('resistente',      'Resistente',      'Superaste una actividad después de varios intentos.',               NULL, 106, 'logro'),
  ('adaptable',       'Adaptable',       'Completaste actividades de 5 tipos diferentes.',                     NULL, 107, 'logro'),
  ('guardian',        'Guardián',        'Desbloqueaste 10 insignias.',                                        NULL, 108, 'logro'),
  ('logro-especial',  'Logro especial',  'Completaste un curso al 100 % y ganaste tu certificado.',           NULL, 109, 'logro'),
  ('guacharaca-madrugadora', 'Guacharaca madrugadora', 'Aprobaste un laboratorio de madrugada, entre las 4:00 y las 7:59.', NULL, 110, 'logro'),
  ('mono-nocturno',          'Mono nocturno',          'Aprobaste un laboratorio de noche, entre las 22:00 y las 3:59.',    NULL, 111, 'logro')
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name, description = EXCLUDED.description, league_tier = EXCLUDED.league_tier,
  sort_order = EXCLUDED.sort_order, category = EXCLUDED.category;

-- Logros con la misma condición: se pasan con su fecha y su "visto"
UPDATE user_badges ub SET badge_slug = v.new
FROM (VALUES ('primer-laboratorio', 'primeros-pasos'), ('racha-7', 'constancia'), ('primer-curso', 'logro-especial')) AS v(old, new)
WHERE ub.badge_slug = v.old
  AND NOT EXISTS (SELECT 1 FROM user_badges x WHERE x.user_id = ub.user_id AND x.badge_slug = v.new);

-- Lo que ya no existe (borra también las insignias ganadas de esos logros)
DELETE FROM badges WHERE slug IN (
  'primer-laboratorio', 'meta-cumplida', 'racha-7', 'racha-30', 'racha-100', 'primer-curso', 'owasp-top10-completo',
  'liga-guacamaya-superada', 'liga-colibri-superada', 'liga-frailejon-superada'
);

-- ── 3. Cierre semanal con 9 ligas ───────────────────────────────────────────
CREATE OR REPLACE FUNCTION close_pending_league_weeks()
RETURNS INTEGER
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  g RECORD;
  v_closed INTEGER := 0;
  v_top SMALLINT;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('rutseg_league_close'));
  SELECT MAX(tier) INTO v_top FROM leagues;
  FOR g IN
    SELECT * FROM league_groups
    WHERE closed_at IS NULL AND week_start < rutseg_week_start(now())
    ORDER BY week_start, tier, created_at
  LOOP
    WITH ranked AS (
      SELECT m.user_id,
             league_weekly_xp(m.user_id, g.week_start) AS xp,
             ROW_NUMBER() OVER (ORDER BY league_weekly_xp(m.user_id, g.week_start) DESC, m.joined_at) AS pos,
             COUNT(*) OVER () AS n
      FROM league_memberships m
      WHERE m.group_id = g.id
    ),
    decided AS (
      SELECT user_id, xp, pos,
        CASE
          WHEN pos <= GREATEST(1, CEIL(n * 0.25)) AND xp >= 50 AND g.tier = v_top THEN 'summit'
          WHEN pos <= GREATEST(1, CEIL(n * 0.25)) AND xp >= 50 THEN 'promoted'
          WHEN g.tier > 1 AND pos > n - FLOOR(n * 0.20) THEN 'demoted'
          ELSE 'stayed'
        END AS outcome
      FROM ranked
    )
    UPDATE league_memberships m
    SET weekly_xp = d.xp, final_position = d.pos, outcome = d.outcome
    FROM decided d
    WHERE m.group_id = g.id AND m.user_id = d.user_id;

    UPDATE users u
    SET league_tier = LEAST(v_top, GREATEST(1, u.league_tier + CASE m.outcome WHEN 'promoted' THEN 1 WHEN 'demoted' THEN -1 ELSE 0 END))
    FROM league_memberships m
    WHERE m.group_id = g.id AND m.user_id = u.id AND m.outcome IN ('promoted', 'demoted');

    INSERT INTO user_badges (user_id, badge_slug, week_start)
    SELECT m.user_id, b.slug, g.week_start
    FROM league_memberships m
    JOIN badges b ON b.league_tier = g.tier AND b.category = 'liga'
    WHERE m.group_id = g.id AND m.outcome IN ('promoted', 'summit')
    ON CONFLICT (user_id, badge_slug) DO NOTHING;

    UPDATE league_groups SET closed_at = now() WHERE id = g.id;
    v_closed := v_closed + 1;
  END LOOP;

  -- Guardián (10 insignias) también puede llegar con una insignia de liga
  IF v_closed > 0 THEN
    PERFORM award_achievements(x.user_id)
    FROM (SELECT DISTINCT m.user_id FROM league_memberships m
          JOIN league_groups lg ON lg.id = m.group_id
          WHERE lg.closed_at = now() AND m.outcome IN ('promoted', 'summit')) x;
  END IF;
  RETURN v_closed;
END;
$$;

-- ── 4. Logros ───────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION award_achievements(p_user uuid)
RETURNS void
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  v_longest INTEGER;
BEGIN
  -- Certificado de todo curso inscrito con el 100 % de sus labs publicados
  INSERT INTO certificates (user_id, course_id, labs_count_at_issue, issued_at)
  SELECT ce.user_id, ce.course_id, t.lab_count, COALESCE(d.last_completed_at, now())
  FROM course_enrollments ce
  JOIN (
    SELECT cm.course_id, COUNT(DISTINCT l.id) AS lab_count
    FROM course_modules cm
    JOIN laboratories l ON l.module_id = cm.id AND l.is_published
    GROUP BY cm.course_id
  ) t ON t.course_id = ce.course_id
  JOIN LATERAL (
    SELECT COUNT(DISTINCT ulp.laboratory_id) AS done, MAX(ulp.completed_at) AS last_completed_at
    FROM user_laboratory_progress ulp
    JOIN laboratories l ON l.id = ulp.laboratory_id AND l.is_published
    JOIN course_modules cm ON cm.id = l.module_id
    WHERE ulp.user_id = ce.user_id AND cm.course_id = ce.course_id AND ulp.status = 'completed'
  ) d ON TRUE
  WHERE ce.user_id = p_user AND t.lab_count > 0 AND d.done = t.lab_count
  ON CONFLICT (user_id, course_id) DO NOTHING;

  -- Actividades completadas: labs aprobados + actividades interactivas logradas
  -- Primeros pasos (1) y Colibrí veloz (5): la fecha es la de la actividad n.º 1 / n.º 5
  INSERT INTO user_badges (user_id, badge_slug, earned_at)
  SELECT p_user, v.slug, COALESCE(a.done_at, now())
  FROM (VALUES ('primeros-pasos', 1), ('colibri-veloz', 5)) AS v(slug, n)
  JOIN LATERAL (
    SELECT done_at FROM (
      SELECT completed_at AS done_at FROM user_laboratory_progress
      WHERE user_id = p_user AND status = 'completed'
      UNION ALL
      SELECT completed_at FROM user_activity_progress
      WHERE user_id = p_user AND status = 'completed'
    ) x
    ORDER BY done_at NULLS LAST
    OFFSET v.n - 1 LIMIT 1
  ) a ON TRUE
  ON CONFLICT DO NOTHING;

  -- Destello dorado: 100 % en el quiz de 5 labs distintos
  INSERT INTO user_badges (user_id, badge_slug, earned_at)
  SELECT p_user, 'destello-dorado', now()
  FROM user_laboratory_progress
  WHERE user_id = p_user AND best_score_percent >= 100
  HAVING COUNT(*) >= 5
  ON CONFLICT DO NOTHING;

  -- Constancia: racha de 7 días
  SELECT longest_streak INTO v_longest FROM user_streak(p_user);
  INSERT INTO user_badges (user_id, badge_slug, earned_at)
  SELECT p_user, 'constancia', now()
  WHERE COALESCE(v_longest, 0) >= 7
  ON CONFLICT DO NOTHING;

  -- Explorador: quiz enviado o actividad intentada en 3 cursos distintos
  INSERT INTO user_badges (user_id, badge_slug, earned_at)
  SELECT p_user, 'explorador', now()
  FROM (
    SELECT cm.course_id
    FROM submissions s
    JOIN laboratories l ON l.id = s.laboratory_id
    JOIN course_modules cm ON cm.id = l.module_id
    WHERE s.user_id = p_user
    UNION
    SELECT cm.course_id
    FROM activity_action_logs al
    JOIN question_activities a ON a.id = al.activity_id
    JOIN laboratory_questions q ON q.id = a.question_id
    JOIN laboratories l ON l.id = q.laboratory_id
    JOIN course_modules cm ON cm.id = l.module_id
    WHERE al.user_id = p_user
  ) c
  HAVING COUNT(*) >= 3
  ON CONFLICT DO NOTHING;

  -- Resistente: lab aprobado después de reprobar el quiz, o actividad lograda tras 2+ fallos
  INSERT INTO user_badges (user_id, badge_slug, earned_at)
  SELECT p_user, 'resistente', now()
  WHERE EXISTS (
    SELECT 1 FROM user_laboratory_progress ulp
    WHERE ulp.user_id = p_user AND ulp.status = 'completed'
      AND EXISTS (SELECT 1 FROM submissions s
                  WHERE s.user_id = p_user AND s.laboratory_id = ulp.laboratory_id AND s.score_percent < 60
                    AND s.submitted_at <= COALESCE(ulp.completed_at, now()))
  ) OR EXISTS (
    SELECT 1 FROM user_activity_progress uap
    WHERE uap.user_id = p_user AND uap.status = 'completed'
      AND (SELECT COUNT(*) FROM activity_action_logs al
           WHERE al.user_id = p_user AND al.activity_id = uap.activity_id AND NOT al.is_correct
             AND al.created_at <= COALESCE(uap.completed_at, now())) >= 2
  )
  ON CONFLICT DO NOTHING;

  -- Adaptable: actividades interactivas logradas de 5 tipos distintos
  INSERT INTO user_badges (user_id, badge_slug, earned_at)
  SELECT p_user, 'adaptable', now()
  FROM user_activity_progress uap
  JOIN question_activities a ON a.id = uap.activity_id
  WHERE uap.user_id = p_user AND uap.status = 'completed'
  HAVING COUNT(DISTINCT a.activity_type) >= 5
  ON CONFLICT DO NOTHING;

  -- Logro especial: un curso al 100 %
  INSERT INTO user_badges (user_id, badge_slug, earned_at)
  SELECT p_user, 'logro-especial', MIN(issued_at)
  FROM certificates WHERE user_id = p_user
  HAVING COUNT(*) > 0
  ON CONFLICT DO NOTHING;

  -- Guacharaca madrugadora y Mono nocturno: aprobar un lab de madrugada (4:00–7:59)
  -- o de noche (22:00–3:59), en hora de Colombia; la fecha es la del primero
  INSERT INTO user_badges (user_id, badge_slug, earned_at)
  SELECT p_user, x.slug, MIN(x.completed_at)
  FROM (
    SELECT ulp.completed_at,
      CASE WHEN t.h BETWEEN 4 AND 7 THEN 'guacharaca-madrugadora'
           WHEN t.h >= 22 OR t.h < 4 THEN 'mono-nocturno' END AS slug
    FROM user_laboratory_progress ulp,
      LATERAL (SELECT EXTRACT(HOUR FROM ulp.completed_at AT TIME ZONE 'America/Bogota')::int AS h) t
    WHERE ulp.user_id = p_user AND ulp.status = 'completed' AND ulp.completed_at IS NOT NULL
  ) x
  WHERE x.slug IS NOT NULL
  GROUP BY x.slug
  ON CONFLICT DO NOTHING;

  -- Guardián: 10 insignias de cualquier tipo (va de último)
  INSERT INTO user_badges (user_id, badge_slug, earned_at)
  SELECT p_user, 'guardian', now()
  FROM user_badges
  WHERE user_id = p_user AND badge_slug <> 'guardian'
  HAVING COUNT(*) >= 10
  ON CONFLICT DO NOTHING;
END;
$$;

-- ── 5. Relleno para todos ───────────────────────────────────────────────────
DO $$
DECLARE u record;
BEGIN
  FOR u IN SELECT id FROM users WHERE deleted_at IS NULL LOOP
    PERFORM award_achievements(u.id);
  END LOOP;
END $$;

-- =============================================================================
-- §10 Crecimiento (2026-11-28): reto del día, test de perfil y correos de recordatorio.
-- Detalle en migrations/2026-11-28_reto_perfil_correos.sql.
-- =============================================================================
-- ── 1. Reto del día ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS daily_challenge_answers (
  user_id            uuid        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day                date        NOT NULL,
  question_id        uuid        NOT NULL REFERENCES laboratory_questions(id) ON DELETE CASCADE,
  selected_option_id uuid        REFERENCES laboratory_question_options(id) ON DELETE SET NULL,
  is_correct         boolean     NOT NULL DEFAULT FALSE,
  xp                 integer     NOT NULL DEFAULT 0,
  answered_at        timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, day)
);
ALTER TABLE daily_challenge_answers ENABLE ROW LEVEL SECURITY;

-- La base calcula si acertó y el XP: el backend solo manda la opción elegida
CREATE OR REPLACE FUNCTION trg_daily_challenge_check()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE v_ok boolean;
BEGIN
  SELECT o.is_correct INTO v_ok FROM laboratory_question_options o
  WHERE o.id = NEW.selected_option_id AND o.question_id = NEW.question_id;
  IF v_ok IS NULL THEN
    RAISE EXCEPTION 'La opción no pertenece a la pregunta del reto';
  END IF;
  NEW.day := rutseg_day(NEW.answered_at);
  NEW.is_correct := v_ok;
  NEW.xp := CASE WHEN v_ok THEN 20 ELSE 5 END;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS daily_challenge_check_trg ON daily_challenge_answers;
CREATE TRIGGER daily_challenge_check_trg
BEFORE INSERT ON daily_challenge_answers
FOR EACH ROW EXECUTE FUNCTION trg_daily_challenge_check();

CREATE OR REPLACE FUNCTION trg_daily_xp_from_challenge()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  PERFORM add_daily_xp(NEW.user_id, NEW.answered_at, NEW.xp, 0, 0, 0);
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS daily_challenge_xp_trg ON daily_challenge_answers;
CREATE TRIGGER daily_challenge_xp_trg
AFTER INSERT ON daily_challenge_answers
FOR EACH ROW EXECUTE FUNCTION trg_daily_xp_from_challenge();

-- ── 2. Test de perfil ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS user_profile_survey (
  user_id     uuid        PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  studies     varchar(24) CHECK (studies IN ('sistemas', 'otra_ingenieria', 'otra_carrera', 'colegio_autodidacta')),
  interest    varchar(24) CHECK (interest IN ('atacar', 'defender', 'programar', 'no_se')),
  level       varchar(24) CHECK (level IN ('nada', 'basico', 'avanzado')),
  skipped     boolean     NOT NULL DEFAULT FALSE,
  answered_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE user_profile_survey ENABLE ROW LEVEL SECURITY;

-- ── 3. Correos de recordatorio ──────────────────────────────────────────────
ALTER TABLE users ADD COLUMN IF NOT EXISTS email_reminders boolean NOT NULL DEFAULT TRUE;

CREATE TABLE IF NOT EXISTS email_log (
  user_id uuid        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind    varchar(30) NOT NULL CHECK (kind IN ('racha', 'semanal', 'casi')),
  ref     varchar(80) NOT NULL,   -- el día (racha), el lunes de la semana (semanal) o el slug del curso (casi, 2026-12-05)
  sent_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, kind, ref)
);
ALTER TABLE email_log ENABLE ROW LEVEL SECURITY;

-- FORO: MODERACIÓN Y CATEGORÍAS (ver migrations/2026-11-29_foro_moderacion.sql)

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

-- FORO: VOTOS, RESPUESTA ACEPTADA, AVISOS E IMÁGENES (ver migrations/2026-11-29_foro_votos_avisos_imagenes.sql)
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

-- ACCESIBILIDAD: PREFERENCIAS EN EL PERFIL Y REPORTES DE BARRERAS (ver migrations/2026-11-29_accesibilidad.sql)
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

-- POLÍTICAS v2.0: EDAD MÍNIMA Y PRUEBA DEL CONSENTIMIENTO (ver migrations/2026-11-29_consentimiento_edad.sql)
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
