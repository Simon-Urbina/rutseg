import type { Context } from 'hono'
import { AccessibilityService } from '../services/AccessibilityService.js'
import { BadRequestError } from '../utils/errors.js'
import type { TokenPayload } from '../types.js'

async function body(c: Context): Promise<Record<string, unknown>> {
  try { return await c.req.json() } catch { throw new BadRequestError('El cuerpo debe ser JSON.') }
}

export class AccessibilityController {
  static async getPrefs(c: Context) {
    const user = c.get('user') as TokenPayload
    return c.json(await AccessibilityService.getPrefs(user.id))
  }

  static async savePrefs(c: Context) {
    const user = c.get('user') as TokenPayload
    const b = await body(c)
    return c.json(await AccessibilityService.savePrefs(user.id, b.prefs))
  }

  static async report(c: Context) {
    const user = c.get('user') as TokenPayload | undefined
    return c.json(await AccessibilityService.report(user?.id ?? null, await body(c)), 201)
  }

  static async list(c: Context) {
    return c.json(await AccessibilityService.list(c.req.query('estado') !== 'todos'))
  }

  static async resolve(c: Context) {
    const b = await body(c).catch(() => ({} as Record<string, unknown>))
    return c.json(await AccessibilityService.resolve(c.req.param('id')!, b.note))
  }

  static async reopen(c: Context) {
    return c.json(await AccessibilityService.reopen(c.req.param('id')!))
  }
}
