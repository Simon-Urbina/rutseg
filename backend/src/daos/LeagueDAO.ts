import sql from '../db/index.js'

export interface League {
  tier: number
  slug: string
  name: string
  habitat: string
  description: string
}

export interface StandingRow {
  userId: string
  username: string
  weeklyXp: number
  position: number
  /** Tiene foto de perfil y su perfil es público (si es privado, en la lista van sus iniciales). */
  hasAvatar: boolean
  /** Cambia cuando actualiza su perfil: sirve para el caché de la miniatura. */
  avatarVersion: number
}

export interface LeagueHistoryRow {
  weekStart: string
  tier: number
  weeklyXp: number | null
  finalPosition: number | null
  outcome: 'promoted' | 'stayed' | 'demoted' | 'summit' | null
}

export interface BadgeRow {
  slug: string
  name: string
  description: string
  leagueTier: number | null
  /** 'liga' = insignias de La Ruta; 'logro' = rachas, primer lab, cursos… */
  category: 'liga' | 'logro'
  earnedAt: Date | null
}

export class LeagueDAO {
  static async getCatalog(): Promise<League[]> {
    return sql<League[]>`SELECT * FROM leagues ORDER BY tier`
  }

  /** Cierra las semanas pasadas pendientes (idempotente). */
  static async closePendingWeeks(): Promise<number> {
    const [row] = await sql<{ closed: number }[]>`SELECT close_pending_league_weeks() AS closed`
    return row?.closed ?? 0
  }

  static async getWeekInfo(): Promise<{ weekStart: string; closesAt: Date }> {
    const [row] = await sql<{ weekStart: string; closesAt: Date }[]>`
      SELECT to_char(rutseg_week_start(now()), 'YYYY-MM-DD') AS week_start,
             ((rutseg_week_start(now()) + 7)::timestamp AT TIME ZONE 'America/Bogota') AS closes_at
    `
    return row
  }

  static async getUserTier(userId: string): Promise<number> {
    const [row] = await sql<{ leagueTier: number }[]>`SELECT league_tier FROM users WHERE id = ${userId}`
    return row?.leagueTier ?? 1
  }

  static async getCurrentGroupId(userId: string): Promise<string | null> {
    const [row] = await sql<{ groupId: string }[]>`
      SELECT group_id FROM league_memberships
      WHERE user_id = ${userId} AND week_start = rutseg_week_start(now())
    `
    return row?.groupId ?? null
  }

  /** Tabla del grupo con el XP de la semana en vivo. */
  static async getStandings(groupId: string): Promise<StandingRow[]> {
    return sql<StandingRow[]>`
      SELECT u.id AS user_id, u.username,
             (u.profile_image IS NOT NULL AND u.profile_public IS NOT FALSE) AS has_avatar,
             floor(extract(epoch FROM u.updated_at))::bigint::int AS avatar_version,
             league_weekly_xp(u.id, m.week_start) AS weekly_xp,
             ROW_NUMBER() OVER (ORDER BY league_weekly_xp(u.id, m.week_start) DESC, m.joined_at)::int AS position
      FROM league_memberships m
      JOIN users u ON u.id = m.user_id
      WHERE m.group_id = ${groupId}
      ORDER BY position
    `
  }

  static async getHistory(userId: string, limit = 8): Promise<LeagueHistoryRow[]> {
    return sql<LeagueHistoryRow[]>`
      SELECT to_char(week_start, 'YYYY-MM-DD') AS week_start, tier, weekly_xp, final_position, outcome
      FROM league_memberships
      WHERE user_id = ${userId} AND outcome IS NOT NULL
      ORDER BY week_start DESC
      LIMIT ${limit}
    `
  }

  /** Todas las insignias, marcando cuáles ganó el usuario. */
  /** Insignias ganadas cuya celebración el usuario todavía no ha visto. */
  static async getUnseenBadges(userId: string): Promise<(BadgeRow & { description: string })[]> {
    return sql<(BadgeRow & { description: string })[]>`
      SELECT b.slug, b.name, b.description, b.league_tier, b.category, ub.earned_at
      FROM user_badges ub
      JOIN badges b ON b.slug = ub.badge_slug
      WHERE ub.user_id = ${userId} AND ub.seen_at IS NULL
      ORDER BY ub.earned_at, b.sort_order
      LIMIT 10
    `
  }

  static async markBadgesSeen(userId: string, slugs: string[]): Promise<void> {
    if (slugs.length === 0) return
    await sql`
      UPDATE user_badges SET seen_at = now()
      WHERE user_id = ${userId} AND badge_slug IN ${sql(slugs)} AND seen_at IS NULL
    `
  }

  static async getBadges(userId: string): Promise<BadgeRow[]> {
    return sql<BadgeRow[]>`
      SELECT b.slug, b.name, b.description, b.league_tier, b.category, ub.earned_at
      FROM badges b
      LEFT JOIN user_badges ub ON ub.badge_slug = b.slug AND ub.user_id = ${userId}
      ORDER BY b.sort_order
    `
  }
}
