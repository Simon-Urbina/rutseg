import { AccessibilityDAO } from '../daos/AccessibilityDAO.js'
import { BadRequestError, NotFoundError, TooManyRequestsError } from '../utils/errors.js'

/** Lo que el menú "Accesibilidad" puede guardar en el perfil, campo por campo. */
const PREF_RULES: Record<string, readonly (string | boolean)[]> = {
  fontSize: ['sm', 'md', 'lg', 'xl'],
  motion: ['auto', 'reduce', 'full'],
  colorVision: ['none', 'protan', 'deutan', 'tritan'],
  typeface: ['rutseg', 'legible', 'lexend'],
  highContrast: [true, false],
  largeTargets: [true, false],
  wideSpacing: [true, false],
  underlineLinks: [true, false],
  muteSounds: [true, false],
}

export const REPORT_CATEGORIES = ['lector', 'teclado', 'contraste', 'tamano', 'daltonismo', 'movil', 'video', 'otro'] as const
/** Reportes por persona con sesión en 24 h (sin sesión, el límite es por IP en la ruta). */
const REPORTS_PER_DAY = 10
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/

function clean(v: unknown, max: number): string | null {
  if (v === undefined || v === null) return null
  if (typeof v !== 'string') throw new BadRequestError('Formato inválido.')
  const t = v.trim()
  if (!t) return null
  return t.length > max ? t.slice(0, max) : t
}

export class AccessibilityService {
  /** Valida y normaliza; rechaza claves desconocidas para no guardar basura en el perfil. */
  static validatePrefs(input: unknown): Record<string, string | boolean> {
    if (!input || typeof input !== 'object' || Array.isArray(input))
      throw new BadRequestError('Las preferencias deben ser un objeto.')
    const out: Record<string, string | boolean> = {}
    for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
      const allowed = PREF_RULES[k]
      if (!allowed) throw new BadRequestError(`Preferencia desconocida: ${k}.`)
      if (!allowed.includes(v as string | boolean)) throw new BadRequestError(`Valor no válido para ${k}.`)
      out[k] = v as string | boolean
    }
    return out
  }

  static async getPrefs(userId: string) {
    return { prefs: await AccessibilityDAO.getPrefs(userId) }
  }

  static async savePrefs(userId: string, input: unknown) {
    const prefs = input === null ? null : AccessibilityService.validatePrefs(input)
    await AccessibilityDAO.setPrefs(userId, prefs)
    return { prefs }
  }

  static async report(userId: string | null, body: Record<string, unknown>) {
    // Campo trampa: las personas no lo ven; si llega lleno es un bot. Se responde igual.
    if (typeof body.website === 'string' && body.website.trim()) return { ok: true }
    const category = body.category
    if (!REPORT_CATEGORIES.includes(category as (typeof REPORT_CATEGORIES)[number]))
      throw new BadRequestError('Elige qué tipo de barrera encontraste.')
    const description = clean(body.description, 2000)
    if (!description || description.length < 10)
      throw new BadRequestError('Cuéntanos qué pasó en al menos 10 caracteres.')
    let page = clean(body.page, 300)
    if (page && !page.startsWith('/')) {
      try { page = new URL(page).pathname } catch { page = null }
    }
    const email = userId ? null : clean(body.email, 254)
    if (email && !EMAIL_RE.test(email)) throw new BadRequestError('Revisa el correo: no parece válido.')
    if (userId && (await AccessibilityDAO.countRecentByUser(userId)) >= REPORTS_PER_DAY)
      throw new TooManyRequestsError('Ya enviaste muchos reportes hoy. Si es urgente, escríbenos al correo de contacto.')
    await AccessibilityDAO.createReport({ userId, page, category: category as string, description, assistive: clean(body.assistive, 200), email })
    return { ok: true }
  }

  static async list(open: boolean) {
    return AccessibilityDAO.list(open)
  }

  static async resolve(id: string, note: unknown) {
    if (!(await AccessibilityDAO.resolve(id, clean(note, 1000)))) throw new NotFoundError('El reporte no existe o ya estaba resuelto.')
    return { ok: true }
  }

  static async reopen(id: string) {
    if (!(await AccessibilityDAO.reopen(id))) throw new NotFoundError('El reporte no existe o no estaba resuelto.')
    return { ok: true }
  }
}
