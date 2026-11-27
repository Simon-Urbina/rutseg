import sql from '../db/index.js'
import type { QuestionActivity } from '../types.js'

export class QuestionActivityDAO {
  static async findByQuestionId(questionId: string): Promise<QuestionActivity | null> {
    const [row] = await sql<QuestionActivity[]>`
      SELECT * FROM question_activities WHERE question_id = ${questionId}
    `
    return row ?? null
  }

  static async findById(id: string): Promise<QuestionActivity | null> {
    const [row] = await sql<QuestionActivity[]>`
      SELECT * FROM question_activities WHERE id = ${id}
    `
    return row ?? null
  }

  static async create(data: {
    questionId: string
    title: string
    instructionsMarkdown: string
    expectedActionKey: string
    successFeedback?: string
    activityType?: string
    config?: Record<string, unknown>
    solution?: Record<string, unknown>
    acceptedActionKeys?: string[]
    hint?: string | null
  }): Promise<QuestionActivity> {
    const [row] = await sql<QuestionActivity[]>`
      INSERT INTO question_activities
        (question_id, title, instructions_markdown, expected_action_key, success_feedback,
         activity_type, config, solution, accepted_action_keys, hint)
      VALUES (
        ${data.questionId}, ${data.title}, ${data.instructionsMarkdown},
        ${data.expectedActionKey},
        ${data.successFeedback ?? '¡Correcto! Actividad completada.'},
        ${data.activityType ?? 'terminal'},
        ${sql.json((data.config ?? {}) as never)}, ${sql.json((data.solution ?? {}) as never)},
        ${data.acceptedActionKeys ?? []}, ${data.hint ?? null}
      )
      RETURNING *
    `
    return row
  }

  static async update(
    id: string,
    data: Partial<Pick<QuestionActivity, 'title' | 'instructionsMarkdown' | 'expectedActionKey' | 'successFeedback' | 'isPublished' | 'activityType' | 'config' | 'solution' | 'acceptedActionKeys' | 'hint'>>,
  ): Promise<QuestionActivity | null> {
    const [row] = await sql<QuestionActivity[]>`
      UPDATE question_activities SET
        title                 = COALESCE(${data.title ?? null}, title),
        instructions_markdown = COALESCE(${data.instructionsMarkdown ?? null}, instructions_markdown),
        expected_action_key   = COALESCE(${data.expectedActionKey ?? null}, expected_action_key),
        success_feedback      = COALESCE(${data.successFeedback ?? null}, success_feedback),
        is_published          = COALESCE(${data.isPublished ?? null}, is_published),
        activity_type         = COALESCE(${data.activityType ?? null}, activity_type),
        config                = COALESCE(${data.config ? sql.json(data.config as never) : null}, config),
        solution              = COALESCE(${data.solution ? sql.json(data.solution as never) : null}, solution),
        accepted_action_keys  = COALESCE(${data.acceptedActionKeys ?? null}, accepted_action_keys),
        hint                  = CASE WHEN ${data.hint !== undefined} THEN ${data.hint ?? null} ELSE hint END
      WHERE id = ${id}
      RETURNING *
    `
    return row ?? null
  }
}
