import type { MiddlewareHandler } from 'hono'
import { bodyLimit } from 'hono/body-limit'

/**
 * Límite de tamaño del cuerpo para toda la API (auditoría y pruebas del 2026-12-05: el login aceptaba 4 MB).
 * Va antes de los limitadores de /api/auth, que leen el JSON para sacar el email.
 * - Todo lo que es JSON: 256 KB (las lecciones y actividades más largas pesan unos 6 KB).
 * - Foto de perfil: 6 MB (la imagen puede pesar hasta 5 MB, más el formulario).
 * - Publicar o responder en el foro: 11 MB (hasta 2 imágenes de 5 MB; la ruta tiene además su propio límite).
 */
export const MAX_API_BODY = 256 * 1024
export const MAX_AVATAR_BODY = 6 * 1024 * 1024
export const MAX_FORUM_POST_BODY = 11 * 1024 * 1024

const WITH_BODY = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

/** Tamaño máximo para una petición, o null si no lleva cuerpo. */
export function bodyLimitFor(method: string, path: string): number | null {
  if (!WITH_BODY.has(method.toUpperCase())) return null
  if (path === '/api/users/me/avatar') return MAX_AVATAR_BODY
  if (method.toUpperCase() === 'POST' && (path === '/api/forum' || path === '/api/forum/' || /^\/api\/forum\/[^/]+\/replies\/?$/.test(path))) {
    return MAX_FORUM_POST_BODY
  }
  return MAX_API_BODY
}

const limiters = new Map<number, MiddlewareHandler>([
  [MAX_API_BODY, bodyLimit({ maxSize: MAX_API_BODY, onError: c => c.json({ error: 'La petición es demasiado grande.' }, 413) })],
  [MAX_AVATAR_BODY, bodyLimit({ maxSize: MAX_AVATAR_BODY, onError: c => c.json({ error: 'La imagen pesa demasiado (máximo 5 MB).' }, 413) })],
  [MAX_FORUM_POST_BODY, bodyLimit({ maxSize: MAX_FORUM_POST_BODY, onError: c => c.json({ error: 'Las imágenes pesan demasiado (máximo 5 MB cada una).' }, 413) })],
])

export const apiBodyLimit: MiddlewareHandler = async (c, next) => {
  const max = bodyLimitFor(c.req.method, c.req.path)
  if (max === null) return next()
  return limiters.get(max)!(c, next)
}
