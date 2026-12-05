// Catálogo de /cursos: estado de cada curso y su lugar en la ruta (de la base a la cima).
import { ROUTE } from '../landing/content.ts'

export type Difficulty = 'principiante' | 'intermedio' | 'avanzado'

/** Un curso como lo devuelve GET /api/courses. */
export interface CatalogCourse {
  id: string
  slug: string
  title: string
  description: string | null
  difficulty: Difficulty
  moduleCount: number
  labCount: number
  totalPoints: number
  isEnrolled: boolean
  completedLabsCount?: number
  standardReference?: string | null
  hasCertificate?: boolean
}

/** new: sin inscribir · enrolled: inscrito sin labs aprobados · doing: con avance · done: terminado. */
export type CourseState = 'new' | 'enrolled' | 'doing' | 'done'

export function courseState(c: CatalogCourse): CourseState {
  if (!c.isEnrolled) return 'new'
  const done = c.completedLabsCount ?? 0
  if (c.hasCertificate || (c.labCount > 0 && done >= c.labCount)) return 'done'
  return done > 0 ? 'doing' : 'enrolled'
}

/** Labs que se agregaron al curso después de sacar el certificado (el certificado se conserva). */
export function newLabsSinceCertificate(c: CatalogCourse): number {
  if (!c.isEnrolled || !c.hasCertificate) return 0
  return Math.max(0, c.labCount - (c.completedLabsCount ?? 0))
}

/** Texto del botón para ir a esos labs nuevos: "1 lab nuevo" / "3 labs nuevos". */
export function newLabsText(n: number): string {
  return n === 1 ? '1 lab nuevo' : `${n} labs nuevos`
}

export interface CatalogGroup {
  id: 'base' | 'owasp' | 'cima' | 'mas'
  title: string
  courses: CatalogCourse[]
}

/**
 * Agrupa los cursos por tramo de la ruta, en el orden de la ruta. Los que no están en la ruta
 * (un curso recién publicado que todavía no tiene estación) van al final en "Más cursos".
 */
export function groupCatalog(courses: CatalogCourse[]): CatalogGroup[] {
  const bySlug = new Map(courses.map(c => [c.slug, c]))
  const known = new Set<string>()
  const groups: CatalogGroup[] = ROUTE.map(leg => ({
    id: leg.id,
    title: leg.title,
    courses: leg.courses.flatMap(rc => {
      known.add(rc.slug)
      const c = bySlug.get(rc.slug)
      return c ? [c] : []
    }),
  }))
  groups.push({ id: 'mas', title: 'Más cursos', courses: courses.filter(c => !known.has(c.slug)) })
  return groups.filter(g => g.courses.length > 0)
}

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** Busca en el título y la descripción sin importar tildes ni mayúsculas; `level` null = todos. */
export function filterCatalog(courses: CatalogCourse[], query: string, level: Difficulty | null): CatalogCourse[] {
  const q = fold(query.trim())
  return courses.filter(c =>
    (!level || c.difficulty === level) &&
    (!q || fold(c.title).includes(q) || fold(c.description ?? '').includes(q)))
}
