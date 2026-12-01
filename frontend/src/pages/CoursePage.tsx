import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { NETWORK_ERROR, friendlyError } from '../lib/api'
import EnrollConfirmModal from '../components/EnrollConfirmModal'
import AbandonCourseModal from '../components/AbandonCourseModal'
import { courseState } from './student/catalog'
import { labState, nextLab } from './student/outline'
import { useCourseOutline, type CourseModuleRow } from './student/useCourseOutline'
import { Crumbs, ProgressBar, StateIcon, StudentShell } from './student/ui'
import { LEVEL, plural } from './student/labels'

const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'

/** Un curso: de qué trata, tu avance y sus módulos con los labs en filas. */
export default function CoursePage() {
  const { slug } = useParams<{ slug: string }>()
  const navigate = useNavigate()
  const { course, modules, error, reload } = useCourseOutline(slug)
  const [enrollOpen, setEnrollOpen] = useState(false)
  const [abandonOpen, setAbandonOpen] = useState(false)

  if (error) {
    return (
      <StudentShell>
        <Crumbs items={[{ label: 'Cursos', to: '/cursos' }, { label: 'Curso' }]} />
        <h1 className="st-h1">No se pudo abrir el curso</h1>
        <p className="st-note" data-tone="warn" role="alert">{error}</p>
        <p className="mt-6"><Link to="/cursos" className="btn-ghost-light">Volver a los cursos</Link></p>
      </StudentShell>
    )
  }
  if (!course || !modules) {
    return <StudentShell><p className="st-empty" role="status">Cargando el curso…</p></StudentShell>
  }

  const enrolled = course.isEnrolled
  const st = courseState(course)
  const done = course.completedLabsCount ?? 0
  const next = enrolled ? nextLab(modules) : null
  const version = course.standardReference?.startsWith('OWASP') ? course.standardReference.replace(/ · A\d+$/, '') : null

  return (
    <StudentShell>
      <Crumbs items={[{ label: 'Cursos', to: '/cursos' }, { label: course.title }]} />
      <h1 className="st-h1">{course.title}</h1>
      <ul className="st-facts" aria-label="Datos del curso">
        <li>{LEVEL[course.difficulty]}</li>
        <li>{plural(modules.length, 'módulo', 'módulos')}</li>
        <li>{plural(course.labCount, 'lab', 'labs')}</li>
        <li>{plural(course.totalPoints, 'punto', 'puntos')}</li>
        {version && <li>Basado en el {version}</li>}
      </ul>
      {course.description && <p className="st-lead mt-5">{course.description}</p>}

      <div className="mt-8">
        {!enrolled && (
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <button type="button" className="btn-neon" onClick={() => setEnrollOpen(true)}>Inscribirme en el curso</button>
            <span className="st-muted">Es gratis. Al inscribirte se abren sus labs.</span>
          </div>
        )}
        {enrolled && st !== 'done' && (
          <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
            {next && (
              <Link to={`/courses/${course.slug}/${next.moduleSlug}/${next.slug}`} className="btn-neon">
                {done > 0 ? 'Seguir' : 'Empezar'} con «{next.title}»
              </Link>
            )}
            <div className="flex items-center gap-3 min-w-[12rem] flex-1 max-w-sm">
              <ProgressBar done={done} total={course.labCount} label={`Tu avance en ${course.title}`} />
              <span className="whitespace-nowrap st-muted">{done} de {course.labCount} labs</span>
            </div>
          </div>
        )}
        {enrolled && st === 'done' && <Certificate slug={course.slug} />}
      </div>

      {modules.length === 0 && <p className="st-empty mt-10">Este curso todavía no tiene módulos publicados.</p>}

      {modules.map(m => <ModuleBlock key={m.id} module={m} courseSlug={course.slug} enrolled={enrolled} nextSlug={next?.slug} />)}

      {enrolled && (
        <p className="mt-14">
          <button type="button" className="st-text-btn" onClick={() => setAbandonOpen(true)}>Dejar este curso</button>
        </p>
      )}

      <EnrollConfirmModal course={enrollOpen ? course : null} onClose={() => setEnrollOpen(false)} onEnrolled={() => { setEnrollOpen(false); reload() }} />
      <AbandonCourseModal course={abandonOpen ? course : null} onClose={() => setAbandonOpen(false)} onAbandoned={() => { setAbandonOpen(false); navigate('/cursos') }} />
    </StudentShell>
  )
}

