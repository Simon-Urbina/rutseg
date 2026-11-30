/** Periodos del resumen de analíticas (§6). Puro, sin dependencias, para poder probarlo solo. */
export type Period = 'semana' | 'mes' | 'todo'
const DAY = 24 * 60 * 60 * 1000
const PERIOD_DAYS = { semana: 7, mes: 30 } as const
export const SINCE_ALWAYS = new Date('2024-01-01T00:00:00Z')

export interface ResolvedPeriod { period: Period; from: Date; to: Date; previousFrom: Date | null; days: number }

/** "semana" = últimos 7 días contra los 7 anteriores; "mes" = 30 contra 30; "todo" no compara. null si no es válido. */
export function resolvePeriod(raw: string | undefined, now = new Date()): ResolvedPeriod | null {
  if (raw === 'todo') return { period: 'todo', from: SINCE_ALWAYS, to: now, previousFrom: null, days: 30 }
  if (raw !== 'semana' && raw !== 'mes') return null
  const days = PERIOD_DAYS[raw]
  const from = new Date(now.getTime() - days * DAY)
  return { period: raw, from, to: now, previousFrom: new Date(from.getTime() - days * DAY), days }
}
