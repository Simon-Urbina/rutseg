import sharp from 'sharp'

/**
 * Miniaturas de la foto de perfil para las listas (tu grupo en Ligas).
 * La foto guardada es el JPEG original (hasta 5 MB); para un círculo de 48 px basta una
 * miniatura WEBP de 96 px (pantallas de alta densidad), que pesa unos pocos KB.
 */
export const AVATAR_SIZE = 96

/** Ruta pública del avatar; `v` cambia cuando el usuario actualiza su perfil, así el navegador lo guarda en caché sin riesgo. */
export function avatarPath(username: string, version: number): string {
  return `/api/users/${encodeURIComponent(username)}/avatar?v=${version}`
}

export async function makeAvatarThumb(image: Buffer): Promise<Buffer> {
  return sharp(image).rotate().resize(AVATAR_SIZE, AVATAR_SIZE, { fit: 'cover', position: 'attention' }).webp({ quality: 78 }).toBuffer()
}

// Caché en memoria de las miniaturas ya hechas (clave: usuario + versión). Pocas y pequeñas.
const cache = new Map<string, Buffer>()
const MAX_CACHED = 300

export async function cachedAvatarThumb(key: string, load: () => Promise<Buffer | null>): Promise<Buffer | null> {
  const hit = cache.get(key)
  if (hit) return hit
  const original = await load()
  if (!original) return null
  const thumb = await makeAvatarThumb(original)
  if (cache.size >= MAX_CACHED) cache.delete(cache.keys().next().value as string)
  cache.set(key, thumb)
  return thumb
}
