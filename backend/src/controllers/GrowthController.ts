import type { Context } from 'hono'
import { timingSafeEqual } from 'node:crypto'
import type { TokenPayload } from '../types.js'
import { GrowthService } from '../services/GrowthService.js'
import { UnauthorizedError, BadRequestError } from '../utils/errors.js'

/** Origen público de la API, detrás del proxy de Railway. */
function apiOrigin(c: Context): string {
  const url = new URL(c.req.url)
  const proto = c.req.header('x-forwarded-proto') ?? url.protocol.replace(':', '')
  const host = c.req.header('x-forwarded-host') ?? url.host
  return `${proto}://${host}`
}

export class GrowthController {
  static async getChallenge(c: Context) {
    const user = c.get('user') as TokenPayload
    return c.json(await GrowthService.getChallenge(user.id))
  }

  static async answerChallenge(c: Context) {
    const user = c.get('user') as TokenPayload
    return c.json(await GrowthService.answerChallenge(user.id, await c.req.json()))
  }

  static async getSurvey(c: Context) {
    const user = c.get('user') as TokenPayload
    return c.json(await GrowthService.getSurvey(user.id))
  }

  static async saveSurvey(c: Context) {
    const user = c.get('user') as TokenPayload
    return c.json(await GrowthService.saveSurvey(user.id, await c.req.json()))
  }

  static async setEmailReminders(c: Context) {
    const user = c.get('user') as TokenPayload
    const { emailReminders } = await c.req.json()
    return c.json(await GrowthService.setEmailReminders(user.id, emailReminders))
  }

  /** Baja desde el correo: la página /baja (POST con JSON) o el botón del cliente de correo (List-Unsubscribe, POST). */
  static async unsubscribe(c: Context) {
    let u = c.req.query('u')
    let t = c.req.query('t')
    if ((!u || !t) && c.req.header('content-type')?.includes('application/json')) {
      const body = await c.req.json().catch(() => ({}))
      u = body.u
      t = body.t
    }
    return c.json(await GrowthService.unsubscribe(u, t))
  }

  /** Solo el workflow de GitHub Actions, con la cabecera x-cron-secret. */
  static async sendReminders(c: Context) {
    const secret = process.env.CRON_SECRET
    const given = c.req.header('x-cron-secret') ?? ''
    if (!secret || secret.length < 16) throw new UnauthorizedError('Recordatorios desactivados: falta CRON_SECRET.')
    const a = Buffer.from(secret)
    const b = Buffer.from(given)
    if (a.length !== b.length || !timingSafeEqual(a, b)) throw new UnauthorizedError('No autorizado.')
    const kind = c.req.query('kind')
    if (kind !== 'racha' && kind !== 'semanal' && kind !== 'casi') throw new BadRequestError('kind debe ser racha, semanal o casi.')
    return c.json(await GrowthService.sendReminders(kind, apiOrigin(c)))
  }
}
