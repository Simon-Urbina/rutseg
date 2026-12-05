import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import RouteMountain from '../components/RouteMountain'
import EnrollConfirmModal from '../components/EnrollConfirmModal'
import { ROUTE_COURSES } from './landing/content'
import { courseState, filterCatalog, groupCatalog, newLabsSinceCertificate, newLabsText, type CatalogCourse, type CourseState, type Difficulty } from './student/catalog'
import { Crumbs, ProgressBar, StateIcon, StudentShell } from './student/ui'
import { LEVEL, plural } from './student/labels'

const STATE_ICON: Record<CourseState, { icon: 'completed' | 'in_progress' | 'available'; text: string }> = {
  done: { icon: 'completed', text: 'Terminado' },
  doing: { icon: 'in_progress', text: 'Vas avanzando' },
  enrolled: { icon: 'available', text: 'Inscrito, sin empezar' },
  new: { icon: 'available', text: 'Sin inscribirte' },
}

const LEVELS: (Difficulty | null)[] = [null, 'principiante', 'intermedio', 'avanzado']

/** /cursos: todos los cursos sobre la montaña de la ruta, con tu avance, y en lista para inscribirse. */
export default function CatalogPage() {
  const [courses, setCourses] = useState<CatalogCourse[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [level, setLevel] = useState<Difficulty | null>(null)
  const [enrolling, setEnrolling] = useState<CatalogCourse | null>(null)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let alive = true
    api.get<CatalogCourse[]>('/api/courses')
      .then(c => { if (alive) { setCourses(c); setError(null) } })
      .catch(e => { if (alive) setError((e as Error).message) })
    return () => { alive = false }
  }, [version])

  const bySlug = useMemo(() => new Map((courses ?? []).map(c => [c.slug, c])), [courses])
  const groups = useMemo(() => groupCatalog(filterCatalog(courses ?? [], query, level)), [courses, query, level])
  const enrolled = (courses ?? []).filter(c => c.isEnrolled).length
  const filtering = query.trim() !== '' || level !== null

  return (
    <StudentShell>
      <Crumbs items={[{ label: 'Panel', to: '/dashboard' }, { label: 'Cursos' }]} />
      <h1 className="st-h1">Cursos</h1>
      <p className="st-lead">
        {courses
          ? `${plural(courses.length, 'curso', 'cursos')} en una ruta de la base a la cima. ${enrolled > 0 ? `Estás inscrito en ${enrolled}.` : 'Empieza por el campamento base.'}`
          : 'Una ruta de la base a la cima.'}
      </p>

      {error && (
        <div className="st-note mt-6" data-tone="warn" role="alert">
          No se pudieron cargar los cursos. {error}{' '}
          <button type="button" className="st-text-btn" onClick={() => setVersion(v => v + 1)}>Intentar de nuevo</button>
        </div>
      )}

      {courses && (
        <>
          <div className="mt-8">
            <RouteMountain
              internal
              href={c => `/courses/${c.slug}`}
              state={c => { const course = bySlug.get(c.slug); return course ? courseState(course) : undefined }}
              label={c => {
                const course = bySlug.get(c.slug)
                const st = course ? STATE_ICON[courseState(course)].text : ''
                const own = course?.isEnrolled ? `, ${course.completedLabsCount ?? 0} de ${course.labCount} labs` : ''
                return `${c.slug.startsWith('owasp') ? `OWASP ${c.short}: ` : ''}${c.name}. ${st}${own}`
              }}
              titleId="ruta-cursos"
              title={`La ruta de los ${ROUTE_COURSES.length} cursos con tu avance`}
            />
            <ul className="st-legend is-map" aria-hidden="true">
              <li><i className="is-done" />Terminado</li>
              <li><i className="is-doing" />Vas avanzando</li>
              <li><i className="is-enrolled" />Inscrito</li>
              <li><i />Sin inscribirte</li>
            </ul>
          </div>

          <div className="st-tools">
            <label className="sr-only" htmlFor="buscar-cursos">Buscar cursos</label>
            <input id="buscar-cursos" className="st-search" type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Buscar por tema: inyección, redes, contraseñas…" />
            <div className="st-chips" role="group" aria-label="Nivel">
              {LEVELS.map(l => (
                <button key={l ?? 'todos'} type="button" className="st-chip" aria-pressed={level === l} onClick={() => setLevel(l)}>
                  {l ? LEVEL[l] : 'Todos'}
                </button>
              ))}
            </div>
          </div>

          <p className="sr-only" role="status">{filtering ? plural(groups.reduce((n, g) => n + g.courses.length, 0), 'curso encontrado', 'cursos encontrados') : ''}</p>

          {groups.length === 0 && (
            <p className="st-empty">
              Ningún curso coincide{query.trim() ? ` con «${query.trim()}»` : ''}{level ? ` en nivel ${LEVEL[level].toLowerCase()}` : ''}.{' '}
              <button type="button" className="st-text-btn" onClick={() => { setQuery(''); setLevel(null) }}>Ver todos</button>
            </p>
          )}

          {groups.map(g => (
            <section key={g.id} className="st-section" aria-labelledby={`tramo-${g.id}`}>
              <div className="st-section-head"><h2 id={`tramo-${g.id}`} className="st-h2">{g.title}</h2></div>
              <ul className="st-rows">
                {g.courses.map(c => <CourseRow key={c.id} course={c} onEnroll={() => setEnrolling(c)} />)}
              </ul>
            </section>
          ))}
        </>
      )}

      {!courses && !error && <p className="st-empty" role="status">Cargando cursos…</p>}

      <EnrollConfirmModal
        course={enrolling}
        onClose={() => setEnrolling(null)}
        onEnrolled={c => {
          setEnrolling(null)
          setCourses(prev => prev?.map(x => x.id === c.id ? { ...x, isEnrolled: true } : x) ?? prev)
        }}
      />
    </StudentShell>
  )
}

