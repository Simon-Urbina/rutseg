import { useEffect, useRef, useState } from 'react'
import '@fontsource/bricolage-grotesque/600.css'
import '@fontsource/bricolage-grotesque/800.css'
import '../../styles/admin.css'
import Header from '../../components/Header'
import { useTheme } from '../../context/ThemeContext'
import { adminApi, type AnalyticsOverview, type OverviewPeriod } from '../../lib/adminApi'
import { Breadcrumb } from './AdminCourseDetailPage'
import Briefing from './analytics/Briefing'
import QuestionTiles from './analytics/QuestionTiles'
import RouteProfile from './analytics/RouteProfile'
import CourseDetail from './analytics/CourseDetail'
import AllFigures from './analytics/AllFigures'
import UchiAnalyst from './analytics/UchiAnalyst'
import { shortCourseTitle } from './analytics/courseTitle'

const PERIODS: { value: OverviewPeriod; label: string }[] = [
  { value: 'semana', label: 'Esta semana' },
  { value: 'mes', label: 'Este mes' },
  { value: 'todo', label: 'Todo' },
]

/**
 * Estadísticas que se explican (§6): el parte de la semana, las cuatro preguntas, La Ruta de cada
 * curso y todas las cifras, cada cosa con su lectura. Página libre: solo gráficas, cifras y el chat
 * van en tarjeta.
 */
export default function AdminAnalyticsPage() {
  const { theme } = useTheme()
  const isDark = theme === 'dark'
  const [period, setPeriod] = useState<OverviewPeriod>('semana')
  // El último parte que llegó se queda en pantalla mientras carga el del periodo nuevo
  const [result, setResult] = useState<{ period: OverviewPeriod; attempt: number; data: AnalyticsOverview | null; error: string } | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [chosenCourse, setChosenCourse] = useState<string | null>(null)
  const figuresRef = useRef<HTMLDetailsElement>(null)

  useEffect(() => {
    let alive = true
    adminApi.getAnalyticsOverview(period)
      .then(d => { if (alive) setResult({ period, attempt, data: d, error: '' }) })
      .catch(e => { if (alive) setResult(prev => ({ period, attempt, data: prev?.data ?? null, error: (e as Error).message })) })
    return () => { alive = false }
  }, [period, attempt])

  const data = result?.data ?? null
  const loading = result?.period !== period || result.attempt !== attempt
  const error = loading ? '' : result?.error ?? ''
  // El curso elegido, si sigue en la lista; si no, el primero (el backend los ordena de peor a mejor)
  const courseId = data?.courses.some(c => c.courseId === chosenCourse) ? chosenCourse : data?.courses[0]?.courseId ?? null

  // #ruta (de la página de abandono vieja) baja a La Ruta la primera vez que carga; no al cambiar de periodo
  const jumpedToRoute = useRef(false)
  useEffect(() => {
    if (!data || jumpedToRoute.current) return
    jumpedToRoute.current = true
    if (window.location.hash === '#ruta') document.getElementById('ruta')?.scrollIntoView()
  }, [data])

  const openFigures = () => {
    const el = figuresRef.current
    if (!el) return
    el.open = true
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  const course = data?.courses.find(c => c.courseId === courseId) ?? null

  return (
    <div className="adm-page">
      <Header />
      <main id="contenido" tabIndex={-1} className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-14">
        <Breadcrumb isDark={isDark} items={[{ label: 'Panel', to: '/admin' }, { label: 'Estadísticas' }]} />

        <div className="flex items-end justify-between flex-wrap gap-4 mt-6 mb-8">
          <h1 className="adm-display text-[clamp(1.9rem,3.5vw,2.6rem)] font-extrabold m-0" style={{ color: 'var(--adm-text)' }}>Estadísticas</h1>
          <div role="group" aria-label="Periodo" className="flex gap-2 flex-wrap">
            {PERIODS.map(p => (
              <button key={p.value} type="button" className="adm-chip" aria-pressed={p.value === period} onClick={() => setPeriod(p.value)}>{p.label}</button>
            ))}
          </div>
        </div>

        {error && (
          <div role="alert" className="mb-6">
            <p className="m-0" style={{ color: 'var(--adm-bad)' }}>{error}</p>
            <button type="button" className="adm-chip mt-3" onClick={() => setAttempt(a => a + 1)}>Intentar de nuevo</button>
          </div>
        )}
        {loading && !data && <p style={{ color: 'var(--adm-muted)' }}>Preparando el parte…</p>}

        {data && (
          <div style={{ opacity: loading ? 0.6 : 1 }} aria-busy={loading}>
            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] gap-10 items-start">
              <Briefing overview={data} />
              <UchiAnalyst period={period} readings={data.readings} />
            </div>

            <QuestionTiles tiles={data.tiles} onOpenDetail={openFigures} />

            <section id="ruta" aria-labelledby="ruta-titulo" className="mt-14 scroll-mt-24">
              <div className="flex items-end justify-between flex-wrap gap-4">
                <h2 id="ruta-titulo" className="adm-display text-[clamp(1.5rem,3vw,2.1rem)] font-extrabold m-0" style={{ color: 'var(--adm-text)' }}>
                  {course ? `Así suben en ${shortCourseTitle(course.title)}` : 'La Ruta de cada curso'}
                </h2>
              </div>
              <div role="group" aria-label="Curso" className="flex gap-2 flex-wrap mt-4">
                {data.courses.map(c => (
                  <button key={c.courseId} type="button" className="adm-chip" aria-pressed={c.courseId === courseId} onClick={() => setChosenCourse(c.courseId)}>
                    {shortCourseTitle(c.title)}
                  </button>
                ))}
              </div>
              <p className="mt-4 mb-4 max-w-[70ch]" style={{ color: 'var(--adm-muted)' }}>
                Cada punto es una persona que se inscribió. Suben de lab en lab hacia la cima, que es el certificado. Donde el grupo se adelgaza, alguien se quedó. En amarillo, quienes todavía no aprueban el lab donde están.
              </p>
              {course && (
                <>
                  <figure className="adm-card overflow-hidden m-0">
                    <RouteProfile key={course.courseId} course={course} />
                    {course.enrolled === 0 && (
                      <figcaption className="px-5 py-3 text-[0.9rem]" style={{ color: 'var(--adm-muted)' }}>
                        Nadie ha empezado este curso todavía. Cuando alguien entre a su primer lab, aparecerá aquí.
                      </figcaption>
                    )}
                  </figure>
                  <CourseDetail key={course.courseId} courseId={course.courseId} readings={data.readings} />
                </>
              )}
            </section>

            <AllFigures ref={figuresRef} isDark={isDark} period={period} readings={data.readings} />
          </div>
        )}
      </main>
    </div>
  )
}
