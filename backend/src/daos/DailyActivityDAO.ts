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
}

export interface StreakRow {
  currentStreak: number
  longestStreak: number
  activeToday: boolean
}

export class DailyActivityDAO {
  static async getStreak(userId: string): Promise<StreakRow> {
    const [row] = await sql<StreakRow[]>`SELECT * FROM user_streak(${userId})`
    return row ?? { currentStreak: 0, longestStreak: 0, activeToday: false }
  }

  /** Últimos `days` días (incluido hoy), con ceros donde no hubo actividad. */
  static async getRecentDays(userId: string, days = 28): Promise<DailyDay[]> {
    return sql<DailyDay[]>`
      SELECT
        to_char(g.day, 'YYYY-MM-DD')           AS day,
        COALESCE(a.xp, 0)::int                  AS xp,
        COALESCE(a.quizzes, 0)::int             AS quizzes,
        COALESCE(a.activities, 0)::int          AS activities,
        COALESCE(a.labs_completed, 0)::int      AS labs_completed
      FROM generate_series(rutseg_day(now()) - ${days - 1}::int, rutseg_day(now()), interval '1 day') AS g(day)
      LEFT JOIN user_daily_activity a ON a.user_id = ${userId} AND a.day = g.day::date
      ORDER BY g.day
    `
  }

  static async getGoal(userId: string): Promise<number> {
    const [row] = await sql<{ dailyGoalXp: number }[]>`SELECT daily_goal_xp FROM users WHERE id = ${userId}`
    return row?.dailyGoalXp ?? 50
  }

  static async setGoal(userId: string, goal: DailyGoal): Promise<void> {
    await sql`UPDATE users SET daily_goal_xp = ${goal} WHERE id = ${userId}`
  }
}
