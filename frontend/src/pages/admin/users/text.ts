/** Textos de la lista y la ficha de usuarios del panel (§6, paso 3). Puro, para probarlo con node. */

const DAY = 86_400_000
const TZ = 'America/Bogota'
/** Número del día en Colombia (para contar días de calendario, no horas). */
const bogotaDay = (d: Date) => {
  const [y, m, dd] = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d).split('-').map(Number)
  return Math.round(Date.UTC(y, m - 1, dd) / DAY)
}

/** "hoy", "ayer", "hace 3 días", "hace 2 meses" (desde 60 días) o "nunca". */
export function lastSeen(iso: string | null, now: Date): string {
  if (!iso) return 'nunca'
  const days = bogotaDay(now) - bogotaDay(new Date(iso))
  if (days <= 0) return 'hoy'
  if (days === 1) return 'ayer'
  if (days < 60) return `hace ${days} días`
  return `hace ${Math.floor(days / 30)} meses`
}

/** Sin volver: nunca practicó o hace 7 días o más. */
export function isStale(iso: string | null, now: Date): boolean {
  return !iso || now.getTime() - new Date(iso).getTime() >= 7 * DAY
}

export function ageLabel(ageGroup: 'adulto' | 'adolescente' | null): string {
  return ageGroup === 'adulto' ? '18 años o más' : ageGroup === 'adolescente' ? 'Entre 14 y 17 años' : 'Edad sin responder'
}

export function banLine(endsAt: string | null): string {
  if (!endsAt) return 'Baneado del foro para siempre'
  return `Baneado del foro hasta el ${new Date(endsAt).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', timeZone: TZ })}`
}

export function usersTitle(total: number): string {
  if (total === 0) return 'Todavía no hay personas en RutSeg'
  return total === 1 ? '1 persona en RutSeg' : `${total} personas en RutSeg`
}
