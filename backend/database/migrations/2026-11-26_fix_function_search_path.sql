-- Migración 2026-11-26 — corrige el aviso de seguridad de Supabase
-- "Function Search Path Mutable": fija el search_path de las funciones de trigger
-- para que nadie pueda secuestrarlas creando objetos con el mismo nombre en otro schema.
-- (schema.sql ya las define con SET search_path; esto es para la BD existente.)
ALTER FUNCTION public.trg_updated_at() SET search_path = public, pg_temp;
ALTER FUNCTION public.trg_sync_user_activity_progress_from_action() SET search_path = public, pg_temp;
ALTER FUNCTION public.trg_sync_user_laboratory_progress_from_submission() SET search_path = public, pg_temp;
ALTER FUNCTION public.trg_award_laboratory_points() SET search_path = public, pg_temp;
