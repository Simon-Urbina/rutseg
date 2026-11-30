/** Lógica pura de la lista y la ficha de usuarios del panel (§6, paso 3). */

export type UserFilter = 'todas' | 'inactivas' | 'admins'

/** Filtro de la lista; cualquier valor que no sea uno de los tres es "todas". */
export function parseUserFilter(raw: unknown): UserFilter {
  return raw === 'inactivas' || raw === 'admins' ? raw : 'todas'
}

export interface CourseProgress {
  totalLabs: number
  completedLabs: number
  stuckAt: { step: number; title: string } | null
  certifiedAt: string | null
}

/** Avance en un curso: cuántos labs aprobó y en cuál se quedó (el primero sin aprobar, si no tiene certificado). */
export function courseProgress(labs: { step: number; title: string; completed: boolean }[], certifiedAt: string | null): CourseProgress {
  const ordered = [...labs].sort((a, b) => a.step - b.step)
  const pending = certifiedAt ? undefined : ordered.find(l => !l.completed)
  return {
    totalLabs: ordered.length,
    completedLabs: ordered.filter(l => l.completed).length,
    stuckAt: pending ? { step: pending.step, title: pending.title } : null,
    certifiedAt,
  }
}
