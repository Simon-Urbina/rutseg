import sql from '../db/index.js'
import type { User } from '../types.js'
import type { UserFilter } from '../services/admin/users.js'

/**
 * Última vez que la persona volvió: lo más reciente entre el último día con práctica (fin de ese día,
 * hora de Colombia) y la última vez que abrió un lab. Fragmento nuevo en cada consulta.
 */
const lastActive = () => sql`GREATEST(
  (SELECT (MAX(d.day) + 1)::timestamp AT TIME ZONE 'America/Bogota' - interval '1 second'
     FROM user_daily_activity d WHERE d.user_id = u.id),
  (SELECT MAX(v.last_viewed_at) FROM user_laboratory_views v WHERE v.user_id = u.id)
)`

const filterSql = (filter: UserFilter) =>
  filter === 'admins' ? sql`AND t.role = 'admin'`
  : filter === 'inactivas' ? sql`AND (t.last_active_at IS NULL OR t.last_active_at < now() - interval '7 days')`
  : sql``

export interface AdminUserRow extends User { lastActiveAt: Date | null }
export interface CourseLabsRow {
  courseId: string
  slug: string
  title: string
  certifiedAt: Date | null
  labs: { step: number; title: string; completed: boolean }[]
}

/** Consultas de la lista y la ficha de usuarios del panel (§6, paso 3). */
export class AdminUserDAO {
  static async list({ limit, offset, search, filter }: { limit: number; offset: number; search?: string; filter: UserFilter }): Promise<AdminUserRow[]> {
    const pattern = search ? `%${search}%` : null
    return sql<AdminUserRow[]>`
      SELECT * FROM (
        SELECT u.*, ${lastActive()} AS last_active_at FROM users u
        WHERE u.deleted_at IS NULL
        ${pattern ? sql`AND (u.username ILIKE ${pattern} OR u.email ILIKE ${pattern})` : sql``}
      ) t
      WHERE TRUE ${filterSql(filter)}
      ORDER BY t.created_at DESC
      LIMIT ${limit} OFFSET ${offset}
    `
  }

  static async count({ search, filter }: { search?: string; filter: UserFilter }): Promise<number> {
    const pattern = search ? `%${search}%` : null
    const [{ count }] = await sql<[{ count: number }]>`
      SELECT COUNT(*)::int AS count FROM (
        SELECT u.role, ${lastActive()} AS last_active_at FROM users u
        WHERE u.deleted_at IS NULL
        ${pattern ? sql`AND (u.username ILIKE ${pattern} OR u.email ILIKE ${pattern})` : sql``}
      ) t
      WHERE TRUE ${filterSql(filter)}
    `
    return count
  }

  /** Para el título de la lista: personas, administradores y cuántas practicaron en los últimos 7 días. */
  static async summary(): Promise<{ total: number; admins: number; activeThisWeek: number }> {
    const [row] = await sql<[{ total: number; admins: number; activeThisWeek: number }]>`
      SELECT COUNT(*)::int AS total,
             COUNT(*) FILTER (WHERE t.role = 'admin')::int AS admins,
             COUNT(*) FILTER (WHERE t.last_active_at >= now() - interval '7 days')::int AS active_this_week
      FROM (SELECT u.role, ${lastActive()} AS last_active_at FROM users u WHERE u.deleted_at IS NULL) t
    `
    return row
  }

  static async lastActiveAt(userId: string): Promise<Date | null> {
    const [row] = await sql<[{ lastActiveAt: Date | null }]>`SELECT ${lastActive()} AS last_active_at FROM users u WHERE u.id = ${userId}`
    return row?.lastActiveAt ?? null
  }

  /** Cursos en los que está inscrita, con sus labs publicados en orden, si aprobó cada uno y el certificado. */
  static async courses(userId: string): Promise<CourseLabsRow[]> {
    return sql<CourseLabsRow[]>`
      SELECT c.id AS course_id, c.slug, c.title,
        (SELECT ct.issued_at FROM certificates ct WHERE ct.user_id = ${userId} AND ct.course_id = c.id) AS certified_at,
        COALESCE((
          SELECT json_agg(json_build_object('step', x.step, 'title', x.title, 'completed', x.completed) ORDER BY x.step)
          FROM (
            SELECT ROW_NUMBER() OVER (ORDER BY cm.position, l.position)::int AS step, l.title,
              EXISTS (SELECT 1 FROM user_laboratory_progress p
                       WHERE p.user_id = ${userId} AND p.laboratory_id = l.id AND p.status = 'completed') AS completed
            FROM laboratories l JOIN course_modules cm ON cm.id = l.module_id
            WHERE cm.course_id = c.id AND l.is_published
          ) x
        ), '[]'::json) AS labs
      FROM course_enrollments ce JOIN courses c ON c.id = ce.course_id
      WHERE ce.user_id = ${userId}
      ORDER BY ce.enrolled_at
    `
  }
}