function CourseRow({ course, onEnroll }: { course: CatalogCourse; onEnroll: () => void }) {
  const st = courseState(course)
  const done = course.completedLabsCount ?? 0
  const newLabs = newLabsSinceCertificate(course)
  return (
    <li>
      <div className="st-row">
        <StateIcon state={STATE_ICON[st].icon} label={STATE_ICON[st].text} />
        <div className="min-w-0">
          <Link to={`/courses/${course.slug}`} className="st-row-title st-link">{course.title}</Link>
          <span className="st-row-meta">
            {LEVEL[course.difficulty]} · {plural(course.labCount, 'lab', 'labs')} · {plural(course.totalPoints, 'punto', 'puntos')}
            {course.standardReference?.startsWith('OWASP') ? ` · ${course.standardReference.replace(/^OWASP /, '').replace(/ · A\d+$/, '')}` : ''}
          </span>
          {course.isEnrolled && course.labCount > 0 && (
            <div className="flex items-center gap-3 mt-2 max-w-sm">
              <ProgressBar done={done} total={course.labCount} label={`Avance en ${course.title}`} />
              <span className="text-[0.85rem] whitespace-nowrap st-muted">{done} de {course.labCount}</span>
            </div>
          )}
        </div>
        <div className="st-row-side">
          {st === 'new' && <button type="button" className="btn-ghost-light st-btn-sm" onClick={onEnroll} aria-label={`Inscribirme en ${course.title}`}>Inscribirme</button>}
          {(st === 'enrolled' || st === 'doing') && (
            <Link to={`/courses/${course.slug}`} className="btn-neon st-btn-sm" aria-label={`${st === 'doing' ? 'Seguir' : 'Empezar'} ${course.title}`}>
              {st === 'doing' ? 'Seguir' : 'Empezar'}
            </Link>
          )}
          {st === 'done' && newLabs > 0 && (
            <Link to={`/courses/${course.slug}`} className="btn-ghost-light st-btn-sm" aria-label={`Ver ${newLabsText(newLabs)} en ${course.title}; tu certificado se conserva`}>
              {newLabsText(newLabs)}
            </Link>
          )}
          {st === 'done' && newLabs === 0 && <span>Terminado</span>}
        </div>
      </div>
    </li>
  )
}
