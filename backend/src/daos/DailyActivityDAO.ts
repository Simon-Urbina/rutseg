import sql from '../db/index.js'

export const DAILY_GOALS = [20, 50, 100] as const
export type DailyGoal = (typeof DAILY_GOALS)[number]

/** XP que da cada acción (debe coincidir con los triggers de la migración de rachas). */
export const DAILY_XP = { quiz: 10, activity: 10, labCompleted: 30 } as const

export interface DailyDay {
  day: string // YYYY-MM-DD (hora de Colombia)
  xp: number
  quizzes: number
  activities: number
  labsCompleted: number
  /** Día sin práctica cubierto por un protector de racha. */
  protected: boolean
}

export interface StreakRow {
  currentStreak: number
  longestStreak: number
  activeToday: boolean
  /** Protectores de racha guardados (0–2). */
  freezes: number
  /** Días perdidos que los protectores van a cubrir cuando vuelva a practicar. */
  freezesPending: number
}

export class DailyActivityDAO {
  static async getStreak(userId: string): Promise<StreakRow> {
    const [row] = await sql<StreakRow[]>`SELECT * FROM user_streak(${userId})`
    return row ?? { currentStreak: 0, longestStreak: 0, activeToday: false, freezes: 0, freezesPending: 0 }
  }

  /** Últimos `days` días (incluido hoy), con ceros donde no hubo actividad. */
  static async getRecentDays(userId: string, days = 28): Promise<DailyDay[]> {
    return sql<DailyDay[]>`
      SELECT
        to_char(g.day, 'YYYY-MM-DD')           AS day,
        COALESCE(a.xp, 0)::int                  AS xp,
        COALESCE(a.quizzes, 0)::int             AS quizzes,
        COALESCE(a.activities, 0)::int          AS activities,
        COALESCE(a.labs_completed, 0)::int      AS labs_completed,
        COALESCE(a.protected, FALSE)            AS protected
      FROM generate_series(rutseg_day(now()) - ${days - 1}::int, rutseg_day(now()), interval '1 day') AS g(day)
      LEFT JOIN user_daily_activity a ON a.user_id = ${userId} AND a.day = g.day::date
      ORDER BY g.day
    `
  }

  /** Actividad del último año para el heatmap del perfil: solo los días con XP, y el día de hoy (Colombia). */
  static async getYear(userId: string): Promise<{ today: string; days: { day: string; xp: number }[] }> {
    const [rows, [t]] = await Promise.all([
      sql<{ day: string; xp: number }[]>`
        SELECT to_char(day, 'YYYY-MM-DD') AS day, xp::int AS xp
        FROM user_daily_activity
        WHERE user_id = ${userId} AND xp > 0 AND day > rutseg_day(now()) - 371
        ORDER BY day
      `,
      sql<{ today: string }[]>`SELECT to_char(rutseg_day(now()), 'YYYY-MM-DD') AS today`,
    ])
    return { today: t.today, days: rows }
  }

  static async getGoal(userId: string): Promise<number> {
    const [row] = await sql<{ dailyGoalXp: number }[]>`SELECT daily_goal_xp FROM users WHERE id = ${userId}`
    return row?.dailyGoalXp ?? 50
  }

  static async setGoal(userId: string, goal: DailyGoal): Promise<void> {
    await sql`UPDATE users SET daily_goal_xp = ${goal} WHERE id = ${userId}`
  }
}
