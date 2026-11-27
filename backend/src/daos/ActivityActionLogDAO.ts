import sql from '../db/index.js'
import type { ActivityActionLog } from '../types.js'

export class ActivityActionLogDAO {
  static async create(data: {
    userId: string
    activityId: string
    actionPayload: Record<string, unknown>
    isCorrect: boolean
    feedback?: string | null
    generatedResponse?: string | null
  }): Promise<ActivityActionLog> {
    const [row] = await sql<ActivityActionLog[]>`
      INSERT INTO activity_action_logs
        (user_id, activity_id, action_payload, is_correct, feedback, generated_response)
      VALUES (
        ${data.userId}, ${data.activityId}, ${sql.json(data.actionPayload as never)},
        ${data.isCorrect}, ${data.feedback ?? null}, ${data.generatedResponse ?? null}
      )
      RETURNING *
    `
    return row
  }

  /** Intentos fallidos de un usuario en una actividad (para decidir si mostrar la pista). */
  static async countFailed(userId: string, activityId: string): Promise<number> {
    const [row] = await sql<{ n: number }[]>`
      SELECT COUNT(*)::int AS n FROM activity_action_logs
      WHERE user_id = ${userId} AND activity_id = ${activityId} AND NOT is_correct
    `
    return row?.n ?? 0
  }
}
