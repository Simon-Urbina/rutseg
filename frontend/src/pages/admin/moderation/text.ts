/** Textos de las páginas de moderación del panel (foro y accesibilidad). Puro, para probarlo con node. */

export function forumTitle(pending: number): string {
  if (pending === 0) return 'Nada por revisar en el foro'
  return pending === 1 ? '1 comentario espera revisión' : `${pending} comentarios esperan revisión`
}

export function a11yTitle(open: number): string {
  if (open === 0) return 'Nada por resolver en accesibilidad'
  return open === 1 ? '1 barrera por resolver' : `${open} barreras por resolver`
}

const days = (n: number) => `${n} ${n === 1 ? 'día' : 'días'}`

export function banLabel(d: number | null): string {
  return d === null ? 'Banear para siempre' : `Banear ${days(d)}`
}

export function banDone(username: string, d: number | null): string {
  return `${username} no puede publicar en el foro ${d === null ? 'para siempre' : `por ${days(d)}`}.`
}

export function banState(b: { endsAt: string | null; liftedAt: string | null }, now: Date): 'vigente' | 'levantado' | 'termino' {
  if (b.liftedAt) return 'levantado'
  if (b.endsAt && new Date(b.endsAt) <= now) return 'termino'
  return 'vigente'
}
