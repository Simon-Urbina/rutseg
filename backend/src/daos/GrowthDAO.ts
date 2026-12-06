import sql from '../db/index.js'

/** Pregunta del reto del día (opción múltiple de un lab publicado). */
export interface ChallengeQuestion {
  id: string
  questionText: string
  explanation: string
  labTitle: string
  labSlug: string
  moduleSlug: string
  courseSlug: string
  courseTitle: string
}

export interface ChallengeAnswer {
  day: string
  questionId: string
  selectedOptionId: string | null
  isCorrect: boolean
  xp: number
}

export type SurveyStudies = 'sistemas' | 'otra_ingenieria' | 'otra_carrera' | 'colegio_autodidacta'
export type SurveyInterest = 'atacar' | 'defender' | 'programar' | 'no_se'
export type SurveyLevel = 'nada' | 'basico' | 'avanzado'

export interface SurveyRow {
  studies: SurveyStudies | null
  interest: SurveyInterest | null
  level: SurveyLevel | null
  skipped: boolean
  answeredAt: Date
}

export interface ReminderCandidate {
  id: string
  username: string
  email: string
  currentStreak: number
  weeklyXp: number
  leagueName: string | null
  nextLab: { title: string; path: string } | null
}

export type ReminderKind = 'racha' | 'semanal' | 'casi'

/** Le falta un solo lab de un curso para pedir el certificado (§10, correo "casi"). */
export interface AlmostCandidate {
  id: string
  username: string
  email: string
  currentStreak: number
  activeToday: boolean
  courseSlug: string
  courseTitle: string
  labCount: number
  labTitle: string
  labPath: string
}

/** Reto del día, test de perfil y correos de recordatorio (§10). */
export class GrowthDAO {
  // ── Reto del día ────────────────────────────────────────────────────────────

  /**
   * La pregunta de hoy para esta persona: de sus cursos inscritos (si no tiene, de Fundamentos),
   * elegida con un hash de (usuario, día) para que sea la misma toda la jornada.
   */
  static async pickQuestion(userId: string): Promise<ChallengeQuestion | null> {
    const [row] = await sql<ChallengeQuestion[]>`
      WITH cursos AS (SELECT course_id FROM course_enrollments WHERE user_id = ${userId})
      SELECT q.id, q.question_text, q.explanation, l.title AS lab_title, l.slug AS lab_slug,
             cm.slug AS module_slug, c.slug AS course_slug, c.title AS course_title
      FROM laboratory_questions q
      JOIN laboratories l ON l.id = q.laboratory_id AND l.is_published
      JOIN course_modules cm ON cm.id = l.module_id
      JOIN courses c ON c.id = cm.course_id AND c.is_published
      WHERE q.question_type = 'multiple_choice'
        AND (c.id IN (SELECT course_id FROM cursos)
             OR (NOT EXISTS (SELECT 1 FROM cursos) AND c.slug = 'fundamentos-ciberseguridad'))
      ORDER BY md5(${userId}::text || rutseg_day(now())::text || q.id::text)
      LIMIT 1
    `
    return row ?? null
  }

  static async getQuestion(questionId: string): Promise<ChallengeQuestion | null> {
    const [row] = await sql<ChallengeQuestion[]>`
      SELECT q.id, q.question_text, q.explanation, l.title AS lab_title, l.slug AS lab_slug,
             cm.slug AS module_slug, c.slug AS course_slug, c.title AS course_title
      FROM laboratory_questions q
      JOIN laboratories l ON l.id = q.laboratory_id
      JOIN course_modules cm ON cm.id = l.module_id
      JOIN courses c ON c.id = cm.course_id
      WHERE q.id = ${questionId}
    `
    return row ?? null
  }

  /** Opciones sin decir cuál es la correcta. */
  static async getOptions(questionId: string): Promise<{ id: string; text: string }[]> {
    return sql<{ id: string; text: string }[]>`
      SELECT id, option_text AS text FROM laboratory_question_options
      WHERE question_id = ${questionId} ORDER BY option_order
    `
  }

  static async getCorrectOptionId(questionId: string): Promise<string | null> {
    const [row] = await sql<{ id: string }[]>`
      SELECT id FROM laboratory_question_options WHERE question_id = ${questionId} AND is_correct LIMIT 1
    `
    return row?.id ?? null
  }

  static async getTodayAnswer(userId: string): Promise<ChallengeAnswer | null> {
    const [row] = await sql<ChallengeAnswer[]>`
      SELECT to_char(day, 'YYYY-MM-DD') AS day, question_id, selected_option_id, is_correct, xp
      FROM daily_challenge_answers WHERE user_id = ${userId} AND day = rutseg_day(now())
    `
    return row ?? null
  }

