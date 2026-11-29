import { Hono } from 'hono'
import { requireAuth } from '../middleware/auth.js'
import { NotificationDAO } from '../daos/NotificationDAO.js'
import type { TokenPayload } from '../types.js'

/** Avisos de la campana: respuestas a tus hilos, menciones, respuestas aceptadas y votos. */
const router = new Hono<{ Variables: { user: TokenPayload } }>()
router.use('*', requireAuth)

router.get('/', async (c) => {
  const user = c.get('user')
  const [items, unread] = await Promise.all([NotificationDAO.list(user.id, 20), NotificationDAO.unreadCount(user.id)])
  return c.json({ unread, items })
})

router.get('/unread', async (c) => c.json({ unread: await NotificationDAO.unreadCount(c.get('user').id) }))

/** Marca como leídos los `ids` dados, o todos si no se manda ninguno. */
router.post('/read', async (c) => {
  const body = await c.req.json<{ ids?: unknown }>().catch(() => ({ ids: undefined }))
  const ids = Array.isArray(body.ids) ? body.ids.filter((x): x is string => typeof x === 'string').slice(0, 100) : null
  await NotificationDAO.markRead(c.get('user').id, ids)
  return c.json({ ok: true })
})

export default router
