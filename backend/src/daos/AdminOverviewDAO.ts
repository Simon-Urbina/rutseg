import sql from '../db/index.js'
import { INACTIVE_AFTER_DAYS } from './AdminFunnelDAO.js'

/** Consultas del resumen de analíticas (§6): cifras de un periodo [from, to). */
export interface PeriodCountsRow { newUsers: number; labsCompleted: number; forumComments: number }
export interface ActivationRow { cohort: number; activated: number }
export interface ChallengeRow { answerers: number; answererActiveDays: number; others: number; otherActiveDays: number }
export interface DailyPointRow { day: string; newUsers: number; labsCompleted: number }
export interface LabTimeRow { laboratoryId: string; avgMinutes: number }
export interface StalledRow { userId: string; username: string; step: number; lastSeenAt: string }

export class AdminOverviewDAO {
  static async getPeriodCounts(from: Date, to: Date): Promise<PeriodCountsRow> {
    const [row] = await sql<[PeriodCountsRow]>`
      SELECT
        (SELECT COUNT(*) FROM users WHERE deleted_at IS NULL AND created_at >= ${from} AND created_at < ${to})::int AS new_users,
        (SELECT COUNT(*) FROM user_laboratory_progress WHERE status = 'completed' AND completed_at >= ${from} AND completed_at < ${to})::int AS labs_completed,
        (SELECT COUNT(*) FROM forum_comments WHERE deleted_at IS NULL AND created_at >= ${from} AND created_at < ${to})::int AS forum_comments
    `
    return row
  }

  /** Registrados en el periodo y cuántos aprobaron un lab en sus primeros 7 días (solo quien ya cumplió los 7). */
  static async getActivation(from: Date, to: Date): Promise<ActivationRow> {
    const [row] = await sql<[ActivationRow]>`
      SELECT
        COUNT(*)::int AS cohort,
        COUNT(*) FILTER (WHERE EXISTS (
          SELECT 1 FROM user_laboratory_progress ulp
          WHERE ulp.user_id = u.id AND ulp.status = 'completed' AND ulp.completed_at < u.created_at + interval '7 days'
        ))::int AS activated
      FROM users u
      WHERE u.deleted_at IS NULL AND u.created_at >= ${from} AND u.created_at < ${to}
        AND u.created_at <= now() - interval '7 days'
    `
    return row
  }

  /** Días con práctica de quienes respondieron el reto en el periodo frente a los demás activos. */
  static async getChallengeEffect(from: Date, to: Date): Promise<ChallengeRow> {
    const [row] = await sql<[ChallengeRow]>`
      WITH active AS (
        SELECT user_id, COUNT(*)::int AS days FROM user_daily_activity
        WHERE xp > 0 AND day >= rutseg_day(${from}::timestamptz) AND day < rutseg_day(${to}::timestamptz)
        GROUP BY user_id
      ), answered AS (
        SELECT DISTINCT user_id FROM daily_challenge_answers
        WHERE day >= rutseg_day(${from}::timestamptz) AND day < rutseg_day(${to}::timestamptz)
      )
      SELECT
        COUNT(*) FILTER (WHERE an.user_id IS NOT NULL)::int AS answerers,
        COALESCE(SUM(a.days) FILTER (WHERE an.user_id IS NOT NULL), 0)::int AS answerer_active_days,
        COUNT(*) FILTER (WHERE an.user_id IS NULL)::int AS others,
        COALESCE(SUM(a.days) FILTER (WHERE an.user_id IS NULL), 0)::int AS other_active_days
      FROM active a LEFT JOIN answered an ON an.user_id = a.user_id
    `
    return row
  }

