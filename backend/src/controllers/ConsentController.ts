import type { Context } from 'hono'
import { ConsentService } from '../services/ConsentService.js'
import { BadRequestError } from '../utils/errors.js'
import type { TokenPayload } from '../types.js'

export class ConsentController {
  static async status(c: Context) {
    const user = c.get('user') as TokenPayload
    return c.json(await ConsentService.status(user.id))
  }

  static async accept(c: Context) {
    const user = c.get('user') as TokenPayload
    const body = await c.req.json().catch(() => { throw new BadRequestError('El cuerpo debe ser JSON.') })
    return c.json(await ConsentService.accept(user.id, body))
  }
}
