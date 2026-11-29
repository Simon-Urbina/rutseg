import { ForumCommentDAO, PAGE_SIZE, type ForumFilters, type ForumRow } from '../daos/ForumCommentDAO.js'
import { ForumModerationDAO, REPORT_REASONS, type ReportReason } from '../daos/ForumModerationDAO.js'
import { ForumComment } from '../models/ForumComment.js'
import { NotFoundError, ForbiddenError, BadRequestError, ValidationError, TooManyRequestsError } from '../utils/errors.js'
import { UserDAO } from '../daos/UserDAO.js'
import type { UserRole } from '../types.js'

/** Límite de publicaciones (comentarios y respuestas juntos). Las cuentas nuevas tienen uno más bajo. */
export const FORUM_LIMITS = {
  normal: { perMinute: 3, perDay: 30 },
  newAccount: { perMinute: 1, perDay: 10 },
  newAccountHours: 24,
}

interface Viewer { id: string | null; isAdmin: boolean }

function toPublic(row: ForumRow, viewer: Viewer) {
  const tag = row.courseSlug
    ? {
        courseSlug: row.courseSlug,
        courseTitle: row.courseTitle,
        labSlug: row.labSlug,
        labTitle: row.labTitle,
        labPath: row.labSlug ? `/courses/${row.courseSlug}/${row.moduleSlug}/${row.labSlug}` : null,
      }
    : null
  const base = {
    id: row.id,
    parentId: row.parentId,
    replyCount: row.replyCount,
    createdAt: row.createdAt,
    tag,
    reportedByMe: row.reportedByMe,
  }
  if (row.deletedAt) {
    return { ...base, content: '[comentario eliminado]', author: null, authorId: null, isDeleted: true, isHidden: false }
  }
  const author = row.authorUsername
    ? { username: row.authorUsername, profileImage: row.authorImage ? row.authorImage.toString('base64') : null }
    : null
  if (row.hiddenAt) {
    // Oculto mientras se revisa: el autor y el admin lo siguen viendo; los demás, solo el aviso
    const canSee = viewer.isAdmin || (viewer.id !== null && viewer.id === row.userId)
    return canSee
      ? { ...base, content: row.content, author, authorId: row.userId, isDeleted: false, isHidden: true }
      : { ...base, content: '', author: null, authorId: null, isDeleted: false, isHidden: true }
  }
  return { ...base, content: row.content, author, authorId: row.userId, isDeleted: false, isHidden: false }
}

export class ForumService {
  /** Resuelve las etiquetas (slugs) a ids; null si el curso o el lab no existen o no están publicados. */
  static async resolveTag(courseSlug?: string | null, labSlug?: string | null): Promise<{ courseId: string | null; labId: string | null } | null> {
    if (!courseSlug) return { courseId: null, labId: null }
    const tags = await ForumCommentDAO.tags()
    const course = tags.find(t => t.courseSlug === courseSlug)
    if (!course) return null
    if (!labSlug) return { courseId: course.courseId, labId: null }
    const lab = tags.find(t => t.courseSlug === courseSlug && t.labSlug === labSlug)
    return lab ? { courseId: lab.courseId, labId: lab.labId } : null
  }

  static async tags() {
    const rows = await ForumCommentDAO.tags()
    const courses: { slug: string; title: string; labs: { slug: string; title: string }[] }[] = []
    for (const r of rows) {
      let c = courses.find(x => x.slug === r.courseSlug)
      if (!c) { c = { slug: r.courseSlug, title: r.courseTitle, labs: [] }; courses.push(c) }
      c.labs.push({ slug: r.labSlug, title: r.labTitle })
    }
    return courses
  }

