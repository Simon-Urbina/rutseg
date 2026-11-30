import { useCallback, useEffect, useRef, useState } from 'react'
import '@fontsource/bricolage-grotesque/600.css'
import '@fontsource/bricolage-grotesque/800.css'
import '../../styles/admin.css'
import Header from '../../components/Header'
import { api } from '../../lib/api'
import { adminApi, type AnalyticsOverview } from '../../lib/adminApi'
import UrgentList, { type UrgentSource } from './home/UrgentList'
import WeekSummary from './home/WeekSummary'
import AdminNav, { type PlatformStats } from './home/AdminNav'
import type { A11yReportLite, Check, ForumReportLite } from './home/summary'

type Source = UrgentSource | 'parte' | 'cifras'
const LOADING = { status: 'loading' } as const

const FETCH: Record<Source, () => Promise<unknown>> = {
  foro: () => api.get<ForumReportLite[]>('/api/admin/forum/reports'),
  accesibilidad: () => api.get<A11yReportLite[]>('/api/admin/accessibility/reports'),
  parte: () => adminApi.getAnalyticsOverview('semana'),
  cifras: () => api.get<PlatformStats>('/api/stats'),
}

function today(): string {
  const parts = new Intl.DateTimeFormat('es-CO', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Bogota' }).formatToParts(new Date())
  const get = (t: string) => parts.find(p => p.type === t)?.value ?? ''
  const weekday = get('weekday')
  return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)} ${get('day')} de ${get('month')}`
}

/**
 * Inicio del panel (§6, paso 2): lo que hay por atender, lo más importante de la semana y el menú.
 * Cada parte carga por su cuenta: lo urgente aparece apenas llega y el parte cuando esté listo.
 */
export default function AdminDashboardPage() {
  const [forum, setForum] = useState<Check<ForumReportLite[]>>(LOADING)
  const [a11y, setA11y] = useState<Check<A11yReportLite[]>>(LOADING)
  const [overview, setOverview] = useState<Check<AnalyticsOverview>>(LOADING)
  const [stats, setStats] = useState<PlatformStats | null>(null)
  const alive = useRef(true)
  const [now] = useState(() => new Date())

  const load = useCallback((source: Source) => {
    const set = (c: Check<unknown>) => {
      if (!alive.current) return
      if (source === 'foro') setForum(c as Check<ForumReportLite[]>)
      else if (source === 'accesibilidad') setA11y(c as Check<A11yReportLite[]>)
      else if (source === 'parte') setOverview(c as Check<AnalyticsOverview>)
      else if (c.status === 'ok') setStats(c.data as PlatformStats)
    }
    FETCH[source]().then(data => set({ status: 'ok', data }), () => set({ status: 'error' }))
  }, [])

  useEffect(() => {
    alive.current = true
    ;(['foro', 'accesibilidad', 'parte', 'cifras'] as const).forEach(load)
    return () => { alive.current = false }
  }, [load])

  const retry = (source: UrgentSource | 'parte') => {
    if (source === 'foro') setForum(LOADING)
    else if (source === 'accesibilidad') setA11y(LOADING)
    else setOverview(LOADING)
    load(source)
  }

  return (
    <div className="adm-page">
      <Header />
      <main id="contenido" tabIndex={-1} className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-14">
        <p className="m-0" style={{ color: 'var(--adm-muted)' }}>{today()} · Panel de RutSeg</p>
        <UrgentList forum={forum} a11y={a11y} now={now} onRetry={retry} />
        <WeekSummary overview={overview} onRetry={() => retry('parte')} />
        <AdminNav
          stats={stats}
          forumCount={forum.status === 'ok' ? forum.data.length : null}
          a11yCount={a11y.status === 'ok' ? a11y.data.length : null}
        />
      </main>
    </div>
  )
}
