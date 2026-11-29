import type { Context } from 'hono'
import { ForumService, type IncomingImage } from '../services/ForumService.js'
import { BadRequestError } from '../utils/errors.js'
import type { TokenPayload } from '../types.js'

const viewerOf = (c: Context) => {
  const user = c.get('user') as TokenPayload | undefined
  return { id: user?.id ?? null, isAdmin: user?.role === 'admin' }
}

const asList = <T,>(v: T | T[] | undefined): T[] => (v === undefined ? [] : Array.isArray(v) ? v : [v])

/** El comentario llega como JSON, o como formulario (multipart) cuando trae imágenes. */
async function readPost(c: Context): Promise<{ content: string; courseSlug: string | null; labSlug: string | null; images: IncomingImage[] }> {
  if ((c.req.header('content-type') ?? '').includes('multipart/form-data')) {
    const body = await c.req.parseBody({ all: true })
    const files = asList(body['images'] as File | File[] | undefined).filter((f): f is File => f instanceof File && f.size > 0)
    const alts = asList(body['alts'] as string | string[] | undefined).map(String)
    if (alts.length < files.length) throw new BadRequestError('Cada imagen necesita su descripción (texto alternativo).')
    const str = (k: string) => (typeof body[k] === 'string' && body[k] ? (body[k] as string) : null)
    return { content: str('content') ?? '', courseSlug: str('courseSlug'), labSlug: str('labSlug'), images: files.map((file, i) => ({ file, alt: alts[i] })) }
  }
  const j = await c.req.json<{ content: string; courseSlug?: string | null; labSlug?: string | null }>()
  return { content: j.content, courseSlug: j.courseSlug ?? null, labSlug: j.labSlug ?? null, images: [] }
}

export class ForumController {
  static async listRoots(c: Context) {
    const page = Number(c.req.query('page') ?? '1')
    const { curso, lab, q, orden } = c.req.query()
    return c.json(await ForumService.listRoots(page, { curso, lab, q, orden }, viewerOf(c)))
  }

  static async getThread(c: Context) {
    return c.json(await ForumService.getThread(c.req.param('id')!, viewerOf(c)))
  }

  static async listReplies(c: Context) {
    const { id } = c.req.param()
    return c.json(await ForumService.listReplies(id, viewerOf(c)))
  }

  static async tags(c: Context) {
    return c.json(await ForumService.tags())
  }

  static async myStatus(c: Context) {
    const user = c.get('user') as TokenPayload
    return c.json(await ForumService.myStatus(user.id, user.role))
  }

  static async createComment(c: Context) {
    const user = c.get('user') as TokenPayload
    const { content, courseSlug, labSlug, images } = await readPost(c)
    return c.json(await ForumService.createComment(user.id, user.role, content, courseSlug, labSlug, images), 201)
  }

  static async createReply(c: Context) {
    const user = c.get('user') as TokenPayload
    const { id } = c.req.param()
    const { content, images } = await readPost(c)
    return c.json(await ForumService.createReply(user.id, user.role, id, content, images), 201)
  }

  static async vote(c: Context) {
    const user = c.get('user') as TokenPayload
    return c.json(await ForumService.vote(c.req.param('id')!, user.id))
  }

  static async accept(c: Context) {
    const user = c.get('user') as TokenPayload
    const { replyId } = await c.req.json<{ replyId: string | null }>()
    return c.json(await ForumService.accept(c.req.param('id')!, typeof replyId === 'string' ? replyId : null, user.id, user.role))
  }

  static async report(c: Context) {
    const user = c.get('user') as TokenPayload
    const { id } = c.req.param()
    const { reason, detail } = await c.req.json<{ reason: unknown; detail?: unknown }>()
    return c.json(await ForumService.report(id, user.id, reason, detail))
  }

  static async deleteComment(c: Context) {
    const user = c.get('user') as TokenPayload
    const { id } = c.req.param()
    await ForumService.deleteComment(id, user.id, user.role)
    return c.json({ ok: true })
  }

  // ── Admin ──
  static async openReports(c: Context) {
    return c.json(await ForumService.openReports())
  }
  static async restore(c: Context) {
    const user = c.get('user') as TokenPayload
    await ForumService.restore(c.req.param('id')!, user.id)
    return c.json({ ok: true })
  }
  static async remove(c: Context) {
    const user = c.get('user') as TokenPayload
    await ForumService.remove(c.req.param('id')!, user.id)
    return c.json({ ok: true })
  }
  static async bans(c: Context) {
    return c.json(await ForumService.bans())
  }
  static async ban(c: Context) {
    const user = c.get('user') as TokenPayload
    const { userId, reason, days } = await c.req.json<{ userId: unknown; reason: unknown; days: unknown }>()
    return c.json(await ForumService.ban(userId, user.id, reason, days ?? null), 201)
  }
  static async lift(c: Context) {
    const user = c.get('user') as TokenPayload
    await ForumService.lift(c.req.param('id')!, user.id)
    return c.json({ ok: true })
  }
}