  static async listRoots(page: number, query: { curso?: string; lab?: string; q?: string }, viewer: Viewer) {
    const p = Math.max(1, Math.floor(page) || 1)
    const q = query.q?.trim().slice(0, 80) || null
    const tag = await ForumService.resolveTag(query.curso, query.lab)
    if (!tag) return { comments: [], total: 0, page: p, totalPages: 0 }
    const filters: ForumFilters = { courseId: tag.courseId, labId: tag.labId, q }
    const { rows, total } = await ForumCommentDAO.findRoots(p, filters, viewer.id)
    return {
      comments: rows.map(r => toPublic(r, viewer)),
      total,
      page: p,
      totalPages: Math.ceil(total / PAGE_SIZE),
    }
  }

  static async listReplies(parentId: string, viewer: Viewer) {
    const parent = await ForumCommentDAO.findById(parentId)
    if (!parent) throw new NotFoundError('Comentario no encontrado.')
    if (parent.parentId !== null) throw new BadRequestError('Las respuestas no pueden tener respuestas.')
    const rows = await ForumCommentDAO.findReplies(parentId, viewer.id)
    return rows.map(r => toPublic(r, viewer))
  }

  /** Lo que la persona necesita saber antes de escribir: si está baneada y cuánto le queda hoy. */
  static async myStatus(userId: string, role: UserRole) {
    const ban = await ForumModerationDAO.activeBan(userId)
    const { lastDay, accountCreatedAt } = await ForumCommentDAO.recentCounts(userId)
    const limits = ForumService.limitsFor(accountCreatedAt)
    return {
      ban: ban ? { reason: ban.reason, endsAt: ban.endsAt } : null,
      limits: role === 'admin' ? null : { ...limits, usedToday: lastDay },
    }
  }

  private static limitsFor(accountCreatedAt: Date) {
    const isNew = Date.now() - new Date(accountCreatedAt).getTime() < FORUM_LIMITS.newAccountHours * 3_600_000
    return { ...(isNew ? FORUM_LIMITS.newAccount : FORUM_LIMITS.normal), isNewAccount: isNew }
  }

  /** Baneo y límite de publicaciones (el admin no tiene límite). */
  private static async checkCanPost(userId: string, role: UserRole) {
    const ban = await ForumModerationDAO.activeBan(userId)
    if (ban) {
      const until = ban.endsAt
        ? `hasta el ${new Date(ban.endsAt).toLocaleString('es-CO', { timeZone: 'America/Bogota', dateStyle: 'long', timeStyle: 'short' })}`
        : 'de forma permanente'
      throw new ForbiddenError(`No puedes publicar en el foro ${until} — motivo: ${ban.reason}`)
    }
    if (role === 'admin') return
    const { lastMinute, lastDay, accountCreatedAt } = await ForumCommentDAO.recentCounts(userId)
    const limits = ForumService.limitsFor(accountCreatedAt)
    if (lastMinute >= limits.perMinute)
      throw new TooManyRequestsError(`Vas muy rápido: puedes publicar ${limits.perMinute} ${limits.perMinute === 1 ? 'vez' : 'veces'} por minuto. Espera un momento.`)
    if (lastDay >= limits.perDay)
      throw new TooManyRequestsError(
        `Llegaste al límite de ${limits.perDay} publicaciones en 24 horas${limits.isNewAccount ? ' (las cuentas nuevas tienen un límite más bajo el primer día)' : ''}. Vuelve más tarde.`,
      )
  }

  static async createComment(userId: string, role: UserRole, content: string, courseSlug?: string | null, labSlug?: string | null) {
    const errors = ForumComment.validate({ content })
    if (errors.length) throw new ValidationError(errors)
    const tag = await ForumService.resolveTag(courseSlug, labSlug)
    if (!tag) throw new BadRequestError('El curso o el laboratorio elegido no existe.')
    await ForumService.checkCanPost(userId, role)
    const row = await ForumCommentDAO.create({ userId, content: content.trim(), parentId: null, courseId: tag.courseId, labId: tag.labId })
    return toPublic((await ForumCommentDAO.findRowById(row.id, userId))!, { id: userId, isAdmin: role === 'admin' })
  }

