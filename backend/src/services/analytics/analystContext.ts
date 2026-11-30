/**
 * Lo que el backend le manda a Uchi analista (§6). Lista blanca: periodo, titular, lecturas
 * (título, qué pasó, cifras, aviso de pocos datos) y las cifras de las cuatro preguntas.
 * Nunca nombres, correos, ids de usuario ni la lista de quienes no han vuelto.
 */
import type { Overview } from '../AdminOverviewService.js'

export const ANALYST_UNAVAILABLE = 'Uchi no está disponible ahora. Las lecturas de esta página sí están al día.'
export const MAX_QUESTION = 500

export interface AnalystContext {
  period: string
  headline: string
  readings: { title: string; what: string; facts: Record<string, number | string>; lowData?: string }[]
  tiles: { area: string; value: string; comparison: string | null }[]
}

export function buildAnalystContext(o: Overview): AnalystContext {
  return {
    period: o.period,
    headline: o.headline,
    readings: o.readings.slice(0, 15).map(r => {
      const facts: Record<string, number | string> = {}
      for (const [k, v] of Object.entries(r.facts)) if (typeof v === 'number' || typeof v === 'string') facts[k] = v
      return r.lowData ? { title: r.title, what: r.what, facts, lowData: r.lowData } : { title: r.title, what: r.what, facts }
    }),
    tiles: o.tiles.map(t => ({ area: t.area, value: t.value, comparison: t.comparison })),
  }
}

export function validateQuestion(q: unknown): string | null {
  if (typeof q !== 'string') return null
  const t = q.trim()
  return t.length > 0 && t.length <= MAX_QUESTION ? t : null
}

/** URL del endpoint del chatbot y el secreto compartido; null si falta alguno (Uchi analista no disponible). */
export function analystConfig(env: Record<string, string | undefined>): { url: string; secret: string } | null {
  const base = env.CHATBOT_URL?.trim()
  const secret = env.ANALYST_SECRET?.trim()
  if (!base || !secret) return null
  return { url: `${base.replace(/\/+$/, '')}/admin/analyst/stream`, secret }
}
