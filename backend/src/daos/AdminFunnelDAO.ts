import sql from '../db/index.js'

/** Días sin actividad para considerar "inactivo" a un estudiante inscrito. */
export const INACTIVE_AFTER_DAYS = 7

export type LearnerStatus = 'completed' | 'active' | 'inactive' | 'abandoned'

export interface CourseFunnelSummaryRow {
  courseId: string
  slug: string
  title: string
  totalLabs: number
  participants: number
  completed: number
  active: number
  inactive: number
  abandoned: number
  /** Lab (paso) donde más estudiantes inactivos/que abandonaron se quedaron. */
  worstStep: number | null
  worstLabTitle: string | null
  worstStepCount: number
}

export interface LabFunnelRow {
  step: number
  laboratoryId: string
  title: string
  moduleTitle: string
  started: number
  completed: number
  avgAttempts: number | null
  avgBestScore: number | null
  stuckActive: number
  stuckInactive: number
  stuckAbandoned: number
}

export interface QuestionErrorRow {
  questionId: string
  step: number
  labTitle: string
  questionOrder: number
  questionType: 'multiple_choice' | 'activity_response'
  questionText: string
  answers: number
  incorrect: number
  errorPercent: number
}

export interface ActivityFunnelRow {
  activityId: string
  step: number
  labTitle: string
  title: string
  usersTried: number
  usersSucceeded: number
  avgActionsPerUser: number
}

/**
 * Estado de cada estudiante por curso. "Participante" = alguien que está inscrito,
 * se inscribió o abandonó (learning_events), o tiene progreso/envíos en los labs del
 * curso (cubre a quienes abandonaron antes de que existieran los eventos).
 *   completed → certificado o 100 % de los labs publicados
 *   abandoned → ya no está inscrito
 *   inactive  → inscrito, sin actividad en INACTIVE_AFTER_DAYS días
 *   active    → el resto
 * stuck_step = primer lab (en orden) que no ha completado: ahí es donde se quedó.
 */
function learnerStatesCte(courseId: string | null) {
  return sql`
    course_labs AS (
      SELECT cm.course_id, l.id AS lab_id, l.title, cm.title AS module_title,
             ROW_NUMBER() OVER (PARTITION BY cm.course_id ORDER BY cm.position, l.position)::int AS step
      FROM laboratories l
      JOIN course_modules cm ON cm.id = l.module_id
      WHERE l.is_published
        ${courseId ? sql`AND cm.course_id = ${courseId}` : sql``}
    ),
    participants AS (
      SELECT course_id, user_id, MIN(at) AS first_seen_at FROM (
        SELECT course_id, user_id, enrolled_at AS at FROM course_enrollments
        UNION ALL
        SELECT course_id, user_id, created_at FROM learning_events
        WHERE event_type IN ('course_enrolled', 'course_abandoned')
        UNION ALL
        SELECT cl.course_id, s.user_id, s.submitted_at
        FROM submissions s JOIN course_labs cl ON cl.lab_id = s.laboratory_id
        UNION ALL
        SELECT cl.course_id, ulp.user_id, ulp.created_at
        FROM user_laboratory_progress ulp JOIN course_labs cl ON cl.lab_id = ulp.laboratory_id
      ) x
      WHERE course_id IN (SELECT DISTINCT course_id FROM course_labs)
      GROUP BY course_id, user_id
    ),
    learner_states AS (
      SELECT p.course_id, p.user_id,
        (SELECT MIN(cl.step) FROM course_labs cl
          WHERE cl.course_id = p.course_id
            AND NOT EXISTS (
              SELECT 1 FROM user_laboratory_progress ulp
              WHERE ulp.user_id = p.user_id AND ulp.laboratory_id = cl.lab_id AND ulp.status = 'completed'
            )) AS stuck_step,
        EXISTS (SELECT 1 FROM certificates ct WHERE ct.user_id = p.user_id AND ct.course_id = p.course_id) AS certified,
        EXISTS (SELECT 1 FROM course_enrollments ce WHERE ce.user_id = p.user_id AND ce.course_id = p.course_id) AS enrolled_now,
        GREATEST(
          p.first_seen_at,
          (SELECT MAX(v.last_viewed_at) FROM user_laboratory_views v JOIN course_labs cl ON cl.lab_id = v.laboratory_id
            WHERE v.user_id = p.user_id AND cl.course_id = p.course_id),
          (SELECT MAX(s.submitted_at) FROM submissions s JOIN course_labs cl ON cl.lab_id = s.laboratory_id
            WHERE s.user_id = p.user_id AND cl.course_id = p.course_id),
          (SELECT MAX(a.created_at) FROM activity_action_logs a
            JOIN question_activities qa ON qa.id = a.activity_id
            JOIN laboratory_questions q ON q.id = qa.question_id
            JOIN course_labs cl ON cl.lab_id = q.laboratory_id
            WHERE a.user_id = p.user_id AND cl.course_id = p.course_id)
        ) AS last_activity_at
      FROM participants p
    ),
    classified AS (
      SELECT ls.*,
        CASE
          WHEN ls.certified OR ls.stuck_step IS NULL THEN 'completed'
          WHEN NOT ls.enrolled_now THEN 'abandoned'
          WHEN ls.last_activity_at < now() - make_interval(days => ${INACTIVE_AFTER_DAYS}) THEN 'inactive'
          ELSE 'active'
        END AS status
      FROM learner_states ls
    )
  `
}

