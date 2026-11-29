import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTheme } from '../../context/ThemeContext'
import { adminApi, type AdminAnalytics, type AnalyticsRange, type AnalyticsRetention, type AnalyticsSurvey } from '../../lib/adminApi'
import { STUDIES, INTERESTS, LEVELS } from '../../lib/survey'
import { ErrorBanner } from './AdminFormControls'
import { PageShell, Breadcrumb } from './AdminCourseDetailPage'
import { TimeSeriesAreaChart, CategoryBarChart, RankedHorizontalBarChart, VALIDATED_CHART_PALETTE } from './AdminAnalyticsCharts'

// Los tipos `Analytics*` de adminApi.ts son `interface`s sin índice de firma, mientras
// que los props `data` de los componentes de gráfica exigen un índice de firma
// (`[key: string]: number | string`) para poder indexar por `dataKey`/`xKey`/`yKey`
// dinámicos. Estructuralmente los datos ya cumplen la forma requerida en runtime —
// estos helpers solo relajan el tipo estático en el límite página↔gráfica, sin tocar
// ninguno de los dos archivos de origen.
type BucketDatum = { bucket: string; [key: string]: number | string }
type CategoryDatum = Record<string, string | number>

function asBucketData<T extends { bucket: string }>(arr: T[]): BucketDatum[] {
  return arr as unknown as BucketDatum[]
}

function asCategoryData<T extends object>(arr: T[]): CategoryDatum[] {
  return arr as unknown as CategoryDatum[]
}

const RANGE_OPTIONS: { value: AnalyticsRange; label: string }[] = [
  { value: '7d', label: '7 días' },
  { value: '1m', label: '1 mes' },
  { value: '1y', label: '1 año' },
  { value: '5y', label: '5 años' },
]

const DIFFICULTY_COLORS: Record<string, string> = {
  principiante: VALIDATED_CHART_PALETTE.cian,
  intermedio: VALIDATED_CHART_PALETTE.oro,
  avanzado: VALIDATED_CHART_PALETTE.azul,
}

const AUTH_METHOD_COLORS: Record<string, string> = {
  password: VALIDATED_CHART_PALETTE.grisAzulado,
  google: VALIDATED_CHART_PALETTE.cian,
  microsoft: VALIDATED_CHART_PALETTE.morado,
}

function KpiTile({ isDark, label, value }: { isDark: boolean; label: string; value: number }) {
  return (
    <div
      className="hud-panel px-5 py-4"
      style={{
        background: isDark ? 'rgba(13,27,70,0.85)' : '#f8faff',
        '--hud-border': isDark ? 'rgba(26,63,150,0.30)' : 'rgba(26,63,150,0.22)',
      } as React.CSSProperties}
    >
      <p className="font-mono text-[0.625rem] tracking-[0.14em] uppercase mb-1" style={{ color: isDark ? '#8AA6EA' : '#2451C8' }}>
        {label}
      </p>
      <p className="font-display" style={{ fontSize: '1.6rem', color: isDark ? '#C8D5EE' : '#0A1545' }}>
        {value.toLocaleString('es-CO')}
      </p>
    </div>
  )
}

