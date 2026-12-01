/**
 * Heatmap de actividad del último año (como el de GitHub): una columna por semana,
 * de lunes a domingo, con el XP de cada día en hora de Colombia.
 * Los niveles siguen las metas diarias (20 / 50 / 100 XP). El color no es lo único que
 * informa: cada día tiene su texto al pasar el mouse y el resumen va escrito debajo.
 */
interface Props {
  today: string // YYYY-MM-DD
  days: { day: string; xp: number }[]
  isDark: boolean
}

const WEEKS = 53
const CELL = 10
const GAP = 3
const LEVELS = [
  { min: 100, label: '100 XP o más' },
  { min: 50, label: '50 a 99 XP' },
  { min: 20, label: '20 a 49 XP' },
  { min: 1, label: '1 a 19 XP' },
]
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

const parse = (s: string) => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d))
}
const iso = (d: Date) => d.toISOString().slice(0, 10)
const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86_400_000)
const fmt = (d: Date) => `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`

function level(xp: number): number {
  if (xp <= 0) return 0
  return 4 - LEVELS.findIndex(l => xp >= l.min)
}

export default function ActivityHeatmap({ today, days, isDark }: Props) {
  const xpByDay = new Map(days.map(d => [d.day, d.xp]))
  const end = parse(today)
  const mondayOffset = (end.getUTCDay() + 6) % 7 // 0 = lunes
  const start = addDays(end, -mondayOffset - (WEEKS - 1) * 7)

  const palette = isDark
    ? ['rgba(123,159,232,0.10)', '#0E4A7A', '#1678B0', '#22A6D9', '#5FD3F5']
    : ['rgba(26,63,150,0.08)', '#B9D4F5', '#6FA6E6', '#2D6FD0', '#123E9C']
  const textMuted = isDark ? '#7B9FE8' : '#3A5AB8'

  const weeks: { date: Date; xp: number; future: boolean }[][] = []
  for (let w = 0; w < WEEKS; w++) {
    const col = []
    for (let d = 0; d < 7; d++) {
      const date = addDays(start, w * 7 + d)
      col.push({ date, xp: xpByDay.get(iso(date)) ?? 0, future: date > end })
    }
    weeks.push(col)
  }

  // Etiqueta de mes sobre la primera semana que empieza en ese mes
  const monthLabels = weeks.map((col, i) => {
    const m = col[0].date.getUTCMonth()
    return i === 0 || m !== weeks[i - 1][0].date.getUTCMonth() ? MONTHS[m] : ''
  })
  // El mes de la primera columna se omite si el siguiente empieza muy cerca (no se enciman)
  if (monthLabels.slice(1, 3).some(Boolean)) monthLabels[0] = ''

  const activeDays = days.filter(d => parse(d.day) >= start).length
  const totalXp = days.filter(d => parse(d.day) >= start).reduce((s, d) => s + d.xp, 0)
  const summary = activeDays === 0
    ? 'Sin práctica en el último año.'
    : `${activeDays} ${activeDays === 1 ? 'día' : 'días'} con práctica y ${totalXp.toLocaleString('es-CO')} XP en el último año.`

  const LEFT = 24
  const TOP = 16
  const step = CELL + GAP
  const width = LEFT + WEEKS * step
  const height = TOP + 7 * step
  return (
    <div className="space-y-3">
      {/* En pantallas angostas se desplaza de lado; rtl solo para que arranque en la semana actual */}
      <div className="overflow-x-auto pb-1 rounded focus-visible:outline-2 focus-visible:outline-offset-2" style={{ direction: 'rtl' }} tabIndex={0} role="region" aria-label="Actividad del último año (se desplaza de lado)">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          width="100%"
          style={{ direction: 'ltr', minWidth: 560, display: 'block' }}
          role="img"
          aria-label={`Actividad del último año: ${summary}`}
        >
          <g fontFamily="'JetBrains Mono', monospace" fontSize={9} fill={textMuted} aria-hidden="true">
            {monthLabels.map((m, i) => m && <text key={i} x={LEFT + i * step} y={TOP - 6}>{m}</text>)}
            {['L', 'X', 'V', 'D'].map((d, i) => (
              <text key={d} x={0} y={TOP + i * 2 * step + CELL - 1}>{d}</text>
            ))}
          </g>
          {weeks.map((col, w) =>
            col.map(({ date, xp, future }, d) =>
              future ? null : (
                <rect
                  key={iso(date)}
                  x={LEFT + w * step}
                  y={TOP + d * step}
                  width={CELL}
                  height={CELL}
                  rx={2}
                  fill={palette[level(xp)]}
                >
                  <title>{`${fmt(date)}: ${xp > 0 ? `${xp} XP` : 'sin práctica'}`}</title>
                </rect>
              ),
            ),
          )}
        </svg>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-[0.6875rem]" style={{ color: textMuted }}>
        <span>{summary}</span>
        <span className="flex items-center gap-1 font-mono text-[0.625rem]">
          Menos
          {palette.map((c, i) => (
            <span
              key={i}
              title={i === 0 ? 'Sin práctica' : LEVELS[4 - i].label}
              style={{ width: CELL, height: CELL, borderRadius: 2, background: c, display: 'inline-block' }}
            />
          ))}
          Más
        </span>
      </div>
    </div>
  )
}
