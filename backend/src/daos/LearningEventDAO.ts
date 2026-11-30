import sql from '../db/index.js'
import type { ClientEvent } from '../utils/learningEvents.js'

export type LearningEventType =
  | 'course_enrolled' | 'course_abandoned'
  // §6: tiempo dentro del lab, terminal abierta, preguntas a Uchi (sin el texto) y pistas mostradas
  | 'lab_time' | 'terminal_opened' | 'uchi_question' | 'hint_shown'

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

  /**
   * Guarda los eventos que mandó el navegador (ya validados con parseEventBatch).
   * El curso se resuelve en la base a partir del lab o de la actividad; si el lab o la
   * actividad no existen, el evento se descarta. Nunca rompe la petición.
   */
  static async recordMany(userId: string, events: ClientEvent[]): Promise<void> {
    if (events.length === 0) return
    const rows = events.map(e => ({
      type: e.type,
      lab: e.type === 'lab_time' || e.type === 'uchi_question' ? (e.laboratoryId ?? null) : null,
      activity: e.type === 'terminal_opened' ? e.activityId : null,
      metadata: e.type === 'lab_time' ? { laboratoryId: e.laboratoryId, seconds: e.seconds }
        : e.type === 'terminal_opened' ? { activityId: e.activityId }
        : e.laboratoryId ? { page: e.page, laboratoryId: e.laboratoryId } : { page: e.page },
    }))
    try {
      await sql`
        WITH input AS (
          SELECT * FROM jsonb_to_recordset(${sql.json(rows as never)}::jsonb)
            AS x(type text, lab uuid, activity uuid, metadata jsonb)
        ), resolved AS (
          SELECT i.type, i.metadata, i.lab, i.activity,
            COALESCE(
              (SELECT cm.course_id FROM laboratories l JOIN course_modules cm ON cm.id = l.module_id WHERE l.id = i.lab),
              (SELECT cm.course_id FROM question_activities qa
                 JOIN laboratory_questions q ON q.id = qa.question_id
                 JOIN laboratories l ON l.id = q.laboratory_id
                 JOIN course_modules cm ON cm.id = l.module_id WHERE qa.id = i.activity)
            ) AS course_id
          FROM input i
        )
        INSERT INTO learning_events (user_id, course_id, event_type, metadata)
        SELECT ${userId}, course_id, type, metadata FROM resolved
        WHERE (lab IS NULL OR EXISTS (SELECT 1 FROM laboratories WHERE id = lab))
          AND (activity IS NULL OR EXISTS (SELECT 1 FROM question_activities WHERE id = activity))
      `
    } catch (err) {
      console.error('[analytics] no se pudieron registrar los eventos del navegador', err)
    }
  }

  /** La pista de una actividad se mostró por primera vez (lo decide el servidor). */
  static async recordHintShown(userId: string, activityId: string): Promise<void> {
    try {
      await sql`
        INSERT INTO learning_events (user_id, course_id, event_type, metadata)
        SELECT ${userId}, cm.course_id, 'hint_shown', jsonb_build_object('activityId', qa.id)
        FROM question_activities qa
        JOIN laboratory_questions q ON q.id = qa.question_id
        JOIN laboratories l ON l.id = q.laboratory_id
        JOIN course_modules cm ON cm.id = l.module_id
        WHERE qa.id = ${activityId}
      `
    } catch (err) {
      console.error('[analytics] no se pudo registrar la pista mostrada', err)
    }
  }
}
