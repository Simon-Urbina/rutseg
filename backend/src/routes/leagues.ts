import { Hono } from 'hono'
import { requireAuth } from '../middleware/auth.js'
import { LeagueService } from '../services/LeagueService.js'
import type { TokenPayload } from '../types.js'

const router = new Hono<{ Variables: { user: TokenPayload } }>()

// Catálogo público de las ligas de La Ruta y sus reglas
router.get('/', async (c) => c.json(await LeagueService.getCatalog()))

// Liga del usuario: semana actual, tabla de su grupo, historial e insignias
router.get('/me', requireAuth, async (c) => {
  const user = c.get('user') as TokenPayload
  return c.json(await LeagueService.getMyLeague(user.id))
})

// Insignias ganadas que todavía no se han celebrado (para el aviso en pantalla)
router.get('/me/badges/unseen', requireAuth, async (c) => {
  const user = c.get('user') as TokenPayload
  return c.json(await LeagueService.getUnseenBadges(user.id))
})

router.post('/me/badges/seen', requireAuth, async (c) => {
  const user = c.get('user') as TokenPayload
  const body = await c.req.json().catch(() => ({}))
  return c.json(await LeagueService.markBadgesSeen(user.id, (body as { slugs?: unknown }).slugs))
})

export default router
