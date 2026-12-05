import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { api } from '../lib/api'
import ProfileEditModal from '../components/ProfileEditModal'
import DailyGoalCard from '../components/DailyGoalCard'
import DailyChallengeCard from '../components/DailyChallengeCard'
import { courseState, newLabsSinceCertificate, newLabsText, type CatalogCourse } from './student/catalog'
import { ProgressBar, StateIcon, StudentShell } from './student/ui'
import { plural } from './student/labels'

interface FullProfile {
  id: string
  username: string
  email: string
  bio: string | null
  profileImage?: string | null
  points: number
  rank: number | null
  completedLabs: number
  role: 'user' | 'admin'
  createdAt: string
  hasPassword: boolean
  linkedProviders: string[]
}

/** Respuesta de GET /api/users/me/next-lab. */
interface NextLab {
  courseSlug: string
  courseTitle: string
  moduleSlug: string
  moduleTitle: string
  modulePosition: number
  labSlug: string
  labTitle: string
  estimatedMinutes: number
  status: 'in_progress' | 'not_started'
  done: number
  total: number
}

/**
 * Panel: lo de todos los días. Con qué lab sigues, la racha y la meta, el reto del día y tus
 * cursos. El catálogo vive en /cursos.
 */
export default function DashboardPage() {
  const { user } = useAuth()
  const [profile, setProfile] = useState<FullProfile | null>(null)
  const [editOpen, setEditOpen] = useState(false)
  const [courses, setCourses] = useState<CatalogCourse[] | null>(null)
  const [coursesError, setCoursesError] = useState<string | null>(null)
  // undefined: cargando · null: nada pendiente · 'error': el servidor no tiene el endpoint o falló
  const [next, setNext] = useState<NextLab | null | undefined | 'error'>(undefined)

  useEffect(() => {
    let alive = true
    api.get<FullProfile>('/api/users/me').then(p => { if (alive) setProfile(p) }).catch(() => {})
    api.get<CatalogCourse[]>('/api/courses').then(c => { if (alive) setCourses(c) }).catch(e => { if (alive) setCoursesError((e as Error).message) })
    api.get<{ nextLab: NextLab | null }>('/api/users/me/next-lab').then(r => { if (alive) setNext(r.nextLab) }).catch(() => { if (alive) setNext('error') })
    return () => { alive = false }
  }, [])

  const mine = (courses ?? []).filter(c => c.isEnrolled)

  return (
    <StudentShell>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="st-h1">Hola, {profile?.username ?? user?.username}</h1>
          {profile && (
            <ul className="st-facts" aria-label="Tu avance">
              <li><b>{profile.completedLabs.toLocaleString('es-CO')}</b> {profile.completedLabs === 1 ? 'lab aprobado' : 'labs aprobados'}</li>
              <li><b>{profile.points.toLocaleString('es-CO')}</b> puntos</li>
              {profile.rank && <li>Puesto <b>{profile.rank}</b> en el ranking</li>}
            </ul>
          )}
        </div>
        <button type="button" onClick={() => setEditOpen(true)} disabled={!profile} className="btn-ghost-light st-btn-sm">Editar perfil</button>
      </div>

      <div className="mt-8">
        <NextStep next={next} courses={courses} />
      </div>

      <div className="grid gap-x-12 gap-y-10 mt-12 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] items-start">
        <DailyGoalCard />
        <DailyChallengeCard />
      </div>

      <section className="st-section" aria-labelledby="tus-cursos">
        <div className="st-section-head">
          <h2 id="tus-cursos" className="st-h2">Tus cursos</h2>
          <Link to="/cursos" className="st-link">Ver todos los cursos</Link>
        </div>
        {coursesError && <p className="st-note" data-tone="warn" role="alert">No se pudieron cargar tus cursos. {coursesError}</p>}
        {courses && mine.length === 0 && (
          <p className="st-empty">Todavía no te inscribes en ningún curso. <Link to="/cursos" className="st-link">Mira la ruta y elige por dónde empezar</Link>.</p>
        )}
        {mine.length > 0 && (
          <ul className="st-rows">
            {mine.map(c => {
              const st = courseState(c)
              const done = c.completedLabsCount ?? 0
              const newLabs = newLabsSinceCertificate(c)
              return (
                <li key={c.id}>
                  <div className="st-row">
                    <StateIcon state={st === 'done' ? 'completed' : st === 'doing' ? 'in_progress' : 'available'} label={st === 'done' ? (newLabs ? 'Con certificado; hay labs nuevos' : 'Terminado') : st === 'doing' ? 'Vas avanzando' : 'Sin empezar'} />
                    <div className="min-w-0">
                      <Link to={`/courses/${c.slug}`} className="st-row-title st-link">{c.title}</Link>
                      <div className="flex items-center gap-3 mt-2 max-w-sm">
                        <ProgressBar done={done} total={c.labCount} label={`Avance en ${c.title}`} />
                        <span className="text-[0.85rem] whitespace-nowrap st-muted">{done} de {c.labCount}</span>
                      </div>
                    </div>
                    <div className="st-row-side">
                      {st === 'done' && newLabs > 0 ? (
                        <Link to={`/courses/${c.slug}`} className="btn-ghost-light st-btn-sm" aria-label={`Ver ${newLabsText(newLabs)} en ${c.title}; tu certificado se conserva`}>
                          {newLabsText(newLabs)}
                        </Link>
                      ) : st === 'done' ? <span>Terminado</span> : (
                        <Link to={`/courses/${c.slug}`} className="btn-ghost-light st-btn-sm" aria-label={`${st === 'doing' ? 'Seguir' : 'Empezar'} ${c.title}`}>
                          {st === 'doing' ? 'Seguir' : 'Empezar'}
                        </Link>
                      )}
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
        {!courses && !coursesError && <p className="st-empty" role="status">Cargando tus cursos…</p>}
      </section>

      {profile && (
        <ProfileEditModal open={editOpen} onClose={() => setEditOpen(false)} initialProfile={profile} onUpdated={p => setProfile(p)} />
      )}
    </StudentShell>
  )
}

/** "Sigue donde ibas": el lab con el que sigues, o qué hacer si no hay ninguno pendiente. */
function NextStep({ next, courses }: { next: NextLab | null | undefined | 'error'; courses: CatalogCourse[] | null }) {
  if (next === undefined) return <div className="st-panel" aria-busy="true"><p className="st-muted m-0">Buscando tu siguiente lab…</p></div>

  if (next && next !== 'error') {
    const path = `/courses/${next.courseSlug}/${next.moduleSlug}/${next.labSlug}`
    return (
      <section className="st-panel" aria-labelledby="sigue-h">
        <p className="st-kicker">{next.status === 'in_progress' ? 'Sigue donde ibas' : 'Tu siguiente lab'}</p>
        <h2 id="sigue-h" className="st-h2">{next.labTitle}</h2>
        <p className="st-muted mt-2 mb-0">
          <Link to={`/courses/${next.courseSlug}`} className="st-link">{next.courseTitle}</Link>, módulo {next.modulePosition}: {next.moduleTitle}
        </p>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-4 mt-5">
          <Link to={path} className="btn-neon">{next.status === 'in_progress' ? 'Seguir con el lab' : 'Empezar el lab'}</Link>
          <div className="flex items-center gap-3 min-w-[12rem] flex-1 max-w-sm">
            <ProgressBar done={next.done} total={next.total} label={`Avance en ${next.courseTitle}`} />
            <span className="text-[0.9rem] whitespace-nowrap st-muted">{next.done} de {next.total} labs</span>
          </div>
          <span className="text-[0.9rem] st-muted">Unos {next.estimatedMinutes} min</span>
        </div>
      </section>
    )
  }

  // Sin endpoint (backend viejo) o sin nada pendiente: se decide con la lista de cursos
  const mine = (courses ?? []).filter(c => c.isEnrolled)
  const open = mine.find(c => courseState(c) !== 'done')
  if (open) {
    return (
      <section className="st-panel" aria-labelledby="sigue-h">
        <p className="st-kicker">Sigue donde ibas</p>
        <h2 id="sigue-h" className="st-h2">{open.title}</h2>
        <p className="st-muted mt-2 mb-5">{plural(open.completedLabsCount ?? 0, 'lab aprobado', 'labs aprobados')} de {open.labCount}.</p>
        <Link to={`/courses/${open.slug}`} className="btn-neon">Ir al curso</Link>
      </section>
    )
  }
  const finishedAll = mine.length > 0
  return (
    <section className="st-panel" aria-labelledby="sigue-h">
      <p className="st-kicker">{finishedAll ? 'Terminaste tus cursos' : 'Empieza tu ruta'}</p>
      <h2 id="sigue-h" className="st-h2">{finishedAll ? 'Elige el siguiente tramo de la ruta' : 'Tu ruta empieza en el campamento base'}</h2>
      <p className="st-muted mt-2 mb-5">
        {finishedAll ? 'Tienes todos tus cursos aprobados. En la ruta ves qué sigue.' : 'Fundamentos de Ciberseguridad y Ética y legislación son el punto de partida.'}
      </p>
      <Link to="/cursos" className="btn-neon">Ver los cursos</Link>
    </section>
  )
}
