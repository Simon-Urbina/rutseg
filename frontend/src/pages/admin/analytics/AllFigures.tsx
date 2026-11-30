import { forwardRef, useEffect, useState } from 'react'
import { adminApi, type AdminAnalytics, type AnalyticsRange, type OverviewPeriod, type Reading } from '../../../lib/adminApi'
import { STUDIES, INTERESTS, LEVELS } from '../../../lib/survey'
import { TimeSeriesAreaChart, CategoryBarChart, RankedHorizontalBarChart, chartPalette } from '../AdminAnalyticsCharts'

const RANGE: Record<OverviewPeriod, AnalyticsRange> = { semana: '7d', mes: '1m', todo: '5y' }
const PERIOD_TEXT: Record<OverviewPeriod, string> = { semana: 'en los últimos 7 días', mes: 'en los últimos 30 días', todo: 'en los últimos 5 años' }
type Datum = { bucket: string; [key: string]: number | string }
type Row = Record<string, string | number>
const sum = (xs: object[], key: string) => xs.reduce<number>((s, x) => s + Number((x as Record<string, unknown>)[key] ?? 0), 0)

function Retention({ data, readings }: { data: AdminAnalytics['retention']; readings: Reading[] }) {
  const d1 = readings.find(r => r.id === 'retention-d1')
  const { withStreak, withoutStreak } = data.streakEffect
  return (
    <figure className="adm-card p-5 sm:p-6 m-0 md:col-span-2">
      <figcaption className="mb-4">
        <span className="adm-display block text-[1.05rem] font-semibold" style={{ color: 'var(--adm-text)' }}>Quién vuelve a practicar después de registrarse</span>
        <span className="block text-[0.875rem] mt-1" style={{ color: 'var(--adm-muted)' }}>
          {d1 ? `${d1.title}. ${d1.what}` : 'Cuenta a todas las personas que ya cumplieron cada ventana, en hora de Colombia.'}
        </span>
      </figcaption>
      <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 m-0">
        {data.windows.map(w => (
          <div key={w.key}>
            <dt className="text-[0.875rem]" style={{ color: 'var(--adm-muted)' }}>{w.label}: {w.detail}</dt>
            <dd className="m-0 adm-display text-[1.6rem] font-extrabold" style={{ color: 'var(--adm-text)' }}>
              {w.eligible > 0 ? `${w.ratePercent.toLocaleString('es-CO')} %` : '—'}
            </dd>
            <dd className="m-0 text-[0.8125rem]" style={{ color: 'var(--adm-muted)' }}>{w.retained} de {w.eligible} personas</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 mb-0 text-[0.875rem]" style={{ color: 'var(--adm-muted)' }}>
        Al mes siguen practicando {withStreak.retained} de {withStreak.eligible} de quienes hicieron racha su primera semana,
        y {withoutStreak.retained} de {withoutStreak.eligible} del resto.
      </p>
    </figure>
  )
}

function Survey({ data }: { data: NonNullable<AdminAnalytics['survey']> }) {
  const answered = data.studies.reduce((s, r) => s + r.count, 0)
  const groups = [
    { title: '¿Qué estudias?', options: STUDIES, rows: data.studies },
    { title: '¿Qué te interesa más?', options: INTERESTS, rows: data.interest },
    { title: '¿Cuánto sabes?', options: LEVELS, rows: data.level },
  ]
  return (
    <figure className="adm-card p-5 sm:p-6 m-0 md:col-span-2">
      <figcaption className="mb-4">
        <span className="adm-display block text-[1.05rem] font-semibold" style={{ color: 'var(--adm-text)' }}>Test de perfil al registrarse</span>
        <span className="block text-[0.875rem] mt-1" style={{ color: 'var(--adm-muted)' }}>
          {answered} {answered === 1 ? 'persona lo respondió' : 'personas lo respondieron'} y {data.skipped} lo saltaron. Solo conteos, sin nombres.
        </span>
      </figcaption>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {groups.map(g => {
          const total = g.rows.reduce((s, r) => s + r.count, 0)
          return (
            <div key={g.title}>
              <p className="m-0 mb-2 font-semibold text-[0.9rem]" style={{ color: 'var(--adm-text)' }}>{g.title}</p>
              {g.options.map(o => {
                const n = g.rows.find(r => r.value === o.id)?.count ?? 0
                const pct = total > 0 ? Math.round((n / total) * 100) : 0
                return (
                  <div key={o.id} className="mb-2">
                    <div className="flex justify-between gap-2 text-[0.8125rem]" style={{ color: 'var(--adm-text)' }}>
                      <span>{o.label}</span><span className="tabular-nums whitespace-nowrap">{n} ({pct}&nbsp;%)</span>
                    </div>
                    <div className="h-1.5 rounded-full mt-1" style={{ background: 'var(--adm-line)' }} aria-hidden="true">
                      <div className="h-1.5 rounded-full" style={{ width: `${pct}%`, background: 'var(--adm-cyan)' }} />
                    </div>
                  </div>
                )
              })}
            </div>
          )
        })}
      </div>
    </figure>
  )
}

/** "Ver todas las cifras": las gráficas de siempre, cada una con una frase que dice qué muestra. Carga al abrirse. */
const AllFigures = forwardRef<HTMLDetailsElement, { isDark: boolean; period: OverviewPeriod; readings: Reading[] }>(
  function AllFigures({ isDark, period, readings }, ref) {
    const [open, setOpen] = useState(false)
    const [result, setResult] = useState<{ period: OverviewPeriod; data?: AdminAnalytics; error?: string } | null>(null)
    const data = result?.period === period ? result.data ?? null : null
    const error = result?.period === period ? result.error ?? '' : ''
    const pal = chartPalette(isDark)
    const bucketUnit: 'day' | 'month' = period === 'todo' ? 'month' : 'day'

    useEffect(() => {
      if (!open) return
      let alive = true
      adminApi.getAnalytics(RANGE[period])
        .then(d => { if (alive) setResult({ period, data: d }) })
        .catch(e => { if (alive) setResult({ period, error: (e as Error).message }) })
      return () => { alive = false }
    }, [open, period])

    const when = PERIOD_TEXT[period]
    const top = (rows: Row[], key: string) => [...rows].sort((a, b) => Number(b[key]) - Number(a[key]))[0]
    const quizTop = data ? [...data.quizScoreDistribution].sort((a, b) => b.count - a.count)[0] : undefined

    return (
      <details id="todas-las-cifras" ref={ref} className="mt-14 adm-details" onToggle={e => setOpen((e.target as HTMLDetailsElement).open)}>
        <summary className="cursor-pointer adm-display text-[1.25rem] font-extrabold py-2" style={{ color: 'var(--adm-text)' }}>
          Ver todas las cifras
        </summary>
        {error && <p role="alert" style={{ color: 'var(--adm-bad)' }}>{error}</p>}
        {!data && !error && open && <p style={{ color: 'var(--adm-muted)' }}>Cargando las cifras…</p>}
        {data && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-4">
            <TimeSeriesAreaChart isDark={isDark} title="Registros de personas nuevas" reading={`${sum(data.timeSeries.newUsers, 'count')} registros ${when}.`}
              data={data.timeSeries.newUsers as unknown as Datum[]} dataKey="count" color={pal.azul} bucketUnit={bucketUnit} />
            <TimeSeriesAreaChart isDark={isDark} title="Labs aprobados" reading={`${sum(data.timeSeries.labsCompleted, 'count')} labs aprobados ${when}.`}
              data={data.timeSeries.labsCompleted as unknown as Datum[]} dataKey="count" color={pal.verde} bucketUnit={bucketUnit} />
            <TimeSeriesAreaChart isDark={isDark} title="Puntos ganados" reading={`${sum(data.timeSeries.pointsAwarded, 'points').toLocaleString('es-CO')} puntos ${when}, por labs aprobados.`}
              data={data.timeSeries.pointsAwarded as unknown as Datum[]} dataKey="points" color={pal.naranja} bucketUnit={bucketUnit} />
            <TimeSeriesAreaChart isDark={isDark} title="Comentarios en el foro" reading={`${sum(data.timeSeries.forumComments, 'count')} comentarios ${when}.`}
              data={data.timeSeries.forumComments as unknown as Datum[]} dataKey="count" color={pal.purpura} bucketUnit={bucketUnit} />
            {data.retention && <Retention data={data.retention} readings={readings} />}
            {data.survey && <Survey data={data.survey} />}
            <RankedHorizontalBarChart isDark={isDark} title="Inscritos por curso"
              reading={data.enrollmentsByCourse.length ? `El que más tiene es ${top(data.enrollmentsByCourse as unknown as Row[], 'enrollments').title} (${top(data.enrollmentsByCourse as unknown as Row[], 'enrollments').enrollments}).` : 'Nadie se ha inscrito todavía.'}
              data={data.enrollmentsByCourse as unknown as Row[]} xKey="title" yKey="enrollments" color={pal.azul} />
            <RankedHorizontalBarChart isDark={isDark} title="Terminación por curso"
              reading="Qué parte de los inscritos de cada curso ya lo terminó."
              data={data.completionRateByCourse as unknown as Row[]} xKey="title" yKey="ratePercent" color={pal.naranja} valueFormatter={v => `${v}%`} />
            <CategoryBarChart isDark={isDark} title="Notas de los quiz"
              reading={quizTop && quizTop.count > 0 ? `La nota más común es ${quizTop.scorePercent} %. Se aprueba con 60 %.` : 'Todavía no hay quiz enviados.'}
              data={data.quizScoreDistribution.map(q => ({ scorePercent: `${q.scorePercent}%`, count: q.count }))} xKey="scorePercent" yKey="count" defaultColor={pal.azul} />
          </div>
        )}
      </details>
    )
  })

export default AllFigures
