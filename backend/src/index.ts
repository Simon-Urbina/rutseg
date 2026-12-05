import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { apiRateLimiter, authIpLimiter, authAccountLimiter } from './middleware/rateLimit.js'
import { apiBodyLimit } from './middleware/bodyLimits.js'
import { AppError, NotFoundError, UnauthorizedError, ForbiddenError, ConflictError, ValidationError, TooManyRequestsError } from './utils/errors.js'
import authRoutes from './routes/auth.js'
import userRoutes from './routes/users.js'
import courseRoutes from './routes/courses.js'
import activityRoutes from './routes/activities.js'
import submissionRoutes from './routes/submissions.js'
import rankingRoutes from './routes/ranking.js'
import adminRoutes from './routes/admin.js'
import statsRoutes from './routes/stats.js'
import forumRoutes from './routes/forum.js'
import notificationRoutes from './routes/notifications.js'
import accessibilityRoutes from './routes/accessibility.js'
import certificateRoutes from './routes/certificates.js'
import donationRoutes from './routes/donations.js'
import leagueRoutes from './routes/leagues.js'
import internalRoutes from './routes/internal.js'
import eventRoutes from './routes/events.js'

const app = new Hono()

const allowedOrigins = (process.env.FRONTEND_URL ?? 'http://localhost:5173')
  .split(',')
  .map((s) => s.trim())

app.use(
  '*',
  cors({
    origin: (origin) => {
      if (allowedOrigins.includes(origin)) return origin
      if (/^https:\/\/rutseg[^.]*\.vercel\.app$/.test(origin)) return origin
      return null
    },
    allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization'],
  }),
)

// Primero el límite de tamaño: los limitadores de /api/auth leen el JSON para sacar el email.
app.use('/api/*', apiBodyLimit)
app.use('/api/*', apiRateLimiter)
app.use('/api/auth/*', authIpLimiter)
app.use('/api/auth/*', authAccountLimiter)

app.route('/api/auth', authRoutes)
app.route('/api/users', userRoutes)
app.route('/api/courses', courseRoutes)
app.route('/api/activities', activityRoutes)
app.route('/api', submissionRoutes)          // → /api/labs/:labId/submit
app.route('/api/ranking', rankingRoutes)
app.route('/api/admin', adminRoutes)
app.route('/api/stats', statsRoutes)
app.route('/api/forum', forumRoutes)
app.route('/api/notifications', notificationRoutes)
app.route('/api/accessibility', accessibilityRoutes)
app.route('/api/certificates', certificateRoutes)
app.route('/api/donations', donationRoutes)
app.route('/api/leagues', leagueRoutes)
app.route('/api/internal', internalRoutes)
app.route('/api/events', eventRoutes)

app.get('/health', (c) => c.json({ status: 'ok' }))

app.onError((err, c) => {
  if (err instanceof NotFoundError)     return c.json({ error: err.message }, 404)
  if (err instanceof UnauthorizedError) return c.json({ error: err.message }, 401)
  if (err instanceof ForbiddenError)    return c.json({ error: err.message }, 403)
  if (err instanceof ConflictError)     return c.json({ error: err.message }, 409)
  if (err instanceof ValidationError)   return c.json({ error: err.message }, 400)
  if (err instanceof TooManyRequestsError) return c.json({ error: err.message }, 429)
  if (err instanceof AppError)          return c.json({ error: err.message }, 400)
  console.error(err)
  return c.json({ error: 'Error interno del servidor.' }, 500)
})

app.notFound((c) => c.json({ error: 'Ruta no encontrada.' }, 404))

export default {
  port: Number(process.env.PORT ?? 3000),
  fetch: app.fetch,
}