  /** Serie por día (o por mes) del periodo, para las mini gráficas de las preguntas. */
  static async getDailySeries(from: Date, to: Date, unit: 'day' | 'month'): Promise<DailyPointRow[]> {
    return sql<DailyPointRow[]>`
      WITH spine AS (
        SELECT generate_series(date_trunc(${unit}, ${from}::timestamptz), date_trunc(${unit}, ${to}::timestamptz - interval '1 second'),
                               ('1 ' || ${unit})::interval) AS b
      )
      SELECT to_char(s.b, 'YYYY-MM-DD') AS day,
        (SELECT COUNT(*) FROM users u WHERE u.deleted_at IS NULL AND date_trunc(${unit}, u.created_at) = s.b)::int AS new_users,
        (SELECT COUNT(*) FROM user_laboratory_progress p WHERE p.status = 'completed' AND date_trunc(${unit}, p.completed_at) = s.b)::int AS labs_completed
      FROM spine s ORDER BY s.b
    `
  }

  static async hasLabTimeData(): Promise<boolean> {
    const [row] = await sql<[{ exists: boolean }]>`SELECT EXISTS (SELECT 1 FROM learning_events WHERE event_type = 'lab_time') AS exists`
    return row.exists
  }

  /** Minutos promedio que pasa cada persona en cada lab del curso (suma de sus sesiones visibles). */
  static async getLabTimes(courseId: string): Promise<LabTimeRow[]> {
    return sql<LabTimeRow[]>`
      WITH per AS (
        SELECT user_id, (metadata->>'laboratoryId')::uuid AS lab, SUM((metadata->>'seconds')::int) AS secs
        FROM learning_events WHERE event_type = 'lab_time' AND course_id = ${courseId}
        GROUP BY user_id, lab
      )
      SELECT lab AS laboratory_id, ROUND(AVG(secs) / 60.0, 1)::float AS avg_minutes FROM per GROUP BY lab
    `
  }

  /** Quienes se quedaron en un lab y no han vuelto (inactivos o que abandonaron). Solo para el admin. */
  static async getStalled(courseId: string): Promise<StalledRow[]> {
    return sql<StalledRow[]>`
      WITH course_labs AS (
        SELECT l.id AS lab_id, ROW_NUMBER() OVER (ORDER BY cm.position, l.position)::int AS step
        FROM laboratories l JOIN course_modules cm ON cm.id = l.module_id
        WHERE l.is_published AND cm.course_id = ${courseId}
      ), learners AS (
        SELECT DISTINCT ce.user_id FROM course_enrollments ce WHERE ce.course_id = ${courseId}
        UNION SELECT DISTINCT ulp.user_id FROM user_laboratory_progress ulp JOIN course_labs cl ON cl.lab_id = ulp.laboratory_id
      ), states AS (
        SELECT l.user_id,
          (SELECT MIN(cl.step) FROM course_labs cl WHERE NOT EXISTS (
             SELECT 1 FROM user_laboratory_progress p WHERE p.user_id = l.user_id AND p.laboratory_id = cl.lab_id AND p.status = 'completed')) AS step,
          GREATEST(
            (SELECT MAX(v.last_viewed_at) FROM user_laboratory_views v JOIN course_labs cl ON cl.lab_id = v.laboratory_id WHERE v.user_id = l.user_id),
            (SELECT MAX(p.updated_at) FROM user_laboratory_progress p JOIN course_labs cl ON cl.lab_id = p.laboratory_id WHERE p.user_id = l.user_id),
            (SELECT MAX(ce.enrolled_at) FROM course_enrollments ce WHERE ce.user_id = l.user_id AND ce.course_id = ${courseId})
          ) AS last_seen_at
        FROM learners l
      )
      SELECT s.user_id, u.username, s.step, s.last_seen_at
      FROM states s JOIN users u ON u.id = s.user_id
      WHERE s.step IS NOT NULL AND u.deleted_at IS NULL
        AND NOT EXISTS (SELECT 1 FROM certificates ct WHERE ct.user_id = s.user_id AND ct.course_id = ${courseId})
        AND (s.last_seen_at IS NULL OR s.last_seen_at < now() - make_interval(days => ${INACTIVE_AFTER_DAYS}))
      ORDER BY s.last_seen_at NULLS FIRST
      LIMIT 50
    `
  }
}
