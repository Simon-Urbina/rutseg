import { cachedAvatarThumb } from '../utils/avatars.js'
import { UserDAO } from '../daos/UserDAO.js'
import { CourseEnrollmentDAO } from '../daos/CourseEnrollmentDAO.js'
import { UserOAuthDAO } from '../daos/UserOAuthDAO.js'
import { DailyActivityDAO, DAILY_GOALS, DAILY_XP, type DailyGoal } from '../daos/DailyActivityDAO.js'
import { LeagueDAO } from '../daos/LeagueDAO.js'
import { CertificateDAO } from '../daos/CertificateDAO.js'
import { NextLabDAO, type NextLab } from '../daos/NextLabDAO.js'
import { generateCertificateCode } from '../utils/certificate.js'
import { verifyGoogleIdToken } from '../utils/oauthProviders.js'
import { NotFoundError, ConflictError, UnauthorizedError, BadRequestError, ValidationError } from '../utils/errors.js'

const MAX_IMAGE_BYTES = 5 * 1024 * 1024
const ALLOWED_MIMETYPES = ['image/jpeg', 'image/jpg']
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export class UserService {
  /** Perfil público. Si el dueño lo puso privado, los demás solo ven que existe
   * (el dueño sí lo ve completo, para saber cómo se ve). */
  static async getPublicProfile(username: string, viewerId?: string) {
    const user = await UserDAO.findByUsername(username)
    if (!user) throw new NotFoundError('Usuario no encontrado.')
    const isOwner = viewerId === user.id
    if (user.profilePublic === false && !isOwner) {
      return { username: user.username, isPrivate: true as const }
    }
    const [completedLabs, rank, enrolledCourses, streak, tier, leagues, badges, certificates, activity] = await Promise.all([
      UserDAO.countCompletedLabs(user.id),
      UserDAO.getRank(user.id),
      CourseEnrollmentDAO.findCourseSummariesByUserId(user.id),
      DailyActivityDAO.getStreak(user.id),
      LeagueDAO.getUserTier(user.id),
      LeagueDAO.getCatalog(),
      LeagueDAO.getBadges(user.id),
      CertificateDAO.listByUser(user.id),
      DailyActivityDAO.getYear(user.id),
    ])
    const league = leagues.find(l => l.tier === tier)
    return {
      isPrivate: false as const,
      isOwner,
      profilePublic: user.profilePublic !== false,
      id: user.id,
      username: user.username,
      bio: user.bio,
      profileImage: user.profileImage ? Buffer.from(user.profileImage).toString('base64') : null,
      points: user.points,
      createdAt: user.createdAt,
      completedLabs,
      rank,
      enrolledCourses,
      streak: { current: streak.currentStreak, longest: streak.longestStreak },
      // Heatmap del último año (XP por día, hora de Colombia)
      activity,
      league: league ? { tier: league.tier, name: league.name, habitat: league.habitat } : null,
      badges: badges
        .filter(b => b.earnedAt)
        .map(b => ({ slug: b.slug, name: b.name, description: b.description, category: b.category, earnedAt: b.earnedAt })),
      // Cursos completados con su enlace de verificación (el código es el mismo del PDF)
      certificates: certificates.map(ct => ({
        courseTitle: ct.courseTitle,
        courseSlug: ct.courseSlug,
        standardReference: ct.standardReference,
        issuedAt: ct.issuedAt,
        verifyPath: `/verify/${encodeURIComponent(user.username)}/${ct.courseSlug}/${generateCertificateCode(user.id, ct.courseId)}`,
      })),
    }
  }

  /** Racha, meta de hoy y los últimos 28 días (todo en hora de Colombia). */
  /** El lab con el que sigue (panel: "Sigue donde ibas"); null si no tiene nada pendiente. */
  static async getNextLab(userId: string): Promise<{ nextLab: NextLab | null }> {
    return { nextLab: await NextLabDAO.forUser(userId) }
  }

  static async getDailyProgress(userId: string) {
    const [goal, streak, days, tier, leagues] = await Promise.all([
      DailyActivityDAO.getGoal(userId),
      DailyActivityDAO.getStreak(userId),
      DailyActivityDAO.getRecentDays(userId, 28),
      LeagueDAO.getUserTier(userId),
      LeagueDAO.getCatalog(),
    ])
    const league = leagues.find(l => l.tier === tier)
    const today = days[days.length - 1]
    return {
      goal,
      goalOptions: DAILY_GOALS,
      xpRules: DAILY_XP,
      today: { ...today, goalMet: today.xp >= goal },
      streak: {
        current: streak.currentStreak,
        longest: streak.longestStreak,
        activeToday: streak.activeToday,
        freezes: streak.freezes,
        freezesPending: streak.freezesPending,
        freezeEvery: 7,
        maxFreezes: 2,
      },
      days: days.map(d => ({ ...d, goalMet: d.xp >= goal })),
      league: league ? { tier: league.tier, name: league.name, habitat: league.habitat } : null,
    }
  }

  static async setDailyGoal(userId: string, goal: unknown) {
    if (!DAILY_GOALS.includes(goal as DailyGoal))
      throw new BadRequestError(`La meta diaria debe ser una de: ${DAILY_GOALS.join(', ')} XP.`)
    await DailyActivityDAO.setGoal(userId, goal as DailyGoal)
    return UserService.getDailyProgress(userId)
  }

  static async getMyProfile(userId: string) {
    const user = await UserDAO.findById(userId)
    if (!user) throw new NotFoundError('Usuario no encontrado.')
    const [completedLabs, rank, linkedProviders] = await Promise.all([
      UserDAO.countCompletedLabs(userId),
      UserDAO.getRank(userId),
      UserOAuthDAO.findProvidersByUserId(userId),
    ])
    return {
      id: user.id,
      username: user.username,
      email: user.email,
      bio: user.bio,
      profileImage: user.profileImage ? Buffer.from(user.profileImage).toString('base64') : null,
      points: user.points,
      role: user.role,
      createdAt: user.createdAt,
      completedLabs,
      rank,
      hasPassword: user.passwordHash !== null,
      linkedProviders,
      profilePublic: user.profilePublic !== false,
      emailReminders: user.emailReminders !== false,
    }
  }

  static async updateProfile(
    userId: string,
    data: { username?: string; email?: string; bio?: string | null; profilePublic?: unknown },
  ) {
    const errors: string[] = []
    const patch: { username?: string; email?: string; bio?: string | null; profilePublic?: boolean } = {}

    if (data.username !== undefined) {
      const u = data.username.trim()
      if (u.length < 3 || u.length > 50)
        errors.push('El username debe tener entre 3 y 50 caracteres.')
      else patch.username = u
    }

    if (data.email !== undefined) {
      const e = data.email.trim().toLowerCase()
      if (!EMAIL_REGEX.test(e))
        errors.push('El email no tiene un formato válido.')
      else patch.email = e
    }

    if (data.bio !== undefined) {
      const b = data.bio === null ? null : String(data.bio).trim()
      if (b !== null && b.length > 500)
        errors.push('La biografía no puede superar los 500 caracteres.')
      else patch.bio = b === '' ? null : b
    }

    if (data.profilePublic !== undefined) {
      if (typeof data.profilePublic !== 'boolean') errors.push('profilePublic debe ser true o false.')
      else patch.profilePublic = data.profilePublic
    }

    if (errors.length) throw new ValidationError(errors)

    if (patch.username) {
      const taken = await UserDAO.findByUsername(patch.username)
      if (taken && taken.id !== userId)
        throw new ConflictError('El username ya está en uso.')
    }
    if (patch.email) {
      const taken = await UserDAO.findByEmail(patch.email)
      if (taken && taken.id !== userId)
        throw new ConflictError('El email ya está registrado.')
    }

    const user = await UserDAO.update(userId, patch)
    if (!user) throw new NotFoundError('Usuario no encontrado.')
    return UserService.getMyProfile(userId)
  }

  /**
   * Cambia la contraseña, o la establece por primera vez si la cuenta (creada
   * vía Google/Microsoft) todavía no tiene una — en ese caso no se exige
   * `currentPassword` porque no existe ninguna que verificar.
   */
  static async changePassword(
    userId: string,
    data: { currentPassword?: string; newPassword: string },
  ): Promise<void> {
    if (!data.newPassword || data.newPassword.length < 8)
      throw new ValidationError(['La nueva contraseña debe tener al menos 8 caracteres.'])

    const user = await UserDAO.findById(userId)
    if (!user) throw new NotFoundError('Usuario no encontrado.')

    if (user.passwordHash) {
      const ok = data.currentPassword && await Bun.password.verify(data.currentPassword, user.passwordHash)
      if (!ok) throw new UnauthorizedError('La contraseña actual es incorrecta.')
    }

    const newHash = await Bun.password.hash(data.newPassword)
    await UserDAO.updatePassword(userId, newHash)
  }

  /**
   * Vincula una cuenta de Google al usuario autenticado. Idempotente si ya
   * estaba vinculada esa misma identidad; rechaza si esa identidad de Google
   * ya pertenece a otra cuenta de RutSeg.
   */
  static async linkGoogleAccount(userId: string, idToken: string) {
    const identity = await verifyGoogleIdToken(idToken)

    const takenByOther = await UserOAuthDAO.isLinkedToAnotherUser('google', identity.providerUserId, userId)
    if (takenByOther)
      throw new ConflictError('Esta cuenta de Google ya está vinculada a otro usuario de RutSeg.')

    await UserOAuthDAO.link(userId, 'google', identity.providerUserId)
    return UserService.getMyProfile(userId)
  }

  static async updateAvatar(
    userId: string,
    file: { buffer: Buffer; mimetype: string; size: number },
  ): Promise<void> {
    if (!ALLOWED_MIMETYPES.includes(file.mimetype))
      throw new BadRequestError('La foto de perfil solo acepta formato JPG/JPEG.')
    if (file.size > MAX_IMAGE_BYTES)
      throw new BadRequestError('La foto de perfil no puede superar los 5 MB.')
    await UserDAO.updateAvatar(userId, file.buffer)
  }

  /** Miniatura WEBP de la foto de perfil. Solo de perfiles públicos con foto; si no, 404 (la lista pone iniciales). */
  static async getAvatarThumb(username: string): Promise<Buffer> {
    const user = await UserDAO.findByUsername(username)
    if (!user || !user.profileImage || user.profilePublic === false) throw new NotFoundError('Sin foto de perfil.')
    const version = Math.floor(new Date(user.updatedAt ?? 0).getTime() / 1000)
    const thumb = await cachedAvatarThumb(`${user.id}:${version}`, async () => Buffer.from(user.profileImage as Uint8Array))
    if (!thumb) throw new NotFoundError('Sin foto de perfil.')
    return thumb
  }

  static async getRanking(page = 1, limit = 20) {
    const safeLimit = Math.min(limit, 100)
    const offset = (page - 1) * safeLimit
    const [users, total] = await Promise.all([
      UserDAO.findRanking(safeLimit, offset),
      UserDAO.countRanking(),
    ])
    return {
      data: users.map((u, i) => ({
        rank: offset + i + 1,
        id: u.id,
        username: u.username,
        bio: u.bio,
        points: u.points,
      })),
      total,
      page,
      limit: safeLimit,
      totalPages: Math.ceil(total / safeLimit),
    }
  }
}
