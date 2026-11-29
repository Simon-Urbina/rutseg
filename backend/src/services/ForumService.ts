import { ForumCommentDAO, PAGE_SIZE, type ForumFilters, type ForumRow } from '../daos/ForumCommentDAO.js'
import { ForumModerationDAO, REPORT_REASONS, type ReportReason } from '../daos/ForumModerationDAO.js'
import { ForumComment } from '../models/ForumComment.js'
import { NotFoundError, ForbiddenError, BadRequestError, ValidationError, TooManyRequestsError } from '../utils/errors.js'
import { UserDAO } from '../daos/UserDAO.js'
import { NotificationDAO } from '../daos/NotificationDAO.js'
import { IMAGE_LIMITS, deleteImages, imagesEnabled, processImage, publicUrl, uploadImage, type ProcessedImage } from '../utils/forumImages.js'
import type { UserRole } from '../types.js'

/** Límite de publicaciones (comentarios y respuestas juntos). Las cuentas nuevas tienen uno más bajo. */
export const FORUM_LIMITS = {
  normal: { perMinute: 3, perDay: 30 },
  newAccount: { perMinute: 1, perDay: 10 },
  newAccountHours: 24,
}

interface Viewer { id: string | null; isAdmin: boolean }

/** Imagen que llega con un comentario: el archivo y su texto alternativo (obligatorio). */
export interface IncomingImage { file: File; alt: string }

/** Errores de los triggers (23514) como mensajes para la persona. */
function dbRule<T>(p: Promise<T>): Promise<T> {
  return p.catch((e: unknown) => {
    const err = e as { code?: string; message?: string }
    if (err?.code === '23514' && err.message) throw new BadRequestError(err.message)
    throw e
  })
}

