/**
 * Inicio del panel (§6, paso 2): convierte lo que responden el foro y accesibilidad (o su fallo)
 * en las filas "por atender" y en el título de la página. Puro, sin React, para probarlo con node.
 */
export type Check<T> = { status: 'loading' } | { status: 'error' } | { status: 'ok'; data: T }
export interface ForumReportLite { commentId: string; hiddenAt: string | null; reports: { createdAt: string }[] }
export interface A11yReportLite { id: string; description: string; page: string | null; createdAt: string }
export type UrgentItem =
  | { kind: 'foro'; count: number; oldestAt: string; hidden: number }
  | { kind: 'accesibilidad'; count: number; latest: A11yReportLite }
  | { kind: 'foro-error' }
  | { kind: 'accesibilidad-error' }

const time = (iso: string) => new Date(iso).getTime()

/** Filas por atender, el foro primero. Una revisión que falló también es una fila (no se calla). */
export function urgentItems(forum: Check<ForumReportLite[]>, a11y: Check<A11yReportLite[]>): UrgentItem[] {
  const items: UrgentItem[] = []
  if (forum.status === 'error') items.push({ kind: 'foro-error' })
  else if (forum.status === 'ok' && forum.data.length > 0) {
    const dates = forum.data.flatMap(c => c.reports.map(r => r.createdAt))
    const oldestAt = dates.reduce((a, b) => (time(b) < time(a) ? b : a), dates[0] ?? forum.data[0].hiddenAt ?? '')
    items.push({ kind: 'foro', count: forum.data.length, oldestAt, hidden: forum.data.filter(c => c.hiddenAt).length })
  }
  if (a11y.status === 'error') items.push({ kind: 'accesibilidad-error' })
  else if (a11y.status === 'ok' && a11y.data.length > 0) {
    const latest = a11y.data.reduce((a, b) => (time(b.createdAt) > time(a.createdAt) ? b : a))
    items.push({ kind: 'accesibilidad', count: a11y.data.length, latest })
  }
  return items
}

/** El h1 de la página: dice el estado, y nunca "nada por atender" sin haberlo comprobado. */
export function homeTitle(forum: Check<ForumReportLite[]>, a11y: Check<A11yReportLite[]>): string {
  const pending = urgentItems(forum, a11y).filter(i => i.kind === 'foro' || i.kind === 'accesibilidad').length
  if (pending > 0) return pending === 1 ? 'Hay 1 cosa por atender' : `Hay ${pending} cosas por atender`
  if (forum.status === 'loading' || a11y.status === 'loading') return 'Revisando lo pendiente…'
  if (forum.status === 'error' || a11y.status === 'error') return 'No se pudo revisar todo lo pendiente'
  return 'Nada por atender hoy'
}

const plural = (n: number, one: string, many: string) => `hace ${n} ${n === 1 ? one : many}`

/** "hace un momento", "hace 5 minutos", "hace 1 hora", "hace 3 días". */
export function ago(iso: string, now: Date): string {
  const minutes = Math.floor((now.getTime() - time(iso)) / 60_000)
  if (minutes < 1) return 'hace un momento'
  if (minutes < 60) return plural(minutes, 'minuto', 'minutos')
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return plural(hours, 'hora', 'horas')
  return plural(Math.floor(hours / 24), 'día', 'días')
}

/** Recorta en la última palabra que cabe y añade "…". */
export function excerpt(text: string, max = 80): string {
  const t = text.trim().replace(/\s+/g, ' ')
  if (t.length <= max) return t
  const cut = t.slice(0, max)
  const space = cut.lastIndexOf(' ')
  return `${(space > max / 2 ? cut.slice(0, space) : cut).replace(/[\s,.;:]+$/, '')}…`
}
