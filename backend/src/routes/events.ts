import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { requireAuth } from '../middleware/auth.js'
import { eventsLimiter } from '../middleware/rateLimit.js'
import { parseEventBatch } from '../utils/learningEvents.js'
import { LearningEventDAO } from '../daos/LearningEventDAO.js'
import type { TokenPayload } from '../types.js'

/** §6: eventos de uso del navegador (tiempo en el lab, terminal abierta, preguntas a Uchi sin texto). */
const router = new Hono<{ Variables: { user: TokenPayload } }>()

router.post('/',
  bodyLimit({ maxSize: 8 * 1024, onError: c => c.json({ error: 'Lote de eventos demasiado grande.' }, 413) }),
  requireAuth, eventsLimiter,
  async (c) => {
    let body: unknown = null
    try { body = await c.req.json() } catch { /* cuerpo vacío o no JSON: no hay eventos */ }
    const { events } = parseEventBatch(body)
    await LearningEventDAO.recordMany(c.get('user').id, events)
    return c.body(null, 204)
  })

export default router