/** @usuario en el texto, fuera de bloques e incisos de código. Máximo 5 por comentario. */
export function extractMentions(content: string): string[] {
  const text = content.replace(/```[\s\S]*?```/g, ' ').replace(/`[^`\n]*`/g, ' ')
  const found = new Set<string>()
  for (const m of text.matchAll(/(?:^|[^\w@/])@([A-Za-z0-9_.-]{3,50})/g)) {
    found.add(m[1].replace(/[.-]+$/, '').toLowerCase())
    if (found.size >= 5) break
  }
  return [...found]
}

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
    votes: row.votes,
    votedByMe: row.votedByMe,
    acceptedReplyId: row.acceptedReplyId,
    images: [] as { id: string; url: string; alt: string; width: number; height: number }[],
  }
  const images = row.images.map(i => ({ id: i.id, url: publicUrl(i.path), alt: i.alt, width: i.width, height: i.height }))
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
      ? { ...base, images, content: row.content, author, authorId: row.userId, isDeleted: false, isHidden: true }
      : { ...base, content: '', author: null, authorId: null, isDeleted: false, isHidden: true }
  }
  return { ...base, images, content: row.content, author, authorId: row.userId, isDeleted: false, isHidden: false }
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

  static async listRoots(page: number, query: { curso?: string; lab?: string; q?: string; orden?: string }, viewer: Viewer) {
    const p = Math.max(1, Math.floor(page) || 1)
    const q = query.q?.trim().slice(0, 80) || null
    const tag = await ForumService.resolveTag(query.curso, query.lab)
    if (!tag) return { comments: [], total: 0, page: p, totalPages: 0 }
    const filters: ForumFilters = { courseId: tag.courseId, labId: tag.labId, q, sort: query.orden === 'utiles' ? 'utiles' : 'recientes' }
    const { rows, total } = await ForumCommentDAO.findRoots(p, filters, viewer.id)
    return {
      comments: rows.map(r => toPublic(r, viewer)),
      total,
      page: p,
      totalPages: Math.ceil(total / PAGE_SIZE),
    }
  }

  /** Un hilo suelto (para abrirlo desde un aviso). Si llega el id de una respuesta, devuelve su hilo. */
  static async getThread(id: string, viewer: Viewer) {
    const row = await ForumCommentDAO.findById(id)
    if (!row) throw new NotFoundError('Ese comentario ya no existe.')
    const rootId = row.parentId ?? row.id
    const root = await ForumCommentDAO.findRowById(rootId, viewer.id)
    if (!root) throw new NotFoundError('Ese comentario ya no existe.')
    return toPublic(root, viewer)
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
      images: imagesEnabled() ? { perComment: IMAGE_LIMITS.perComment, maxMb: IMAGE_LIMITS.maxUploadBytes / 1048576 } : null,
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

  /** Valida, re-codifica y sube las imágenes ANTES de crear el comentario (si algo falla, no queda nada a medias). */
  private static async prepareImages(userId: string, images: IncomingImage[]) {
    if (images.length === 0) return []
    if (!imagesEnabled()) throw new BadRequestError('Las imágenes del foro no están activadas todavía.')
    if (images.length > IMAGE_LIMITS.perComment) throw new BadRequestError(`Puedes adjuntar hasta ${IMAGE_LIMITS.perComment} imágenes por comentario.`)
    for (const img of images) {
      const alt = img.alt.trim()
      if (alt.length < 1 || alt.length > 200) throw new BadRequestError('Cada imagen necesita una descripción corta (texto alternativo) de hasta 200 caracteres.')
    }
    const processed: (ProcessedImage & { alt: string })[] = []
    for (const img of images) processed.push({ ...(await processImage(img.file)), alt: img.alt.trim() })
    const uploaded: { path: string; alt: string; width: number; height: number; bytes: number }[] = []
    try {
      for (const p of processed) uploaded.push({ path: await uploadImage(p, userId), alt: p.alt, width: p.width, height: p.height, bytes: p.bytes })
    } catch (e) {
      await deleteImages(uploaded.map(u => u.path))
      throw e
    }
    return uploaded
  }

  /** Crea el comentario, le pega las imágenes y avisa (respuesta al hilo y menciones). */
  private static async publish(userId: string, role: UserRole, data: {
    content: string; parentId: string | null; courseId?: string | null; labId?: string | null; images: IncomingImage[]
  }, threadAuthorId: string | null) {
    await ForumService.checkCanPost(userId, role)
    const uploaded = await ForumService.prepareImages(userId, data.images)
    let row
    try {
      row = await ForumCommentDAO.create({ userId, content: data.content.trim(), parentId: data.parentId, courseId: data.courseId, labId: data.labId })
      await ForumCommentDAO.addImages(row.id, uploaded)
    } catch (e) {
      await deleteImages(uploaded.map(u => u.path))
      throw e
    }
    const threadId = data.parentId ?? row.id
    const notified = new Set<string>()
    if (data.parentId && threadAuthorId && threadAuthorId !== userId) {
      await NotificationDAO.create({ userId: threadAuthorId, kind: 'respuesta', actorId: userId, commentId: row.id, threadId })
      notified.add(threadAuthorId)
    }
    for (const u of await ForumCommentDAO.usersByUsernames(extractMentions(data.content))) {
      if (u.id === userId || notified.has(u.id)) continue
      await NotificationDAO.create({ userId: u.id, kind: 'mencion', actorId: userId, commentId: row.id, threadId })
    }
    return toPublic((await ForumCommentDAO.findRowById(row.id, userId))!, { id: userId, isAdmin: role === 'admin' })
  }

  static async createComment(userId: string, role: UserRole, content: string, courseSlug?: string | null, labSlug?: string | null, images: IncomingImage[] = []) {
    const errors = ForumComment.validate({ content })
    if (errors.length) throw new ValidationError(errors)
    const tag = await ForumService.resolveTag(courseSlug, labSlug)
    if (!tag) throw new BadRequestError('El curso o el laboratorio elegido no existe.')
    return ForumService.publish(userId, role, { content, parentId: null, courseId: tag.courseId, labId: tag.labId, images }, null)
  }

  static async createReply(userId: string, role: UserRole, parentId: string, content: string, images: IncomingImage[] = []) {
    const errors = ForumComment.validate({ content })
    if (errors.length) throw new ValidationError(errors)
    const parent = await ForumCommentDAO.findById(parentId)
    if (!parent || parent.deletedAt) throw new NotFoundError('Comentario no encontrado.')
    if (parent.parentId !== null) throw new BadRequestError('No se puede responder a una respuesta.')
    return ForumService.publish(userId, role, { content, parentId, images }, parent.userId)
  }

  /** Voto "útil" (poner o quitar). No en lo propio, ni en lo borrado u oculto. */
  static async vote(commentId: string, userId: string) {
    const row = await ForumCommentDAO.findById(commentId)
    if (!row || row.deletedAt || row.hiddenAt) throw new NotFoundError('Comentario no encontrado.')
    if (row.userId === userId) throw new BadRequestError('No puedes votar tu propio comentario.')
    const result = await dbRule(ForumCommentDAO.toggleVote(commentId, userId))
    if (result.voted && row.userId) {
      await NotificationDAO.create({ userId: row.userId, kind: 'voto', actorId: userId, commentId, threadId: row.parentId ?? row.id })
    }
    return result
  }

  /** Marca (o quita) la respuesta aceptada: solo el autor del hilo o el admin. */
  static async accept(threadId: string, replyId: string | null, requesterId: string, role: UserRole) {
    const thread = await ForumCommentDAO.findById(threadId)
    if (!thread || thread.deletedAt || thread.parentId !== null) throw new NotFoundError('Hilo no encontrado.')
    if (role !== 'admin' && thread.userId !== requesterId)
      throw new ForbiddenError('Solo quien abrió el hilo puede elegir la respuesta aceptada.')
    await dbRule(ForumCommentDAO.setAccepted(threadId, replyId))
    if (replyId) {
      const reply = await ForumCommentDAO.findById(replyId)
      if (reply?.userId) await NotificationDAO.create({ userId: reply.userId, kind: 'aceptada', actorId: requesterId, commentId: replyId, threadId })
    }
    return { acceptedReplyId: replyId }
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
    await deleteImages(await ForumCommentDAO.removeImages(commentId))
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
    await deleteImages(await ForumCommentDAO.removeImages(commentId))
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