export class AdminFunnelDAO {
  /** Resumen de abandono de todos los cursos publicados. */
  static async getSummary(): Promise<CourseFunnelSummaryRow[]> {
    return sql<CourseFunnelSummaryRow[]>`
      WITH ${learnerStatesCte(null)},
      stuck AS (
        SELECT course_id, stuck_step, COUNT(*)::int AS n,
               ROW_NUMBER() OVER (PARTITION BY course_id ORDER BY COUNT(*) DESC, stuck_step) AS rn
        FROM classified
        WHERE status IN ('inactive', 'abandoned')
        GROUP BY course_id, stuck_step
      )
      SELECT
        c.id AS course_id, c.slug, c.title,
        (SELECT COUNT(*) FROM course_labs cl WHERE cl.course_id = c.id)::int AS total_labs,
        COUNT(k.user_id)::int                                        AS participants,
        COUNT(*) FILTER (WHERE k.status = 'completed')::int          AS completed,
        COUNT(*) FILTER (WHERE k.status = 'active')::int             AS active,
        COUNT(*) FILTER (WHERE k.status = 'inactive')::int           AS inactive,
        COUNT(*) FILTER (WHERE k.status = 'abandoned')::int          AS abandoned,
        st.stuck_step                                                AS worst_step,
        (SELECT cl.title FROM course_labs cl WHERE cl.course_id = c.id AND cl.step = st.stuck_step) AS worst_lab_title,
        COALESCE(st.n, 0)::int                                       AS worst_step_count
      FROM courses c
      LEFT JOIN classified k ON k.course_id = c.id
      LEFT JOIN stuck st ON st.course_id = c.id AND st.rn = 1
      WHERE c.is_published
      GROUP BY c.id, c.slug, c.title, st.stuck_step, st.n
      ORDER BY participants DESC, c.title
    `
  }

  /** Embudo lab por lab de un curso: cuántos llegan, cuántos completan y dónde se quedan. */
  static async getLabFunnel(courseId: string): Promise<LabFunnelRow[]> {
    return sql<LabFunnelRow[]>`
      WITH ${learnerStatesCte(courseId)}
      SELECT
        cl.step, cl.lab_id AS laboratory_id, cl.title, cl.module_title,
        (SELECT COUNT(DISTINCT u) FROM (
            SELECT v.user_id AS u FROM user_laboratory_views v WHERE v.laboratory_id = cl.lab_id
            UNION SELECT s.user_id FROM submissions s WHERE s.laboratory_id = cl.lab_id
            UNION SELECT a.user_id FROM activity_action_logs a
              JOIN question_activities qa ON qa.id = a.activity_id
              JOIN laboratory_questions q ON q.id = qa.question_id
              WHERE q.laboratory_id = cl.lab_id
         ) z)::int AS started,
        (SELECT COUNT(*) FROM user_laboratory_progress ulp
          WHERE ulp.laboratory_id = cl.lab_id AND ulp.status = 'completed')::int AS completed,
        (SELECT ROUND(AVG(ulp.attempts_count), 1)::float FROM user_laboratory_progress ulp
          WHERE ulp.laboratory_id = cl.lab_id AND ulp.attempts_count > 0) AS avg_attempts,
        (SELECT ROUND(AVG(ulp.best_score_percent), 0)::float FROM user_laboratory_progress ulp
          WHERE ulp.laboratory_id = cl.lab_id AND ulp.attempts_count > 0) AS avg_best_score,
        (SELECT COUNT(*) FROM classified k WHERE k.stuck_step = cl.step AND k.status = 'active')::int    AS stuck_active,
        (SELECT COUNT(*) FROM classified k WHERE k.stuck_step = cl.step AND k.status = 'inactive')::int  AS stuck_inactive,
        (SELECT COUNT(*) FROM classified k WHERE k.stuck_step = cl.step AND k.status = 'abandoned')::int AS stuck_abandoned
      FROM course_labs cl
      ORDER BY cl.step
    `
  }

