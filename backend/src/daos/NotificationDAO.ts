import sql from '../db/index.js'

export type NotificationKind = 'respuesta' | 'mencion' | 'aceptada' | 'voto'

export interface NotificationRow {
  id: string
  kind: NotificationKind
  actorUsername: string | null
  commentId: string | null
  threadId: string | null
  excerpt: string | null
  createdAt: Date
  readAt: Date | null
}

export class NotificationDAO {
  /** Un aviso por (destinatario, tipo, comentario, quien lo causó); nunca a uno mismo. */
  static async create(n: { userId: string; kind: NotificationKind; actorId: string; commentId: string; threadId: string }) {
    if (n.userId === n.actorId) return
    await sql`
      INSERT INTO notifications (user_id, kind, actor_id, comment_id, thread_id)
      VALUES (${n.userId}, ${n.kind}, ${n.actorId}, ${n.commentId}, ${n.threadId})
      ON CONFLICT (user_id, kind, comment_id, actor_id) DO NOTHING
    `
  }

  static async list(userId: string, limit = 20): Promise<NotificationRow[]> {
    return sql<NotificationRow[]>`
      SELECT n.id, n.kind, a.username AS actor_username, n.comment_id, n.thread_id,
             CASE WHEN fc.deleted_at IS NULL AND fc.hidden_at IS NULL THEN left(fc.content, 120) END AS excerpt,
             n.created_at, n.read_at
        FROM notifications n
        LEFT JOIN users a ON a.id = n.actor_id
        LEFT JOIN forum_comments fc ON fc.id = n.comment_id
       WHERE n.user_id = ${userId}
       ORDER BY n.created_at DESC
       LIMIT ${limit}
    `
  }

  static async unreadCount(userId: string): Promise<number> {
    const [{ count }] = await sql<[{ count: number }]>`
      SELECT count(*)::int AS count FROM notifications WHERE user_id = ${userId} AND read_at IS NULL
    `
    return count
  }

  static async markRead(userId: string, ids: string[] | null): Promise<void> {
    if (ids && ids.length === 0) return
    await sql`
      UPDATE notifications SET read_at = now()
       WHERE user_id = ${userId} AND read_at IS NULL
       ${ids ? sql`AND id = ANY(${ids})` : sql``}
    `
  }
}