function RetentionSection({ isDark, data }: { isDark: boolean; data: AnalyticsRetention }) {
  const muted = isDark ? '#8AA6EA' : '#2451C8'
  const main = isDark ? '#C8D5EE' : '#0A1545'
  const panel = {
    background: isDark ? 'rgba(13,27,70,0.85)' : '#f8faff',
    '--hud-border': isDark ? 'rgba(26,63,150,0.30)' : 'rgba(26,63,150,0.22)',
  } as React.CSSProperties
  const { withStreak, withoutStreak } = data.streakEffect
  const bars = [
    { label: 'Con racha en su primera semana', ...withStreak, color: VALIDATED_CHART_PALETTE.cian },
    { label: 'Sin racha', ...withoutStreak, color: VALIDATED_CHART_PALETTE.grisAzulado },
  ]
  return (
    <section className="mb-12">
      <h2 className="font-mono text-[0.6875rem] tracking-[0.18em] uppercase mb-2" style={{ color: isDark ? '#7290DC' : '#1A3F96' }}>
        // retención
      </h2>
      <p className="text-[0.8125rem] mb-6" style={{ color: muted }}>
        Quién vuelve a practicar (cualquier día con XP) después de registrarse, en hora de Colombia. Solo cuenta quien ya cumplió la ventana completa; con pocos usuarios, cada persona mueve mucho el porcentaje.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        {data.windows.map(w => (
          <div key={w.key} className="hud-panel px-5 py-4" style={panel}>
            <p className="font-mono text-[0.625rem] tracking-[0.14em] uppercase mb-1" style={{ color: muted }}>{w.label} · {w.detail}</p>
            <p className="font-display" style={{ fontSize: '1.6rem', color: main }}>{w.eligible > 0 ? `${w.ratePercent.toLocaleString('es-CO')} %` : '—'}</p>
            <p className="text-[0.75rem]" style={{ color: muted }}>{w.retained} de {w.eligible} usuarios</p>
          </div>
        ))}
      </div>
      <div className="hud-panel px-5 py-4" style={panel}>
        <p className="font-mono text-[0.625rem] tracking-[0.14em] uppercase mb-3" style={{ color: muted }}>Efecto de las rachas · D30</p>
        <div className="space-y-3">
          {bars.map(b => (
            <div key={b.label}>
              <div className="flex justify-between text-[0.8125rem] mb-1" style={{ color: main }}>
                <span>{b.label}</span>
                <span>{b.eligible > 0 ? `${b.ratePercent.toLocaleString('es-CO')} %` : '—'} <span style={{ color: muted }}>({b.retained} de {b.eligible})</span></span>
              </div>
              <div className="h-2 rounded-full" style={{ background: isDark ? 'rgba(123,159,232,0.14)' : 'rgba(26,63,150,0.10)' }}>
                <div className="h-2 rounded-full" style={{ width: `${Math.min(100, b.ratePercent)}%`, background: b.color }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function SurveySection({ isDark, data }: { isDark: boolean; data: AnalyticsSurvey }) {
  const muted = isDark ? '#8AA6EA' : '#2451C8'
  const main = isDark ? '#C8D5EE' : '#0A1545'
  const panel = {
    background: isDark ? 'rgba(13,27,70,0.85)' : '#f8faff',
    '--hud-border': isDark ? 'rgba(26,63,150,0.30)' : 'rgba(26,63,150,0.22)',
  } as React.CSSProperties
  const answered = data.studies.reduce((s, r) => s + r.count, 0)
  const groups = [
    { title: '¿Qué estudias?', options: STUDIES, rows: data.studies },
    { title: '¿Qué te interesa más?', options: INTERESTS, rows: data.interest },
    { title: '¿Cuánto sabe?', options: LEVELS, rows: data.level },
  ]
  return (
    <section className="mb-12">
      <h2 className="font-mono text-[0.6875rem] tracking-[0.18em] uppercase mb-2" style={{ color: isDark ? '#7290DC' : '#1A3F96' }}>
        // test de perfil
      </h2>
      <p className="text-[0.8125rem] mb-6" style={{ color: muted }}>
        Lo que respondieron al registrarse: {answered} {answered === 1 ? 'persona' : 'personas'}, {data.skipped} lo saltaron. Solo conteos, sin nombres.
      </p>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {groups.map(g => {
          const total = g.rows.reduce((s, r) => s + r.count, 0)
          return (
            <div key={g.title} className="hud-panel px-5 py-4 space-y-3" style={panel}>
              <p className="font-mono text-[0.625rem] tracking-[0.14em] uppercase" style={{ color: muted }}>{g.title}</p>
              {g.options.map(o => {
                const n = g.rows.find(r => r.value === o.id)?.count ?? 0
                const pct = total > 0 ? Math.round((n / total) * 100) : 0
                return (
                  <div key={o.id}>
                    <div className="flex justify-between gap-2 text-[0.75rem] mb-1" style={{ color: main }}>
                      <span>{o.label}</span><span className="shrink-0 whitespace-nowrap tabular-nums">{n} ({pct}&nbsp;%)</span>
                    </div>
                    <div className="h-1.5 rounded-full" style={{ background: isDark ? 'rgba(123,159,232,0.14)' : 'rgba(26,63,150,0.10)' }}>
                      <div className="h-1.5 rounded-full" style={{ width: `${pct}%`, background: '#2596be' }} />
                    </div>
                  </div>
                )
              })}
            </div>
          )
        })}
      </div>
    </section>
  )
}

export default function AdminAnalyticsPage() {
  const { theme } = useTheme()
  const isDark = theme === 'dark'

  const [range, setRange] = useState<AnalyticsRange>('1m')
  const [data, setData] = useState<AdminAnalytics | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Debe coincidir con la regla de `resolveRange` en AdminAnalyticsService.ts:
  // 7d/1m se agrupan por día, 1y/5y se agrupan por mes.
  const bucketUnit: 'day' | 'month' = range === '1y' || range === '5y' ? 'month' : 'day'

  // Evita que una respuesta de un rango anterior, que llega tarde, sobrescriba
  // los datos de un rango más reciente si el usuario cambia de rango rápido.
  const requestSeq = useRef(0)

  useEffect(() => {
    const seq = ++requestSeq.current
    setLoading(true)
    setError('')
    adminApi.getAnalytics(range)
      .then(res => { if (seq === requestSeq.current) setData(res) })
      .catch(err => { if (seq === requestSeq.current) setError(err.message) })
      .finally(() => { if (seq === requestSeq.current) setLoading(false) })
  }, [range])

  return (
    <PageShell isDark={isDark}>
      <Breadcrumb isDark={isDark} items={[{ label: 'Panel', to: '/admin' }, { label: 'Estadísticas' }]} />

      <div className="flex items-center justify-between flex-wrap gap-4 mt-6 mb-8">
        <h1 className="font-display" style={{ fontSize: 'clamp(1.8rem, 3vw, 2.4rem)', color: isDark ? '#C8D5EE' : '#0A1545' }}>
          Estadísticas de la plataforma
        </h1>
        <Link to="/admin/analytics/abandono" className="btn-ghost-light px-4 py-2 rounded-lg text-[0.8125rem]">
          Ver dónde abandonan →
        </Link>
      </div>

      {error && <div className="mb-6"><ErrorBanner message={error} isDark={isDark} /></div>}

      {loading && !data && (
        <p className="text-[0.875rem]" style={{ color: isDark ? '#8AA6EA' : '#2451C8' }}>Cargando…</p>
      )}

      {data && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
            <KpiTile isDark={isDark} label="Usuarios totales" value={data.kpis.totalUsers} />
            <KpiTile isDark={isDark} label="Nuevos en el rango" value={data.kpis.newUsersInRange} />
            <KpiTile isDark={isDark} label="Puntos otorgados" value={data.kpis.totalPointsAwarded} />
            <KpiTile isDark={isDark} label="Labs completados" value={data.kpis.labsCompletedInRange} />
          </div>

          <div className="flex items-center justify-between flex-wrap gap-4 mb-6">
            <h2 className="font-mono text-[0.6875rem] tracking-[0.18em] uppercase flex items-center gap-2" style={{ color: isDark ? '#7290DC' : '#1A3F96' }}>
              // actividad en el tiempo
              {loading && <span className="normal-case tracking-normal opacity-70">· actualizando…</span>}
            </h2>
            <div className="flex gap-2">
              {RANGE_OPTIONS.map(opt => (
                <button
                  key={opt.value}
                  onClick={() => setRange(opt.value)}
                  className={opt.value === range ? 'btn-neon px-4 py-2 rounded-lg text-[0.8125rem]' : 'btn-ghost-light px-4 py-2 rounded-lg text-[0.8125rem]'}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12 transition-opacity" style={{ opacity: loading ? 0.6 : 1 }}>
            <TimeSeriesAreaChart isDark={isDark} title="Registros de usuarios nuevos" data={asBucketData(data.timeSeries.newUsers)} dataKey="count" color={VALIDATED_CHART_PALETTE.cian} bucketUnit={bucketUnit} />
            <TimeSeriesAreaChart isDark={isDark} title="Laboratorios completados" data={asBucketData(data.timeSeries.labsCompleted)} dataKey="count" color={VALIDATED_CHART_PALETTE.azul} bucketUnit={bucketUnit} />
            <TimeSeriesAreaChart isDark={isDark} title="Puntos otorgados" data={asBucketData(data.timeSeries.pointsAwarded)} dataKey="points" color={VALIDATED_CHART_PALETTE.oro} bucketUnit={bucketUnit} />
            <TimeSeriesAreaChart isDark={isDark} title="Comentarios del foro" data={asBucketData(data.timeSeries.forumComments)} dataKey="count" color={VALIDATED_CHART_PALETTE.morado} bucketUnit={bucketUnit} />
          </div>

          {data.retention && <RetentionSection isDark={isDark} data={data.retention} />}
          {data.survey && <SurveySection isDark={isDark} data={data.survey} />}

          <h2 className="font-mono text-[0.6875rem] tracking-[0.18em] uppercase mb-6" style={{ color: isDark ? '#7290DC' : '#1A3F96' }}>
            // estado actual
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <CategoryBarChart isDark={isDark} title="Distribución de puntos entre usuarios" data={asCategoryData(data.pointsDistribution)} xKey="range" yKey="count" defaultColor={VALIDATED_CHART_PALETTE.cian} />
            <CategoryBarChart isDark={isDark} title="Cursos por dificultad" data={asCategoryData(data.coursesByDifficulty)} xKey="difficulty" yKey="count" colorMap={DIFFICULTY_COLORS} defaultColor={VALIDATED_CHART_PALETTE.cian} />
            <CategoryBarChart isDark={isDark} title="Usuarios inscritos por dificultad" data={asCategoryData(data.enrollmentsByDifficulty)} xKey="difficulty" yKey="count" colorMap={DIFFICULTY_COLORS} defaultColor={VALIDATED_CHART_PALETTE.cian} />
            <CategoryBarChart isDark={isDark} title="Usuarios registrados por método" data={asCategoryData(data.usersByAuthMethod)} xKey="method" yKey="count" colorMap={AUTH_METHOD_COLORS} defaultColor={VALIDATED_CHART_PALETTE.grisAzulado} />
            <CategoryBarChart
              isDark={isDark}
              title="Distribución de puntajes de quiz"
              data={asCategoryData(data.quizScoreDistribution.map(q => ({ scorePercent: `${q.scorePercent}%`, count: q.count })))}
              xKey="scorePercent"
              yKey="count"
              defaultColor={VALIDATED_CHART_PALETTE.cian}
            />
            <RankedHorizontalBarChart isDark={isDark} title="Cursos por matrícula" data={asCategoryData(data.enrollmentsByCourse)} xKey="title" yKey="enrollments" color={VALIDATED_CHART_PALETTE.azul} />
            <RankedHorizontalBarChart
              isDark={isDark}
              title="Tasa de finalización por curso"
              data={asCategoryData(data.completionRateByCourse)}
              xKey="title"
              yKey="ratePercent"
              color={VALIDATED_CHART_PALETTE.oro}
              valueFormatter={v => `${v}%`}
            />
          </div>
        </>
      )}
    </PageShell>
  )
}
