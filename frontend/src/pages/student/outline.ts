// Índice de un curso (módulos y labs con el avance) para la página del curso y el lab.

export interface OutlineLab {
  slug: string
  title: string
  estimatedMinutes: number
  points: number
  progress?: { status: 'not_started' | 'in_progress' | 'completed'; bestScorePercent: number; attemptsCount: number }
}

export interface OutlineModule {
  slug: string
  title: string
  position: number
  labs: OutlineLab[]
}

export type LabState = 'completed' | 'in_progress' | 'available' | 'locked'

export interface LabRef {
  moduleSlug: string
  slug: string
  title: string
}

export function labState(lab: OutlineLab, enrolled: boolean): LabState {
  if (!enrolled) return 'locked'
  if (lab.progress?.status === 'completed') return 'completed'
  if (lab.progress?.status === 'in_progress') return 'in_progress'
  return 'available'
}

const flat = (modules: OutlineModule[]): LabRef[] =>
  modules.flatMap(m => m.labs.map(l => ({ moduleSlug: m.slug, slug: l.slug, title: l.title })))

/** El primer lab sin completar, en orden de módulo y de lab; null si ya están todos. */
export function nextLab(modules: OutlineModule[]): LabRef | null {
  for (const m of modules) {
    const l = m.labs.find(x => x.progress?.status !== 'completed')
    if (l) return { moduleSlug: m.slug, slug: l.slug, title: l.title }
  }
  return null
}

/** Lab anterior y siguiente del actual (cruzando módulos). */
export function neighbours(modules: OutlineModule[], moduleSlug: string, labSlug: string): { prev: LabRef | null; next: LabRef | null } {
  const all = flat(modules)
  const i = all.findIndex(l => l.moduleSlug === moduleSlug && l.slug === labSlug)
  if (i < 0) return { prev: null, next: null }
  return { prev: all[i - 1] ?? null, next: all[i + 1] ?? null }
}