  /** Guarda la respuesta; la base decide si acertó y el XP. Devuelve null si ya respondió hoy. */
  static async insertAnswer(userId: string, questionId: string, optionId: string): Promise<ChallengeAnswer | null> {
    const [row] = await sql<ChallengeAnswer[]>`
      INSERT INTO daily_challenge_answers (user_id, day, question_id, selected_option_id)
      VALUES (${userId}, rutseg_day(now()), ${questionId}, ${optionId})
      ON CONFLICT (user_id, day) DO NOTHING
      RETURNING to_char(day, 'YYYY-MM-DD') AS day, question_id, selected_option_id, is_correct, xp
    `
    return row ?? null
  }

  // ── Test de perfil ──────────────────────────────────────────────────────────

  static async getSurvey(userId: string): Promise<SurveyRow | null> {
    const [row] = await sql<SurveyRow[]>`
      SELECT studies, interest, level, skipped, answered_at FROM user_profile_survey WHERE user_id = ${userId}
    `
    return row ?? null
  }

  static async saveSurvey(
    userId: string,
    data: { studies: SurveyStudies | null; interest: SurveyInterest | null; level: SurveyLevel | null; skipped: boolean },
  ): Promise<void> {
    await sql`
      INSERT INTO user_profile_survey (user_id, studies, interest, level, skipped)
      VALUES (${userId}, ${data.studies}, ${data.interest}, ${data.level}, ${data.skipped})
      ON CONFLICT (user_id) DO UPDATE SET studies = EXCLUDED.studies, interest = EXCLUDED.interest,
        level = EXCLUDED.level, skipped = EXCLUDED.skipped, answered_at = now()
    `
  }

  /** Conteos por respuesta, para /admin/analytics (sin datos personales). */
  static async getSurveyCounts(): Promise<{ field: string; value: string; count: number }[]> {
    return sql<{ field: string; value: string; count: number }[]>`
      SELECT 'studies' AS field, studies AS value, COUNT(*)::int AS count FROM user_profile_survey WHERE NOT skipped AND studies IS NOT NULL GROUP BY studies
      UNION ALL
      SELECT 'interest', interest, COUNT(*)::int FROM user_profile_survey WHERE NOT skipped AND interest IS NOT NULL GROUP BY interest
      UNION ALL
      SELECT 'level', level, COUNT(*)::int FROM user_profile_survey WHERE NOT skipped AND level IS NOT NULL GROUP BY level
      UNION ALL
      SELECT 'skipped', 'skipped', COUNT(*)::int FROM user_profile_survey WHERE skipped
    `
  }

  // ── Correos de recordatorio ─────────────────────────────────────────────────

  static async setEmailReminders(userId: string, on: boolean): Promise<boolean> {
    const rows = await sql`UPDATE users SET email_reminders = ${on} WHERE id = ${userId} AND deleted_at IS NULL RETURNING id`
    return rows.length > 0
  }

  /**
   * Candidatos de hoy. "racha": racha de 2 días o más que todavía no practicó hoy.
   * "semanal": practicó en las últimas 4 semanas. Solo quien no se dio de baja y no
   * recibió ya ese correo (por día o por semana).
   */
  static async getReminderCandidates(kind: 'racha' | 'semanal', ref: string, limit: number): Promise<ReminderCandidate[]> {
    return sql<ReminderCandidate[]>`
      SELECT u.id, u.username, u.email, s.current_streak,
             league_weekly_xp(u.id, rutseg_week_start(now())) AS weekly_xp,
             lg.name AS league_name,
             nl.next_lab
      FROM users u
      CROSS JOIN LATERAL user_streak(u.id) s
      LEFT JOIN leagues lg ON lg.tier = u.league_tier
      LEFT JOIN LATERAL (
        SELECT json_build_object('title', l.title, 'path', '/courses/' || c.slug || '/' || cm.slug || '/' || l.slug) AS next_lab
        FROM course_enrollments ce
        JOIN courses c ON c.id = ce.course_id AND c.is_published
        JOIN course_modules cm ON cm.course_id = c.id
        JOIN laboratories l ON l.module_id = cm.id AND l.is_published
        LEFT JOIN user_laboratory_progress p ON p.laboratory_id = l.id AND p.user_id = u.id
        WHERE ce.user_id = u.id AND COALESCE(p.status::text, '') <> 'completed'
        ORDER BY ce.enrolled_at DESC, cm.position, l.position
        LIMIT 1
      ) nl ON TRUE
      WHERE u.deleted_at IS NULL AND u.email_reminders
        AND NOT EXISTS (SELECT 1 FROM email_log e WHERE e.user_id = u.id AND e.kind = ${kind} AND e.ref = ${ref})
        -- Quien hoy ya recibió el de "te falta 1 lab" no recibe además el de la racha (un correo por día basta)
        AND NOT EXISTS (SELECT 1 FROM email_log e WHERE e.user_id = u.id AND e.kind = 'casi' AND e.sent_at > now() - interval '20 hours')
        AND CASE WHEN ${kind} = 'racha'
              THEN s.current_streak >= 2 AND NOT s.active_today
              ELSE EXISTS (SELECT 1 FROM user_daily_activity a WHERE a.user_id = u.id AND a.xp > 0
                           AND a.day > rutseg_day(now()) - 28)
            END
      ORDER BY u.created_at
      LIMIT ${limit}
    `
  }

