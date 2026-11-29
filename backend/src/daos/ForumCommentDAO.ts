import sql from '../db/index.js'
import type { ForumComment } from '../types.js'

export const PAGE_SIZE = 20

/** Fila del foro con su autor, su etiqueta y cuántas respuestas visibles tiene. */
export interface ForumRow extends ForumComment {
  authorUsername: string | null
  authorImage: Buffer | null
  replyCount: number
  courseSlug: string | null
  courseTitle: string | null
  labSlug: string | null
  labTitle: string | null
  moduleSlug: string | null
  reportedByMe: boolean
}

export interface ForumFilters {
  courseId?: string | null
  labId?: string | null
  q?: string | null
}

/** Para buscar con ILIKE: el texto de la persona no puede traer comodines. */
function likePattern(q: string) {
  return '%' + q.replace(/[\\%_]/g, m => '\\' + m) + '%'
}

const selectRow = (viewerId: string | null) => sql`
  SELECT fc.*,
         u.username      AS author_username,
         u.profile_image AS author_image,
         (SELECT count(*) FROM forum_comments r WHERE r.parent_id = fc.id)::int AS reply_count,
         c.slug  AS course_slug, c.title AS course_title,
         l.slug  AS lab_slug,    l.title AS lab_title, m.slug AS module_slug,
         ${viewerId
           ? sql`EXISTS (SELECT 1 FROM forum_reports fr WHERE fr.comment_id = fc.id AND fr.reporter_id = ${viewerId})`
           : sql`FALSE`} AS reported_by_me
    FROM forum_comments fc
    LEFT JOIN users u          ON u.id = fc.user_id AND u.deleted_at IS NULL
    LEFT JOIN courses c        ON c.id = fc.course_id
    LEFT JOIN laboratories l   ON l.id = fc.laboratory_id
    LEFT JOIN course_modules m ON m.id = l.module_id
`

export class ForumCommentDAO {
  static async findRoots(page: number, filters: ForumFilters, viewerId: string | null): Promise<{ rows: ForumRow[]; total: number }> {
    const offset = (page - 1) * PAGE_SIZE
    const pattern = filters.q ? likePattern(filters.q) : null
    const where = sql`
      fc.parent_id IS NULL
      ${filters.courseId ? sql`AND fc.course_id = ${filters.courseId}` : sql``}
      ${filters.labId ? sql`AND fc.laboratory_id = ${filters.labId}` : sql``}
      ${pattern ? sql`AND fc.deleted_at IS NULL AND fc.hidden_at IS NULL AND (
            fc.content ILIKE ${pattern}
            OR EXISTS (SELECT 1 FROM forum_comments r
                        WHERE r.parent_id = fc.id AND r.deleted_at IS NULL AND r.hidden_at IS NULL
                          AND r.content ILIKE ${pattern}))` : sql``}
    `
    const rows = await sql<ForumRow[]>`
      ${selectRow(viewerId)}
      WHERE ${where}
      ORDER BY fc.created_at DESC
      LIMIT ${PAGE_SIZE} OFFSET ${offset}
    `
    const [{ count }] = await sql<[{ count: string }]>`
      SELECT COUNT(*) AS count FROM forum_comments fc WHERE ${where}
    `
    return { rows, total: Number(count) }
  }

  static async findReplies(parentId: string, viewerId: string | null): Promise<ForumRow[]> {
    return sql<ForumRow[]>`
      ${selectRow(viewerId)}
      WHERE fc.parent_id = ${parentId}
      ORDER BY fc.created_at ASC
    `
  }

  static async findRowById(id: string, viewerId: string | null): Promise<ForumRow | null> {
    const [row] = await sql<ForumRow[]>`${selectRow(viewerId)} WHERE fc.id = ${id}`
    return row ?? null
  }

  static async findById(id: string): Promise<ForumComment | null> {
    const [row] = await sql<ForumComment[]>`
      SELECT * FROM forum_comments WHERE id = ${id}
    `
    return row ?? null
  }

  static async create(data: {
    userId: string
    content: string
    parentId: string | null
    courseId?: string | null
    labId?: string | null
  }): Promise<ForumComment> {
    const [row] = await sql<ForumComment[]>`
      INSERT INTO forum_comments (user_id, content, parent_id, course_id, laboratory_id)
      VALUES (${data.userId}, ${data.content}, ${data.parentId ?? null}, ${data.courseId ?? null}, ${data.labId ?? null})
      RETURNING *
    `
    return row
  }

  static async softDelete(id: string): Promise<void> {
    await sql`
      UPDATE forum_comments
      SET deleted_at = now(), content = '[comentario eliminado]'
      WHERE id = ${id}
    `
  }

  static async unhide(id: string): Promise<void> {
    await sql`UPDATE forum_comments SET hidden_at = NULL, hidden_reason = NULL WHERE id = ${id}`
  }

  /** Publicaciones (comentarios y respuestas, también borradas) del último minuto y del último día. */
  static async recentCounts(userId: string): Promise<{ lastMinute: number; lastDay: number; accountCreatedAt: Date }> {
    const [row] = await sql<[{ lastMinute: number; lastDay: number; accountCreatedAt: Date }]>`
      SELECT
        (SELECT count(*) FROM forum_comments WHERE user_id = ${userId} AND created_at > now() - interval '1 minute')::int AS last_minute,
        (SELECT count(*) FROM forum_comments WHERE user_id = ${userId} AND created_at > now() - interval '1 day')::int    AS last_day,
        (SELECT created_at FROM users WHERE id = ${userId}) AS account_created_at
    `
    return row
  }

  /** Cursos publicados con sus labs publicados, para etiquetar y filtrar. */
  static async tags(): Promise<{ courseId: string; courseSlug: string; courseTitle: string; labId: string; labSlug: string; labTitle: string; moduleSlug: string }[]> {
    return sql`
      SELECT c.id AS course_id, c.slug AS course_slug, c.title AS course_title,
             l.id AS lab_id, l.slug AS lab_slug, l.title AS lab_title, m.slug AS module_slug
        FROM courses c
        JOIN course_modules m ON m.course_id = c.id
        JOIN laboratories l   ON l.module_id = m.id AND l.is_published
       WHERE c.is_published
       ORDER BY c.created_at, m.position, l.position
    `
  }
}