function ModuleBlock({ module: m, courseSlug, enrolled, nextSlug }: { module: CourseModuleRow; courseSlug: string; enrolled: boolean; nextSlug?: string }) {
  const done = m.labs.filter(l => l.progress?.status === 'completed').length
  const headId = `modulo-${m.position}`
  return (
    <section className="st-section" aria-labelledby={headId}>
      <div className="st-section-head">
        <h2 id={headId} className="st-h2">Módulo {m.position}. {m.title}</h2>
        {enrolled && m.labs.length > 0 && <span className="st-muted">{done} de {m.labs.length}{done === m.labs.length ? ', completo' : ''}</span>}
      </div>
      {m.description && <p className="st-muted mt-0 mb-4 max-w-[46rem]">{m.description}</p>}
      {m.labs.length === 0 ? <p className="st-empty">Este módulo todavía no tiene labs publicados.</p> : (
        <ol className="st-rows">
          {m.labs.map((l, i) => {
            const state = labState(l, enrolled)
            const isNext = enrolled && l.slug === nextSlug
            const meta = `${l.estimatedMinutes} min · ${plural(l.points, 'punto', 'puntos')}`
            const side = state === 'completed'
              ? `Mejor nota: ${Math.round(l.progress?.bestScorePercent ?? 0)} %`
              : isNext ? (state === 'in_progress' ? 'Sigue aquí' : 'Empieza aquí') : ''
            const body = (
              <>
                <StateIcon state={state} />
                <span className="min-w-0">
                  <span className="st-row-title">{i + 1}. {l.title}</span>
                  <span className="st-row-meta">{meta}</span>
                </span>
                <span className={`st-row-side${isNext ? ' font-semibold' : ''}`} style={isNext ? { color: 'var(--ex-cyan)' } : undefined}>{side}</span>
              </>
            )
            return (
              <li key={l.id}>
                {enrolled
                  ? <Link to={`/courses/${courseSlug}/${m.slug}/${l.slug}`} className="st-row" aria-current={isNext ? 'step' : undefined}>{body}</Link>
                  : <div className="st-row">{body}</div>}
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}

/** Curso terminado: descargar el certificado en PDF. */
function Certificate({ slug }: { slug: string }) {
  const { token, user } = useAuth()
  const { addToast } = useToast()
  const [downloading, setDownloading] = useState(false)

  const download = async () => {
    if (downloading) return
    setDownloading(true)
    try {
      const res = await fetch(`${BASE_URL}/api/courses/${slug}/certificate`, { headers: { Authorization: `Bearer ${token}` } })
        .catch(() => { throw new Error(NETWORK_ERROR) })
      if (!res.ok) {
        const data = await res.json().catch(() => null)
        throw new Error(friendlyError(res.status, data?.error ?? 'No se pudo generar el certificado. Inténtalo de nuevo en un momento.', true))
      }
      const url = URL.createObjectURL(await res.blob())
      const a = document.createElement('a')
      a.href = url
      a.download = `rutseg-${slug}.pdf`
      a.click()
      URL.revokeObjectURL(url)
    } catch (e) {
      addToast((e as Error).message, 'error')
    } finally {
      setDownloading(false)
    }
  }

  return (
    <div className="st-panel">
      <p className="st-kicker">Curso terminado</p>
      <p className="m-0 text-[1.05rem]">Aprobaste todos los labs. Tu certificado tiene un código que cualquiera puede verificar.</p>
      <button type="button" onClick={download} disabled={downloading} className="btn-gold mt-5 disabled:opacity-60 disabled:cursor-wait">
        {downloading ? 'Generando…' : 'Descargar certificado'}
      </button>
      <p className="st-muted text-[0.9rem] mt-3 mb-0">
        Pon tu nombre completo real en tu perfil para que salga en el certificado.
        {user && <> ¿Lo quieres en LinkedIn? <Link to={`/u/${user.username}`} className="st-link">Añádelo desde tu perfil público</Link>.</>}
      </p>
    </div>
  )
}
