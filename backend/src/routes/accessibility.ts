import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { optionalAuth } from '../middleware/auth.js'
import { a11yReportLimiter } from '../middleware/rateLimit.js'
import { AccessibilityController } from '../controllers/AccessibilityController.js'

const router = new Hono()

router.post('/reports',
  bodyLimit({ maxSize: 16 * 1024, onError: c => c.json({ error: 'El reporte es demasiado largo.' }, 413) }),
  a11yReportLimiter, optionalAuth, AccessibilityController.report)

export default router
