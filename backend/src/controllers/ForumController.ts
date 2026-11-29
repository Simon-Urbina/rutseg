import type { Context } from 'hono'
import { ForumService } from '../services/ForumService.js'
import type { TokenPayload } from '../types.js'

const viewerOf = (c: Context) => {
  const user = c.get('user') as TokenPayload | undefined
  return { id: user?.id ?? null, isAdmin: user?.role === 'admin' }
}

export class ForumController {
  static async listRoots(c: Context) {
    const page = Number(c.req.query('page') ?? '1')
    const { curso, lab, q } = c.req.query()
    return c.json(await ForumService.listRoots(page, { curso, lab, q }, viewerOf(c)))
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
    const { content, courseSlug, labSlug } = await c.req.json<{ content: string; courseSlug?: string | null; labSlug?: string | null }>()
    return c.json(await ForumService.createComment(user.id, user.role, content, courseSlug, labSlug), 201)
  }

  static async createReply(c: Context) {
    const user = c.get('user') as TokenPayload
    const { id } = c.req.param()
    const { content } = await c.req.json<{ content: string }>()
    return c.json(await ForumService.createReply(user.id, user.role, id, content), 201)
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
