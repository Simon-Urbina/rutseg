import { AdminUserDAO } from '../daos/AdminUserDAO.js'
import { UserDAO } from '../daos/UserDAO.js'
import { DailyActivityDAO } from '../daos/DailyActivityDAO.js'
import { ConsentDAO } from '../daos/ConsentDAO.js'
import { ForumModerationDAO } from '../daos/ForumModerationDAO.js'
import { NotFoundError } from '../utils/errors.js'
import { courseProgress, parseUserFilter } from './admin/users.js'
import type { User } from '../types.js'

const iso = (d: Date | string | null | undefined) => (d ? new Date(d).toISOString() : null)

export function toAdminUser(u: User) {
  return {
    id: u.id,
    username: u.username,
    email: u.email,
    bio: u.bio,
    role: u.role,
    points: u.points,
    createdAt: u.createdAt,
    updatedAt: u.updatedAt,
  }
}

/** Lista y ficha de usuarios del panel (§6, paso 3). */
export class AdminUserService {
  static async list(q: { page: number; limit: number; search?: string; filter: unknown }) {
    const filter = parseUserFilter(q.filter)
    const offset = (q.page - 1) * q.limit
    const [rows, total, summary] = await Promise.all([
      AdminUserDAO.list({ limit: q.limit, offset, search: q.search, filter }),
      AdminUserDAO.count({ search: q.search, filter }),
      AdminUserDAO.summary(),
    ])
    return {
      data: rows.map(r => ({ ...toAdminUser(r), lastActiveAt: iso(r.lastActiveAt) })),
      total,
      page: q.page,
      limit: q.limit,
      totalPages: Math.ceil(total / q.limit),
      filter,
      summary,
    }
  }

  /** "Cómo va": cifras, edad, política, baneo del foro y avance en cada curso inscrito. */
  static async learning(userId: string) {
    const user = await UserDAO.findById(userId)
    if (!user) throw new NotFoundError('Usuario no encontrado.')
    const [courses, lastActiveAt, completedLabs, streak, consent, ban] = await Promise.all([
      AdminUserDAO.courses(userId),
      AdminUserDAO.lastActiveAt(userId),
      UserDAO.countCompletedLabs(userId),
      DailyActivityDAO.getStreak(userId),
      ConsentDAO.get(userId),
      ForumModerationDAO.activeBan(userId),
    ])
    return {
      points: user.points,
      completedLabs,
      streak: { current: streak.currentStreak, longest: streak.longestStreak },
      lastActiveAt: iso(lastActiveAt),
      ageGroup: consent?.ageGroup ?? null,
      policyVersion: consent?.version ?? null,
      profilePublic: user.profilePublic !== false,
      forumBan: ban ? { endsAt: iso(ban.endsAt), reason: ban.reason } : null,
      courses: courses.map(c => ({
        courseId: c.courseId,
        slug: c.slug,
        title: c.title,
        ...courseProgress(c.labs ?? [], iso(c.certifiedAt)),
      })),
    }
  }
}
