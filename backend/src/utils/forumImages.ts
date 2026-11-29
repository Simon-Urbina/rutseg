import sharp from 'sharp'
import { randomUUID } from 'node:crypto'
import { BadRequestError, AppError } from './errors.js'

/**
 * Imágenes del foro (§8, opción A): se sube el archivo al backend, que
 *  1. revisa el tipo REAL por los bytes (no por la extensión ni el Content-Type),
 *  2. lo re-codifica a WebP (máx. 1600 px por lado) — eso descarta EXIF, GPS y
 *     cualquier contenido escondido en el archivo original,
 *  3. y lo guarda en el bucket público "forum" de Supabase Storage con la llave de servicio.
 *
 * Variables: SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY. Sin ellas, el foro funciona
 * pero no acepta imágenes.
 */
export const IMAGE_LIMITS = {
  perComment: 2,
  maxUploadBytes: 5 * 1024 * 1024,   // lo que se acepta al subir
  maxStoredBytes: 2 * 1024 * 1024,   // lo que se guarda (tope del bucket)
  maxSide: 1600,
  maxPixels: 40_000_000,             // contra "bombas" de descompresión
}
const ALLOWED_FORMATS = new Set(['jpeg', 'png', 'webp', 'gif'])
const BUCKET = 'forum'

export class ImagesNotConfiguredError extends AppError {}

function config() {
  const url = process.env.SUPABASE_URL?.replace(/\/+$/, '')
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  return url && key ? { url, key } : null
}
export const imagesEnabled = () => config() !== null

export function publicUrl(path: string): string {
  const c = config()
  const base = c?.url ?? process.env.SUPABASE_URL?.replace(/\/+$/, '') ?? ''
  return `${base}/storage/v1/object/public/${BUCKET}/${path}`
}

export interface ProcessedImage { buffer: Buffer; width: number; height: number; bytes: number }

/** Valida y re-codifica una imagen subida. Lanza BadRequestError con un mensaje para la persona. */
export async function processImage(file: File): Promise<ProcessedImage> {
  if (file.size > IMAGE_LIMITS.maxUploadBytes) throw new BadRequestError('Cada imagen puede pesar hasta 5 MB.')
  const input = Buffer.from(await file.arrayBuffer())
  let meta: Awaited<ReturnType<ReturnType<typeof sharp>['metadata']>>
  try {
    meta = await sharp(input, { limitInputPixels: IMAGE_LIMITS.maxPixels }).metadata()
  } catch {
    throw new BadRequestError('El archivo no es una imagen válida (usa PNG, JPG, WebP o GIF).')
  }
  if (!meta.format || !ALLOWED_FORMATS.has(meta.format)) {
    throw new BadRequestError('Solo se aceptan imágenes PNG, JPG, WebP o GIF.')
  }
  let quality = 82
  for (;;) {
    const { data, info } = await sharp(input, { limitInputPixels: IMAGE_LIMITS.maxPixels, animated: false })
      .rotate() // respeta la orientación de la cámara antes de perder el EXIF
      .resize({ width: IMAGE_LIMITS.maxSide, height: IMAGE_LIMITS.maxSide, fit: 'inside', withoutEnlargement: true })
      .webp({ quality })
      .toBuffer({ resolveWithObject: true })
    if (data.length <= IMAGE_LIMITS.maxStoredBytes || quality <= 40) {
      if (data.length > IMAGE_LIMITS.maxStoredBytes) throw new BadRequestError('La imagen es demasiado pesada incluso comprimida.')
      return { buffer: data, width: info.width, height: info.height, bytes: data.length }
    }
    quality -= 15
  }
}

/** Sube una imagen ya procesada; devuelve su ruta en el bucket. */
export async function uploadImage(img: ProcessedImage, userId: string): Promise<string> {
  const c = config()
  if (!c) throw new ImagesNotConfiguredError('Las imágenes del foro no están activadas en este servidor.')
  const path = `${userId}/${randomUUID()}.webp`
  const res = await fetch(`${c.url}/storage/v1/object/${BUCKET}/${path}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${c.key}`,
      apikey: c.key,
      'Content-Type': 'image/webp',
      'Cache-Control': 'max-age=31536000',
      'x-upsert': 'false',
    },
    body: new Uint8Array(img.buffer),
  })
  if (!res.ok) {
    console.error('Supabase Storage', res.status, await res.text().catch(() => ''))
    throw new AppError('No se pudo guardar la imagen. Intenta de nuevo.')
  }
  return path
}

/** Borra imágenes del bucket (al borrar un comentario). Si falla, solo se registra. */
export async function deleteImages(paths: string[]): Promise<void> {
  const c = config()
  if (!c || paths.length === 0) return
  try {
    const res = await fetch(`${c.url}/storage/v1/object/${BUCKET}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${c.key}`, apikey: c.key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ prefixes: paths }),
    })
    if (!res.ok) console.error('Supabase Storage (borrar)', res.status, await res.text().catch(() => ''))
  } catch (e) {
    console.error('Supabase Storage (borrar)', e)
  }
}