  /** Preguntas del curso con más respuestas incorrectas (todas las respuestas de todos los intentos). */
  static async getQuestionErrors(courseId: string, limit = 15): Promise<QuestionErrorRow[]> {
    return sql<QuestionErrorRow[]>`
      WITH course_labs AS (
        SELECT l.id AS lab_id, l.title,
               ROW_NUMBER() OVER (ORDER BY cm.position, l.position)::int AS step
        FROM laboratories l JOIN course_modules cm ON cm.id = l.module_id
        WHERE l.is_published AND cm.course_id = ${courseId}
      ),
      answers AS (
        SELECT s.user_id, e->>'questionId' AS qid, e->>'selectedOptionId' AS opt, e->>'responseText' AS txt
        FROM submissions s
        JOIN course_labs cl ON cl.lab_id = s.laboratory_id
        CROSS JOIN LATERAL jsonb_array_elements(s.answers) e
      ),
      graded AS (
        SELECT q.id, cl.step, cl.title AS lab_title, q.question_order, q.question_type, q.question_text,
          CASE
            WHEN q.question_type = 'multiple_choice' THEN COALESCE((
              SELECT o.is_correct FROM laboratory_question_options o
              WHERE o.id::text = a.opt AND o.question_id = q.id), FALSE)
            ELSE COALESCE((
              SELECT TRIM(uap.generated_response) = TRIM(a.txt)
              FROM question_activities qa
              JOIN user_activity_progress uap ON uap.activity_id = qa.id AND uap.user_id = a.user_id
              WHERE qa.question_id = q.id), FALSE)
          END AS is_correct
        FROM answers a
        JOIN laboratory_questions q ON q.id::text = a.qid
        JOIN course_labs cl ON cl.lab_id = q.laboratory_id
      )
      SELECT id AS question_id, step, lab_title, question_order, question_type,
             LEFT(question_text, 160) AS question_text,
             COUNT(*)::int AS answers,
             COUNT(*) FILTER (WHERE NOT is_correct)::int AS incorrect,
             ROUND(100.0 * COUNT(*) FILTER (WHERE NOT is_correct) / COUNT(*))::int AS error_percent
      FROM graded
      GROUP BY id, step, lab_title, question_order, question_type, question_text
      HAVING COUNT(*) FILTER (WHERE NOT is_correct) > 0
      ORDER BY error_percent DESC, answers DESC, step, question_order
      LIMIT ${limit}
    `
  }

  /** Actividades de terminal: cuántos lo intentaron y cuántos lo lograron. */
  static async getActivityFunnel(courseId: string): Promise<ActivityFunnelRow[]> {
    return sql<ActivityFunnelRow[]>`
      WITH course_labs AS (
        SELECT l.id AS lab_id, l.title,
               ROW_NUMBER() OVER (ORDER BY cm.position, l.position)::int AS step
        FROM laboratories l JOIN course_modules cm ON cm.id = l.module_id
        WHERE l.is_published AND cm.course_id = ${courseId}
      )
      SELECT qa.id AS activity_id, cl.step, cl.title AS lab_title, qa.title,
             COUNT(DISTINCT a.user_id)::int                                  AS users_tried,
             COUNT(DISTINCT a.user_id) FILTER (WHERE a.is_correct)::int      AS users_succeeded,
             COALESCE(ROUND(COUNT(a.id)::numeric / NULLIF(COUNT(DISTINCT a.user_id), 0), 1), 0)::float AS avg_actions_per_user
      FROM question_activities qa
      JOIN laboratory_questions q ON q.id = qa.question_id
      JOIN course_labs cl ON cl.lab_id = q.laboratory_id
      LEFT JOIN activity_action_logs a ON a.activity_id = qa.id
      GROUP BY qa.id, cl.step, cl.title, qa.title, q.question_order
      ORDER BY cl.step, q.question_order
    `
  }
}
