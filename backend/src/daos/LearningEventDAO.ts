import sql from '../db/index.js'

export type LearningEventType = 'course_enrolled' | 'course_abandoned'

/** Registro de analíticas. Nunca debe romper la acción del usuario: si falla, se ignora. */
export class LearningEventDAO {
  static async record(
    userId: string,
    courseId: string,
    eventType: LearningEventType,
    metadata: Record<string, unknown> = {},
  ): Promise<void> {
    try {
      await sql`
        INSERT INTO learning_events (user_id, course_id, event_type, metadata)
        VALUES (${userId}, ${courseId}, ${eventType}, ${sql.json(metadata as never)})
      `
    } catch (err) {
      console.error('[analytics] no se pudo registrar el evento', eventType, err)
    }
  }

  /** Marca que el usuario abrió un lab (una fila por usuario/lab, con contador). */
  static async recordLabView(userId: string, laboratoryId: string): Promise<void> {
    try {
      await sql`
        INSERT INTO user_laboratory_views (user_id, laboratory_id)
        VALUES (${userId}, ${laboratoryId})
        ON CONFLICT (user_id, laboratory_id) DO UPDATE SET
          last_viewed_at = now(),
          view_count = user_laboratory_views.view_count + 1
      `
    } catch (err) {
      console.error('[analytics] no se pudo registrar la vista del lab', err)
    }
  }
}
