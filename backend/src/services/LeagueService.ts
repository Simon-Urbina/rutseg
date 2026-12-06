import { avatarPath } from '../utils/avatars.js'
import { LeagueDAO, type League } from '../daos/LeagueDAO.js'
import { BadRequestError } from '../utils/errors.js'

/** Reglas de ascenso/descenso. Deben coincidir con close_pending_league_weeks() en la BD. */
export const LEAGUE_RULES = {
  groupSize: 20,
  promotePercent: 25,
  demotePercent: 20,
  minXpToPromote: 50,
} as const

export function zoneCounts(groupSize: number, tier: number) {
  return {
    promote: Math.max(1, Math.ceil(groupSize * LEAGUE_RULES.promotePercent / 100)),
    demote: tier > 1 ? Math.floor(groupSize * LEAGUE_RULES.demotePercent / 100) : 0,
  }
}

export class LeagueService {
  static async getCatalog() {
    return { leagues: await LeagueDAO.getCatalog(), rules: LEAGUE_RULES }
  }

  static async getMyLeague(userId: string) {
    await LeagueDAO.closePendingWeeks()
    const [leagues, week, tier, groupId, history, badges] = await Promise.all([
      LeagueDAO.getCatalog(),
      LeagueDAO.getWeekInfo(),
      LeagueDAO.getUserTier(userId),
      LeagueDAO.getCurrentGroupId(userId),
      LeagueDAO.getHistory(userId),
      LeagueDAO.getBadges(userId),
    ])
    const league = leagues.find((l: League) => l.tier === tier) ?? leagues[0]

    let standings: {
      position: number
      username: string
      avatarUrl: string | null
      weeklyXp: number
      isMe: boolean
      zone: 'up' | 'down' | null
    }[] = []
    if (groupId) {
      const rows = await LeagueDAO.getStandings(groupId)
      const { promote, demote } = zoneCounts(rows.length, tier)
      standings = rows.map(r => ({
        position: r.position,
        username: r.username,
        avatarUrl: r.hasAvatar ? avatarPath(r.username, r.avatarVersion) : null,
        weeklyXp: r.weeklyXp,
        isMe: r.userId === userId,
        zone:
          r.position <= promote && r.weeklyXp >= LEAGUE_RULES.minXpToPromote
            ? 'up'
            : r.position > rows.length - demote
              ? 'down'
              : null,
      }))
    }

    return {
      week,
      league,
      leagues,
      rules: LEAGUE_RULES,
      joined: groupId !== null,
      standings,
      myPosition: standings.find(s => s.isMe)?.position ?? null,
      history,
      badges,
    }
  }

  /** Insignias por celebrar. Antes cierra las semanas pendientes, para que un
   * ascenso del domingo aparezca apenas el usuario vuelva a entrar. */
  static async getUnseenBadges(userId: string) {
    await LeagueDAO.closePendingWeeks()
    const rows = await LeagueDAO.getUnseenBadges(userId)
    const leagues = await LeagueDAO.getCatalog()
    return rows.map(b => {
      // La siguiente liga, si existe (la insignia de la última es la de la cima)
      const next = b.category === 'liga' && b.leagueTier
        ? leagues.find(l => l.tier === b.leagueTier! + 1) ?? null
        : null
      return {
        slug: b.slug,
        name: b.name,
        description: b.description,
        category: b.category,
        leagueTier: b.leagueTier,
        earnedAt: b.earnedAt,
        // Para el mensaje "¡Subiste a la Liga Cangrejo Azul!"
        nextLeague: next ? { tier: next.tier, name: next.name, habitat: next.habitat } : null,
      }
    })
  }

  static async markBadgesSeen(userId: string, slugs: unknown) {
    if (!Array.isArray(slugs) || slugs.length > 20 || !slugs.every(s => typeof s === 'string' && s.length <= 60))
      throw new BadRequestError('slugs debe ser una lista de insignias.')
    await LeagueDAO.markBadgesSeen(userId, slugs as string[])
    return { ok: true }
  }
}