  /**
   * "Te falta 1 lab": cursos inscritos, publicados y sin certificado con 2 labs o más donde
   * solo queda uno, y el último completado fue hace más de 20 horas (no a mitad de una sesión).
   * Uno por persona (el curso que tocó más recientemente), una sola vez por curso, y nada
   * si esa persona ya recibió cualquier correo en las últimas 20 horas.
   */
  static async getAlmostCertificateCandidates(limit: number): Promise<AlmostCandidate[]> {
    return sql<AlmostCandidate[]>`
      SELECT u.id, u.username, u.email, s.current_streak, s.active_today,
             x.course_slug, x.course_title, x.lab_count, x.lab_title, x.lab_path
      FROM users u
      CROSS JOIN LATERAL user_streak(u.id) s
      JOIN LATERAL (
        SELECT c.slug AS course_slug, c.title AS course_title, count(*)::int AS lab_count,
               (array_agg(l.title ORDER BY cm.position, l.position)
                  FILTER (WHERE COALESCE(p.status::text, '') <> 'completed'))[1] AS lab_title,
               (array_agg('/courses/' || c.slug || '/' || cm.slug || '/' || l.slug ORDER BY cm.position, l.position)
                  FILTER (WHERE COALESCE(p.status::text, '') <> 'completed'))[1] AS lab_path
        FROM course_enrollments ce
        JOIN courses c ON c.id = ce.course_id AND c.is_published
        JOIN course_modules cm ON cm.course_id = c.id
        JOIN laboratories l ON l.module_id = cm.id AND l.is_published
        LEFT JOIN user_laboratory_progress p ON p.laboratory_id = l.id AND p.user_id = u.id
        WHERE ce.user_id = u.id
          AND NOT EXISTS (SELECT 1 FROM certificates ct WHERE ct.user_id = u.id AND ct.course_id = c.id)
          AND NOT EXISTS (SELECT 1 FROM email_log e WHERE e.user_id = u.id AND e.kind = 'casi' AND e.ref = c.slug)
        GROUP BY c.id, c.slug, c.title
        HAVING count(*) >= 2
           AND count(*) FILTER (WHERE COALESCE(p.status::text, '') <> 'completed') = 1
           AND max(p.completed_at) < now() - interval '20 hours'
        ORDER BY max(p.completed_at) DESC
        LIMIT 1
      ) x ON TRUE
      WHERE u.deleted_at IS NULL AND u.email_reminders
        AND NOT EXISTS (SELECT 1 FROM email_log e WHERE e.user_id = u.id AND e.sent_at > now() - interval '20 hours')
      ORDER BY u.created_at
      LIMIT ${limit}
    `
  }

  static async logEmail(userId: string, kind: ReminderKind, ref: string): Promise<void> {
    await sql`INSERT INTO email_log (user_id, kind, ref) VALUES (${userId}, ${kind}, ${ref}) ON CONFLICT DO NOTHING`
  }

  /** Reserva el envío antes de mandarlo: si la fila no entra (p. ej. falta la migración), no se envía. */
  static async reserveEmail(userId: string, kind: ReminderKind, ref: string): Promise<boolean> {
    const rows = await sql`INSERT INTO email_log (user_id, kind, ref) VALUES (${userId}, ${kind}, ${ref}) ON CONFLICT DO NOTHING RETURNING user_id`
    return rows.length > 0
  }

  static async releaseEmail(userId: string, kind: ReminderKind, ref: string): Promise<void> {
    await sql`DELETE FROM email_log WHERE user_id = ${userId} AND kind = ${kind} AND ref = ${ref}`
  }

  static async today(): Promise<{ day: string; weekStart: string }> {
    const [row] = await sql<{ day: string; weekStart: string }[]>`
      SELECT to_char(rutseg_day(now()), 'YYYY-MM-DD') AS day, to_char(rutseg_week_start(now()), 'YYYY-MM-DD') AS week_start
    `
    return row
  }
}