  static async createReply(userId: string, role: UserRole, parentId: string, content: string) {
    const errors = ForumComment.validate({ content })
    if (errors.length) throw new ValidationError(errors)
    const parent = await ForumCommentDAO.findById(parentId)
    if (!parent || parent.deletedAt) throw new NotFoundError('Comentario no encontrado.')
    if (parent.parentId !== null) throw new BadRequestError('No se puede responder a una respuesta.')
    await ForumService.checkCanPost(userId, role)
    const row = await ForumCommentDAO.create({ userId, content: content.trim(), parentId })
    return toPublic((await ForumCommentDAO.findRowById(row.id, userId))!, { id: userId, isAdmin: role === 'admin' })
  }

  static async report(commentId: string, reporterId: string, reason: unknown, detail: unknown) {
    if (typeof reason !== 'string' || !REPORT_REASONS.includes(reason as ReportReason))
      throw new BadRequestError('Elige un motivo para el reporte.')
    const text = typeof detail === 'string' && detail.trim() ? detail.trim().slice(0, 300) : null
    const row = await ForumCommentDAO.findById(commentId)
    if (!row || row.deletedAt) throw new NotFoundError('Comentario no encontrado.')
    if (row.userId === reporterId) throw new BadRequestError('No puedes reportar tu propio comentario.')
    const created = await ForumModerationDAO.report(commentId, reporterId, reason as ReportReason, text)
    return { reported: true, alreadyReported: !created }
  }

  static async deleteComment(commentId: string, requesterId: string, requesterRole: UserRole) {
    const row = await ForumCommentDAO.findById(commentId)
    if (!row) throw new NotFoundError('Comentario no encontrado.')
    if (row.deletedAt) throw new NotFoundError('Comentario no encontrado.')
    if (requesterRole !== 'admin' && row.userId !== requesterId)
      throw new ForbiddenError('No tienes permiso para eliminar este comentario.')
    await ForumCommentDAO.softDelete(commentId)
    if (requesterRole === 'admin') await ForumModerationDAO.resolveReports(commentId, 'borrado', requesterId)
  }

  // ── Moderación (solo admin) ──────────────────────────────────────────────
  static openReports() {
    return ForumModerationDAO.openReports()
  }

  /** Restaurar: lo vuelve a mostrar y cierra sus reportes como descartados. */
  static async restore(commentId: string, adminId: string) {
    const row = await ForumCommentDAO.findById(commentId)
    if (!row) throw new NotFoundError('Comentario no encontrado.')
    await ForumCommentDAO.unhide(commentId)
    await ForumModerationDAO.resolveReports(commentId, 'restaurado', adminId)
  }

  static async remove(commentId: string, adminId: string) {
    const row = await ForumCommentDAO.findById(commentId)
    if (!row) throw new NotFoundError('Comentario no encontrado.')
    if (!row.deletedAt) await ForumCommentDAO.softDelete(commentId)
    await ForumModerationDAO.resolveReports(commentId, 'borrado', adminId)
  }

  static bans() {
    return ForumModerationDAO.bans()
  }

  static async ban(userId: unknown, adminId: string, reason: unknown, days: unknown) {
    if (typeof userId !== 'string' || !userId) throw new BadRequestError('Falta la persona a banear.')
    if (userId === adminId) throw new BadRequestError('No puedes banearte a ti mismo.')
    if (typeof reason !== 'string' || reason.trim().length < 3) throw new BadRequestError('Escribe el motivo del baneo (lo verá la persona).')
    if (days !== null && ![1, 7, 30].includes(days as number)) throw new BadRequestError('La duración debe ser 1, 7 o 30 días, o permanente.')
    const user = await UserDAO.findById(userId)
    if (!user) throw new NotFoundError('Usuario no encontrado.')
    if (user.role === 'admin') throw new BadRequestError('No se puede banear a un administrador.')
    return ForumModerationDAO.ban(userId, adminId, reason.trim().slice(0, 300), days as number | null)
  }

  static async lift(banId: string, adminId: string) {
    if (!(await ForumModerationDAO.lift(banId, adminId))) throw new NotFoundError('Ese baneo no existe o ya se levantó.')
  }
}
