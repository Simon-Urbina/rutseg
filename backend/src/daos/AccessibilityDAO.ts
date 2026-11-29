import sql from '../db/index.js'

export interface A11yReportRow {
  id: string
  username: string | null
  page: string | null
  category: string
  description: string
  assistive: string | null
  email: string | null
  createdAt: Date
  resolvedAt: Date | null
  adminNote: string | null
}

export class AccessibilityDAO {
  static async getPrefs(userId: string): Promise<Record<string, unknown> | null> {
    const [row] = await sql<{ a11yPrefs: Record<string, unknown> | null }[]>`
      SELECT a11y_prefs FROM users WHERE id = ${userId}`
    return row?.a11yPrefs ?? null
  }

  static async setPrefs(userId: string, prefs: Record<string, unknown> | null): Promise<void> {
    await sql`UPDATE users SET a11y_prefs = ${prefs === null ? null : sql.json(prefs as never)} WHERE id = ${userId}`
  }

  static async createReport(r: {
    userId: string | null; page: string | null; category: string; description: string
    assistive: string | null; email: string | null
  }): Promise<string> {
    const [row] = await sql<{ id: string }[]>`
      INSERT INTO accessibility_reports (user_id, page, category, description, assistive, email)
      VALUES (${r.userId}, ${r.page}, ${r.category}, ${r.description}, ${r.assistive}, ${r.email})
      RETURNING id`
    return row.id
  }

  static async countRecentByUser(userId: string): Promise<number> {
    const [row] = await sql<{ n: number }[]>`
      SELECT count(*)::int AS n FROM accessibility_reports
       WHERE user_id = ${userId} AND created_at > now() - interval '1 day'`
    return row.n
  }

  static async list(open: boolean): Promise<A11yReportRow[]> {
    return sql<A11yReportRow[]>`
      SELECT r.id, u.username, r.page, r.category, r.description, r.assistive, r.email,
             r.created_at, r.resolved_at, r.admin_note
        FROM accessibility_reports r
        LEFT JOIN users u ON u.id = r.user_id
       WHERE ${open ? sql`r.resolved_at IS NULL` : sql`r.created_at > now() - interval '180 days'`}
       ORDER BY r.resolved_at IS NOT NULL, r.created_at DESC
       LIMIT 200`
  }

  static async resolve(id: string, note: string | null): Promise<boolean> {
    const rows = await sql`
      UPDATE accessibility_reports SET resolved_at = now(), admin_note = ${note}
       WHERE id = ${id} AND resolved_at IS NULL RETURNING id`
    return rows.length > 0
  }

  /** Borra los reportes resueltos hace más de un año (lo llama la tarea diaria de recordatorios). */
  static async purgeResolved(): Promise<number> {
    const rows = await sql`DELETE FROM accessibility_reports WHERE resolved_at < now() - interval '1 year' RETURNING id`
    return rows.length
  }

  static async reopen(id: string): Promise<boolean> {
    const rows = await sql`
      UPDATE accessibility_reports SET resolved_at = NULL WHERE id = ${id} AND resolved_at IS NOT NULL RETURNING id`
    return rows.length > 0
  }
}
