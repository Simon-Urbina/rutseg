import { useEffect, useRef, useState } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts'
import { useTheme } from '../../context/ThemeContext'
import { prefersReducedMotion } from '../../lib/a11y'
import { adminApi, type FunnelSummary, type FunnelCourseDetail } from '../../lib/adminApi'
import { ErrorBanner } from './AdminFormControls'
import { PageShell, Breadcrumb } from './AdminCourseDetailPage'
import {
  ChartCard, ChartTextures, tooltipStyle, chartPalette,
  AXIS_COLOR_DARK, AXIS_COLOR_LIGHT, GRID_COLOR_DARK, GRID_COLOR_LIGHT,
} from './AdminAnalyticsCharts'

// Colores fijos por serie (las tres primeras de chartPalette, que se distinguen con los tres tipos
// de daltonismo); la 2.ª y 3.ª serie además llevan textura, y la tabla de abajo tiene los números.
function seriesFills(isDark: boolean) {
  const p = chartPalette(isDark)
  return {
    textures: [
      { id: 'tx-completed', color: p.naranja, angle: 45 as const },
      { id: 'tx-inactive', color: p.naranja, angle: 45 as const },
      { id: 'tx-abandoned', color: p.verde, angle: 135 as const },
    ],
    started: p.azul,
    completed: 'url(#tx-completed)',
    stuckActive: p.azul,
    stuckInactive: 'url(#tx-inactive)',
    stuckAbandoned: 'url(#tx-abandoned)',
  }
}

function pct(part: number, total: number): string {
  return total > 0 ? `${Math.round((part / total) * 100)}%` : '—'
}

function useColors(isDark: boolean) {
  return {
    text: isDark ? '#C8D5EE' : '#0A1545',
    muted: isDark ? '#8AA6EA' : '#2451C8',
    label: isDark ? '#7B9FE8' : '#1A3F96',
    surface: isDark ? '#0C1940' : '#f8faff', // separador de 2px entre barras/segmentos
    axis: isDark ? AXIS_COLOR_DARK : AXIS_COLOR_LIGHT,
    grid: isDark ? GRID_COLOR_DARK : GRID_COLOR_LIGHT,
    rowBorder: isDark ? 'rgba(26,63,150,0.25)' : 'rgba(26,63,150,0.14)',
    rowActive: isDark ? 'rgba(37,150,190,0.12)' : 'rgba(37,150,190,0.08)',
  }
}

function KpiTile({ isDark, label, value, hint }: { isDark: boolean; label: string; value: string | number; hint?: string }) {
  const c = useColors(isDark)
  return (
    <div
      className="hud-panel px-5 py-4"
      style={{
        background: isDark ? 'rgba(13,27,70,0.85)' : '#f8faff',
        '--hud-border': isDark ? 'rgba(26,63,150,0.30)' : 'rgba(26,63,150,0.22)',
      } as React.CSSProperties}
    >
      <p className="font-mono text-[0.625rem] tracking-[0.14em] uppercase mb-1" style={{ color: c.muted }}>{label}</p>
      <p className="font-display" style={{ fontSize: '1.6rem', color: c.text }}>
        {typeof value === 'number' ? value.toLocaleString('es-CO') : value}
      </p>
      {hint && <p className="text-[0.6875rem] mt-1" style={{ color: c.muted }}>{hint}</p>}
    </div>
  )
}

function SectionTitle({ isDark, children }: { isDark: boolean; children: React.ReactNode }) {
  return (
    <h2 className="font-mono text-[0.6875rem] tracking-[0.18em] uppercase mb-4 mt-12" style={{ color: isDark ? '#7290DC' : '#1A3F96' }}>
      {children}
    </h2>
  )
}

