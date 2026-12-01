import sql from '../db/index.js'

/** El lab con el que sigue una persona: lo devuelve GET /api/users/me/next-lab. */
export interface NextLab {
  courseSlug: string
  courseTitle: string
  moduleSlug: string
  moduleTitle: string
  modulePosition: number
  labSlug: string
  labTitle: string
  estimatedMinutes: number
  /** 'in_progress' si ya lo empezó; 'not_started' si sería el primero que abre. */
  status: 'in_progress' | 'not_started'
  done: number
  total: number
}

export class NextLabDAO {
  /**
   * De los cursos inscritos con labs pendientes, el que tocó más recientemente (un lab enviado o una
   * actividad intentada; si no ha tocado ninguno, el que inscribió de último), y en él el primer lab
   * publicado sin completar, por orden de módulo y de lab. null si no tiene nada pendiente.
   */
  static async forUser(userId: string): Promise<NextLab | null> {
    const [row] = await sql<NextLab[]>`
      WITH mine AS (
        SELECT c.id, c.slug, c.title, ce.enrolled_at
        FROM course_enrollments ce
        JOIN courses c ON c.id = ce.course_id AND c.is_published
        WHERE ce.user_id = ${userId}
      ),
      touched AS (
        SELECT cm.course_id, max(p.updated_at) AS t
        FROM user_laboratory_progress p
        JOIN laboratories l ON l.id = p.laboratory_id
        JOIN course_modules cm ON cm.id = l.module_id
        WHERE p.user_id = ${userId}
        GROUP BY 1
        UNION ALL
        SELECT cm.course_id, max(ap.updated_at)
        FROM user_activity_progress ap
        JOIN question_activities a ON a.id = ap.activity_id
        JOIN laboratory_questions q ON q.id = a.question_id
        JOIN laboratories l ON l.id = q.laboratory_id
        JOIN course_modules cm ON cm.id = l.module_id
        WHERE ap.user_id = ${userId}
        GROUP BY 1
      ),
      labs AS (
        SELECT m.id AS course_id, m.slug AS course_slug, m.title AS course_title,
               greatest(m.enrolled_at, (SELECT max(t.t) FROM touched t WHERE t.course_id = m.id)) AS last_seen,
               cm.slug AS module_slug, cm.title AS module_title, cm.position AS module_position,
               l.slug AS lab_slug, l.title AS lab_title, l.position AS lab_position, l.estimated_minutes,
               COALESCE(p.status::text, 'not_started') AS status
        FROM mine m
        JOIN course_modules cm ON cm.course_id = m.id
        JOIN laboratories l ON l.module_id = cm.id AND l.is_published
        LEFT JOIN user_laboratory_progress p ON p.laboratory_id = l.id AND p.user_id = ${userId}
      )
      SELECT course_slug, course_title, module_slug, module_title, module_position,
             lab_slug, lab_title, estimated_minutes,
             CASE WHEN status = 'in_progress' THEN 'in_progress' ELSE 'not_started' END AS status,
             (SELECT count(*) FROM labs x WHERE x.course_id = labs.course_id AND x.status = 'completed')::int AS done,
             (SELECT count(*) FROM labs x WHERE x.course_id = labs.course_id)::int AS total
      FROM labs
      WHERE status <> 'completed'
      ORDER BY last_seen DESC, module_position, lab_position
      LIMIT 1
    `
    return row ?? null
  }
}
