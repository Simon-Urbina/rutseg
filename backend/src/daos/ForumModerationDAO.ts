import sql from '../db/index.js'

export type ReportReason = 'spam' | 'ofensivo' | 'spoiler' | 'fuera_de_tema' | 'otro'
export const REPORT_REASONS: ReportReason[] = ['spam', 'ofensivo', 'spoiler', 'fuera_de_tema', 'otro']

export interface ActiveBan { id: string; reason: string; endsAt: Date | null; createdAt: Date }

export interface ReportedComment {
  commentId: string
  content: string
  parentId: string | null
  createdAt: Date
  deletedAt: Date | null
  hiddenAt: Date | null
  hiddenReason: string | null
  authorId: string | null
  authorUsername: string | null
  reports: { reason: ReportReason; detail: string | null; reporter: string | null; createdAt: string }[]
}

export interface BanRow {
  id: string
  userId: string
  username: string | null
  reason: string
  createdAt: Date
  endsAt: Date | null
  liftedAt: Date | null
  bannedBy: string | null
}

export class ForumModerationDAO {
  /** Un reporte por persona y comentario (si ya lo reportó, no hace nada). El trigger oculta con 3. */
  static async report(commentId: string, reporterId: string, reason: ReportReason, detail: string | null): Promise<boolean> {
    const rows = await sql`
      INSERT INTO forum_reports (comment_id, reporter_id, reason, detail)
      VALUES (${commentId}, ${reporterId}, ${reason}, ${detail})
      ON CONFLICT (comment_id, reporter_id) DO NOTHING
      RETURNING id
    `
    return rows.length > 0
  }

  /** Comentarios con reportes abiertos, primero los ocultos y los más reportados. */
  static async openReports(): Promise<ReportedComment[]> {
    return sql<ReportedComment[]>`
      SELECT fc.id AS comment_id, fc.content, fc.parent_id, fc.created_at, fc.deleted_at,
             fc.hidden_at, fc.hidden_reason, fc.user_id AS author_id, u.username AS author_username,
             json_agg(json_build_object(
               'reason', fr.reason, 'detail', fr.detail, 'reporter', ru.username, 'createdAt', fr.created_at
             ) ORDER BY fr.created_at) AS reports
        FROM forum_reports fr
        JOIN forum_comments fc ON fc.id = fr.comment_id
        LEFT JOIN users u  ON u.id = fc.user_id
        LEFT JOIN users ru ON ru.id = fr.reporter_id
       WHERE fr.resolved_at IS NULL
       GROUP BY fc.id, u.username
       ORDER BY (fc.hidden_at IS NOT NULL) DESC, count(*) DESC, max(fr.created_at) DESC
    `
  }

  static async resolveReports(commentId: string, resolution: 'restaurado' | 'borrado' | 'descartado', adminId: string): Promise<number> {
    const rows = await sql`
      UPDATE forum_reports
         SET resolved_at = now(), resolution = ${resolution}, resolved_by = ${adminId}
       WHERE comment_id = ${commentId} AND resolved_at IS NULL
      RETURNING id
    `
    return rows.length
  }

  static async activeBan(userId: string): Promise<ActiveBan | null> {
    const [row] = await sql<ActiveBan[]>`
      SELECT id, reason, ends_at, created_at FROM forum_bans
       WHERE user_id = ${userId} AND lifted_at IS NULL AND (ends_at IS NULL OR ends_at > now())
       ORDER BY ends_at DESC NULLS FIRST
       LIMIT 1
    `
    return row ?? null
  }

  static async ban(userId: string, adminId: string, reason: string, days: number | null): Promise<BanRow> {
    const [row] = await sql<BanRow[]>`
      INSERT INTO forum_bans (user_id, banned_by, reason, ends_at)
      VALUES (${userId}, ${adminId}, ${reason}, ${days === null ? null : sql`now() + make_interval(days => ${days})`})
      RETURNING id, user_id, NULL::text AS username, reason, created_at, ends_at, lifted_at, NULL::text AS banned_by
    `
    return row
  }

  static async lift(banId: string, adminId: string): Promise<boolean> {
    const rows = await sql`
      UPDATE forum_bans SET lifted_at = now(), lifted_by = ${adminId}
       WHERE id = ${banId} AND lifted_at IS NULL
      RETURNING id
    `
    return rows.length > 0
  }

  /** Baneos vigentes y los de los últimos 90 días. */
  static async bans(): Promise<BanRow[]> {
    return sql<BanRow[]>`
      SELECT b.id, b.user_id, u.username, b.reason, b.created_at, b.ends_at, b.lifted_at, a.username AS banned_by
        FROM forum_bans b
        LEFT JOIN users u ON u.id = b.user_id
        LEFT JOIN users a ON a.id = b.banned_by
       WHERE (b.lifted_at IS NULL AND (b.ends_at IS NULL OR b.ends_at > now()))
          OR b.created_at > now() - interval '90 days'
       ORDER BY (b.lifted_at IS NULL AND (b.ends_at IS NULL OR b.ends_at > now())) DESC, b.created_at DESC
       LIMIT 100
    `
  }
}
