import { useCallback, useEffect, useState } from 'react'
import { api } from '../../lib/api'
import type { CatalogCourse } from './catalog'
import type { OutlineLab, OutlineModule } from './outline'

export interface CourseModuleRow extends OutlineModule {
  id: string
  description: string | null
  labs: (OutlineLab & { id: string; position: number })[]
}

interface ModuleApi { id: string; slug: string; title: string; description: string | null; position: number }

/**
 * Un curso con sus módulos y labs (con el avance de quien mira). Lo usan la página del curso y el
 * índice del lab. `reload` vuelve a pedirlo (p. ej. al inscribirse o al aprobar un lab).
 */
export function useCourseOutline(slug: string | undefined) {
  const [course, setCourse] = useState<CatalogCourse | null>(null)
  const [modules, setModules] = useState<CourseModuleRow[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    if (!slug) return
    let alive = true
    Promise.all([api.get<CatalogCourse>(`/api/courses/${slug}`), api.get<ModuleApi[]>(`/api/courses/${slug}/modules`)])
      .then(async ([c, mods]) => {
        const labs = await Promise.all(mods.map(m =>
          api.get<CourseModuleRow['labs']>(`/api/courses/${slug}/modules/${m.slug}/labs`).catch(() => [] as CourseModuleRow['labs'])))
        if (!alive) return
        setCourse(c)
        setModules(mods
          .map((m, i) => ({ ...m, labs: [...labs[i]].sort((a, b) => a.position - b.position) }))
          .sort((a, b) => a.position - b.position))
        setError(null)
      })
      .catch(e => { if (alive) setError((e as Error).message) })
    return () => { alive = false }
  }, [slug, version])

  const reload = useCallback(() => setVersion(v => v + 1), [])
  return { course, modules, error, reload }
}