function Table({ isDark, head, children }: { isDark: boolean; head: string[]; children: React.ReactNode }) {
  const c = useColors(isDark)
  return (
    <div className="hud-panel hud-static overflow-x-auto" style={{
      background: isDark ? 'rgba(13,27,70,0.85)' : '#f8faff',
      '--hud-border': isDark ? 'rgba(26,63,150,0.30)' : 'rgba(26,63,150,0.22)',
    } as React.CSSProperties}>
      <table className="w-full text-[0.8125rem]" style={{ color: c.text }}>
        <thead>
          <tr>
            {head.map((h, i) => (
              <th key={h} className={`font-mono text-[0.625rem] tracking-[0.12em] uppercase px-4 py-3 ${i === 0 ? 'text-left' : 'text-right'}`}
                style={{ color: c.label, borderBottom: `1px solid ${c.rowBorder}` }}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  )
}

export default function AdminFunnelPage() {
  const { theme } = useTheme()
  const isDark = theme === 'dark'
  const c = useColors(isDark)
  const SERIES = seriesFills(isDark)

  const [summary, setSummary] = useState<FunnelSummary | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [detail, setDetail] = useState<FunnelCourseDetail | null>(null)
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [error, setError] = useState('')
  const requestSeq = useRef(0)

  useEffect(() => {
    adminApi.getFunnelSummary()
      .then(res => {
        setSummary(res)
        const first = res.courses.find(x => x.participants > 0) ?? res.courses[0]
        if (first) setSelectedId(first.courseId)
      })
      .catch(err => setError(err.message))
  }, [])

  useEffect(() => {
    if (!selectedId) return
    const seq = ++requestSeq.current
    setLoadingDetail(true)
    adminApi.getFunnelCourse(selectedId)
      .then(res => { if (seq === requestSeq.current) setDetail(res) })
      .catch(err => { if (seq === requestSeq.current) setError(err.message) })
      .finally(() => { if (seq === requestSeq.current) setLoadingDetail(false) })
  }, [selectedId])

  const t = summary?.totals
  const days = summary?.inactiveAfterDays ?? 7
  const chartData = detail?.labs.map(l => ({ ...l, label: `L${l.step}` })) ?? []
  const labTitleByLabel = new Map(chartData.map(d => [d.label, `L${d.step} · ${d.title}`]))

  return (
    <PageShell isDark={isDark}>
      <Breadcrumb isDark={isDark} items={[{ label: 'Panel', to: '/admin' }, { label: 'Estadísticas', to: '/admin/analytics' }, { label: 'Abandono' }]} />

      <h1 className="font-display mt-6 mb-2" style={{ fontSize: 'clamp(1.8rem, 3vw, 2.4rem)', color: c.text }}>
        ¿Dónde abandonan los estudiantes?
      </h1>
      <p className="text-[0.875rem] mb-8 max-w-3xl" style={{ color: c.muted, lineHeight: 1.6 }}>
        Cada estudiante queda en un estado por curso: <strong>completó</strong> (certificado o 100 %), <strong>activo</strong>,{' '}
        <strong>inactivo</strong> (inscrito, sin actividad en {days} días) o <strong>abandonó</strong> (ya no está inscrito).
        "Se quedó en" es el primer laboratorio que no ha completado.
      </p>

      {error && <div className="mb-6"><ErrorBanner message={error} isDark={isDark} /></div>}
      {!summary && !error && <p className="text-[0.875rem]" style={{ color: c.muted }}>Cargando…</p>}

      {summary && t && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <KpiTile isDark={isDark} label="Participantes" value={t.participants} hint="inscripciones por curso" />
            <KpiTile isDark={isDark} label="Completaron" value={t.completed} hint={pct(t.completed, t.participants)} />
            <KpiTile isDark={isDark} label="Activos" value={t.active} hint={pct(t.active, t.participants)} />
            <KpiTile isDark={isDark} label="Inactivos" value={t.inactive} hint={pct(t.inactive, t.participants)} />
            <KpiTile isDark={isDark} label="Abandonaron" value={t.abandoned} hint={pct(t.abandoned, t.participants)} />
          </div>

          <SectionTitle isDark={isDark}>// por curso · elige uno para ver el detalle</SectionTitle>
          <Table isDark={isDark} head={['Curso', 'Participantes', 'Completaron', 'Activos', 'Inactivos', 'Abandonaron', 'Se quedan más en']}>
            {summary.courses.map(row => {
              const selected = row.courseId === selectedId
              return (
                <tr key={row.courseId} style={{ background: selected ? c.rowActive : undefined, borderBottom: `1px solid ${c.rowBorder}` }}>
                  <td className="px-4 py-2.5">
                    <button
                      type="button"
                      onClick={() => setSelectedId(row.courseId)}
                      className="text-left underline-offset-4 hover:underline"
                      style={{ color: c.text, fontWeight: selected ? 600 : 400 }}
                      aria-pressed={selected}
                    >
                      {row.title}
                    </button>
                  </td>
                  <td className="px-4 py-2.5 text-right">{row.participants}</td>
                  <td className="px-4 py-2.5 text-right">{row.completed} <span style={{ color: c.muted }}>({pct(row.completed, row.participants)})</span></td>
                  <td className="px-4 py-2.5 text-right">{row.active}</td>
                  <td className="px-4 py-2.5 text-right">{row.inactive}</td>
                  <td className="px-4 py-2.5 text-right">{row.abandoned}</td>
                  <td className="px-4 py-2.5 text-right" style={{ color: row.worstStep ? c.text : c.muted }}>
                    {row.worstStep ? `L${row.worstStep} · ${row.worstLabTitle} (${row.worstStepCount})` : '—'}
                  </td>
                </tr>
              )
            })}
          </Table>
        </>
      )}

      {detail && (
        <div style={{ opacity: loadingDetail ? 0.6 : 1 }} className="transition-opacity">
          <SectionTitle isDark={isDark}>// {detail.course.title}</SectionTitle>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <ChartCard isDark={isDark} title="Embudo: cuántos llegan a cada lab">
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={chartData} margin={{ top: 4, right: 8, left: -16, bottom: 0 }} barGap={2}>
                  <CartesianGrid strokeDasharray="3 3" stroke={c.grid} vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: c.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: c.axis, fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip {...tooltipStyle(isDark)} labelFormatter={(l) => labTitleByLabel.get(String(l)) ?? String(l)} />
                  <Legend
                    itemSorter={null}
                    wrapperStyle={{ fontSize: 12 }}
                    formatter={(value) => <span style={{ color: c.text }}>{value}</span>}
                  />
                  <ChartTextures isDark={isDark} colors={SERIES.textures.slice(0, 1)} />
                  <Bar isAnimationActive={!prefersReducedMotion()} dataKey="started" name="Empezaron" fill={SERIES.started} radius={[4, 4, 0, 0]} />
                  <Bar isAnimationActive={!prefersReducedMotion()} dataKey="completed" name="Completaron" fill={SERIES.completed} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard isDark={isDark} title="Dónde se quedaron (primer lab sin completar)">
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={chartData} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={c.grid} vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: c.axis, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: c.axis, fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip {...tooltipStyle(isDark)} labelFormatter={(l) => labTitleByLabel.get(String(l)) ?? String(l)} />
                  <Legend
                    itemSorter={null}
                    wrapperStyle={{ fontSize: 12 }}
                    formatter={(value) => <span style={{ color: c.text }}>{value}</span>}
                  />
                  <ChartTextures isDark={isDark} colors={SERIES.textures.slice(1)} />
                  <Bar isAnimationActive={!prefersReducedMotion()} dataKey="stuckActive" name="Activos" stackId="s" fill={SERIES.stuckActive} stroke={c.surface} strokeWidth={2} />
                  <Bar isAnimationActive={!prefersReducedMotion()} dataKey="stuckInactive" name="Inactivos" stackId="s" fill={SERIES.stuckInactive} stroke={c.surface} strokeWidth={2} />
                  <Bar isAnimationActive={!prefersReducedMotion()} dataKey="stuckAbandoned" name="Abandonaron" stackId="s" fill={SERIES.stuckAbandoned} stroke={c.surface} strokeWidth={2} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>

          <SectionTitle isDark={isDark}>// laboratorio por laboratorio</SectionTitle>
          <Table isDark={isDark} head={['Laboratorio', 'Empezaron', 'Completaron', 'Conversión', 'Intentos prom.', 'Mejor nota prom.', 'Se quedaron aquí']}>
            {detail.labs.map(l => {
              const stuck = l.stuckActive + l.stuckInactive + l.stuckAbandoned
              return (
                <tr key={l.laboratoryId} style={{ borderBottom: `1px solid ${c.rowBorder}` }}>
                  <td className="px-4 py-2.5">
                    <span className="font-mono text-[0.6875rem] mr-2" style={{ color: c.muted }}>L{l.step}</span>
                    {l.title}
                    <span className="block text-[0.6875rem]" style={{ color: c.muted }}>{l.moduleTitle}</span>
                  </td>
                  <td className="px-4 py-2.5 text-right">{l.started}</td>
                  <td className="px-4 py-2.5 text-right">{l.completed}</td>
                  <td className="px-4 py-2.5 text-right">{pct(l.completed, l.started)}</td>
                  <td className="px-4 py-2.5 text-right">{l.avgAttempts ?? '—'}</td>
                  <td className="px-4 py-2.5 text-right">{l.avgBestScore != null ? `${l.avgBestScore}%` : '—'}</td>
                  <td className="px-4 py-2.5 text-right" title={`${l.stuckActive} activos · ${l.stuckInactive} inactivos · ${l.stuckAbandoned} abandonaron`}>
                    {stuck}{stuck > 0 && <span style={{ color: c.muted }}> ({l.stuckActive}/{l.stuckInactive}/{l.stuckAbandoned})</span>}
                  </td>
                </tr>
              )
            })}
          </Table>
          <p className="text-[0.6875rem] mt-2" style={{ color: c.muted }}>
            "Se quedaron aquí" = activos / inactivos / abandonaron. Las aperturas de labs se registran desde nov. 2026;
            antes, "empezaron" se calcula con envíos de quiz y uso de la terminal.
          </p>

          <SectionTitle isDark={isDark}>// preguntas que más fallan</SectionTitle>
          {detail.questions.length === 0 ? (
            <p className="text-[0.8125rem]" style={{ color: c.muted }}>Todavía no hay respuestas incorrectas en este curso.</p>
          ) : (
            <Table isDark={isDark} head={['Pregunta', 'Lab', 'Respuestas', 'Incorrectas', '% error']}>
              {detail.questions.map(q => (
                <tr key={q.questionId} style={{ borderBottom: `1px solid ${c.rowBorder}` }}>
                  <td className="px-4 py-2.5 max-w-md">
                    <span className="font-mono text-[0.6875rem] mr-2" style={{ color: c.muted }}>
                      P{q.questionOrder}{q.questionType === 'activity_response' ? ' · terminal' : ''}
                    </span>
                    {q.questionText}
                  </td>
                  <td className="px-4 py-2.5 text-right whitespace-nowrap" title={q.labTitle}>L{q.step}</td>
                  <td className="px-4 py-2.5 text-right">{q.answers}</td>
                  <td className="px-4 py-2.5 text-right">{q.incorrect}</td>
                  <td className="px-4 py-2.5 text-right font-semibold">{q.errorPercent}%</td>
                </tr>
              ))}
            </Table>
          )}

          <SectionTitle isDark={isDark}>// actividades de terminal</SectionTitle>
          {detail.activities.length === 0 ? (
            <p className="text-[0.8125rem]" style={{ color: c.muted }}>Este curso no tiene actividades de terminal.</p>
          ) : (
            <Table isDark={isDark} head={['Actividad', 'Lab', 'Lo intentaron', 'Lo lograron', 'Éxito', 'Acciones / usuario']}>
              {detail.activities.map(a => (
                <tr key={a.activityId} style={{ borderBottom: `1px solid ${c.rowBorder}` }}>
                  <td className="px-4 py-2.5">{a.title}</td>
                  <td className="px-4 py-2.5 text-right" title={a.labTitle}>L{a.step}</td>
                  <td className="px-4 py-2.5 text-right">{a.usersTried}</td>
                  <td className="px-4 py-2.5 text-right">{a.usersSucceeded}</td>
                  <td className="px-4 py-2.5 text-right">{pct(a.usersSucceeded, a.usersTried)}</td>
                  <td className="px-4 py-2.5 text-right">{a.avgActionsPerUser}</td>
                </tr>
              ))}
            </Table>
          )}
        </div>
      )}
    </PageShell>
  )
}
