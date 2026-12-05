import { rateLimiter } from 'hono-rate-limiter'
import { getConnInfo } from 'hono/bun'
import type { Context } from 'hono'

// Railway pone un edge/proxy delante del backend — la IP de la conexión TCP
// cruda (getConnInfo) sería siempre la del proxy de Railway, no la del cliente
// real. Railway sobrescribe X-Real-IP con la IP del cliente en cada petición (lo
// que mande el cliente se reemplaza) y lo recomienda para limitar por IP, así que
// es la fuente principal. X-Forwarded-For queda de respaldo (otro proxy, local).
// En local (sin proxy) no hay ninguno de los dos y se usa el socket.
export function clientIpFrom(header: (name: string) => string | undefined, socket: () => string | undefined): string {
  const real = header('x-real-ip')?.trim()
  if (real) return real
  const forwarded = header('x-forwarded-for')
  if (forwarded) return forwarded.split(',')[0].trim()
  return socket() ?? 'unknown'
}

function getClientIp(c: Context): string {
  return clientIpFrom(name => c.req.header(name), () => getConnInfo(c).remote.address)
}

// Muchas personas en la misma red (ej. el wifi de un salón/congreso) comparten
// una sola IP pública tras el NAT del router — un límite por IP demasiado
// estricto las bloquearía entre sí, no a cada una individualmente. Si el
// request trae `email` en el body (login/registro/verificación/reenvío/olvidé-
// mi-contraseña), se usa como parte de la clave junto con la IP, así cada
// cuenta tiene su propio contador sin importar cuánta gente más comparta la
// misma IP. `undefined` si el body no es JSON o no trae `email` (logout,
// google login, reset-password con token) — en ese caso el limiter de cuenta
// se salta (ver `skip` en `authAccountLimiter`) y solo aplica el límite por IP.
async function getRequestEmail(c: Context): Promise<string | undefined> {
  try {
    const body = await c.req.json()
    if (body && typeof body.email === 'string' && body.email.trim()) {
      return body.email.trim().toLowerCase()
    }
  } catch {
    // body vacío o no-JSON (ej. no aplica a este método) — no hay email que extraer
  }
  return undefined
}

// Límite general para toda la API. Deliberadamente generoso: pensado para que
// una demo en vivo frente a un grupo grande (ej. una charla/congreso) donde
// decenas o cientos de personas comparten la misma IP pública no se vea
// bloqueada — sigue acotando un scraping/abuso automatizado real.
export const apiRateLimiter = rateLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 2000,
  standardHeaders: 'draft-7',
  keyGenerator: getClientIp,
  message: { error: 'Demasiadas peticiones. Intenta de nuevo en unos minutos.' },
})

// Techo por IP para /api/auth/* — cubre las rutas sin `email` en el body
// (google login, logout, reset-password) y actúa como límite general de la
// zona de auth. También generoso por la misma razón que apiRateLimiter.
export const authIpLimiter = rateLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 600,
  standardHeaders: 'draft-7',
  keyGenerator: getClientIp,
  message: { error: 'Demasiadas peticiones. Intenta de nuevo en unos minutos.' },
})

// Límite por cuenta (IP + email) para login/registro/verificación/reenvío/
// olvidé-mi-contraseña — el blanco real de fuerza bruta de contraseña o del
// código de verificación de 6 dígitos es SIEMPRE una cuenta específica, nunca
// "una IP" en general. Esto protege cada cuenta sin penalizar a otras 399
// personas que comparten la misma IP en un salón/congreso. Se salta por
// completo si el request no trae `email` (ver `getRequestEmail`) — esas rutas
// ya quedan cubiertas por `authIpLimiter`.
export const authAccountLimiter = rateLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  keyGenerator: async (c) => `${getClientIp(c)}:${(await getRequestEmail(c)) ?? ''}`,
  skip: async (c) => (await getRequestEmail(c)) === undefined,
  message: { error: 'Demasiados intentos para esta cuenta. Intenta de nuevo en unos minutos.' },
})

// Reportes de barreras de accesibilidad (§11): el formulario es público, así que sin sesión
// solo lo frena la IP. 5 por hora alcanza para reportar varias cosas y corta el spam.
export const a11yReportLimiter = rateLimiter({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  keyGenerator: getClientIp,
  message: { error: 'Ya enviaste varios reportes en la última hora. Intenta más tarde o escríbenos al correo de contacto.' },
})

// §6: eventos de uso del navegador. Por usuario (requireAuth va antes), 60 lotes por hora:
// un lote sale cada 30 s o cada 20 eventos, así que una persona estudiando no llega al tope.
export const eventsLimiter = rateLimiter({
  windowMs: 60 * 60 * 1000,
  limit: 60,
  standardHeaders: 'draft-7',
  keyGenerator: (c) => ((c.var as Record<string, unknown>).user as { id?: string } | undefined)?.id ?? getClientIp(c),
  message: { error: 'Demasiados eventos en la última hora.' },
})

// §6: preguntas a Uchi analista desde el panel (cada una gasta tokens del modelo).
export const analystLimiter = rateLimiter({
  windowMs: 60 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  keyGenerator: (c) => ((c.var as Record<string, unknown>).user as { id?: string } | undefined)?.id ?? getClientIp(c),
  message: { error: 'Llegaste al límite de 30 preguntas a Uchi por hora. Intenta más tarde.' },
})
