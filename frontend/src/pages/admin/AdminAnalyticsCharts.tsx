import type { ReactNode } from 'react'
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, LabelList,
} from 'recharts'
import { prefersReducedMotion } from '../../lib/a11y'

/**
 * Paleta categórica de las gráficas (§11, daltonismo): los tonos de Okabe-Ito (azul, naranja,
 * verde, púrpura, ocre), con la luminosidad ajustada por tema para que cada color pase los seis
 * chequeos de la skill `dataviz` (scripts/validate_palette.js) contra el fondo de las tarjetas:
 *
 *   node validate_palette.js "#4AA9DD,#D48E00,#00986D,#CC79A7,#A39600" --mode dark  --surface "#0C1940"
 *   node validate_palette.js "#006BAB,#CA5400,#00885F,#C2709E,#A09300" --mode light --surface "#f8faff"
 *   → ALL CHECKS PASS en los dos (ΔE CVD adyacente ≥ 9,1 en oscuro y ≥ 9,5 en claro; contraste ≥ 3:1).
 *   Los tres primeros también pasan con --pairs all: son los que se usan juntos en una misma gráfica.
 *
 * Reglas: el orden es fijo (el color sigue a la serie, nunca a su posición) y ninguna gráfica
 * depende solo del color: las de varias series llevan leyenda, textura (CHART_TEXTURE) y una
 * tabla con los mismos números; las de barras muestran el valor sobre cada barra.
 */
export type ChartPalette = { azul: string; naranja: string; verde: string; purpura: string; ocre: string }

export function chartPalette(isDark: boolean): ChartPalette {
  return isDark
    ? { azul: '#4AA9DD', naranja: '#D48E00', verde: '#00986D', purpura: '#CC79A7', ocre: '#A39600' }
    : { azul: '#006BAB', naranja: '#CA5400', verde: '#00885F', purpura: '#C2709E', ocre: '#A09300' }
}

/**
 * Texturas para la 2.ª y 3.ª serie (rayas a 45° y a 135°), dibujadas con el color de fondo
 * sobre el de la serie: así se distinguen también en escala de grises, al imprimir o con
 * colores forzados. Se ponen como hijo del gráfico y se usan con fill="url(#id)".
 */
export function ChartTextures({ isDark, colors }: { isDark: boolean; colors: { id: string; color: string; angle: 45 | 135 }[] }) {
  const line = isDark ? 'rgba(6,13,31,0.55)' : 'rgba(255,255,255,0.75)'
  return (
    <defs>
      {colors.map(c => (
        <pattern key={c.id} id={c.id} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform={`rotate(${c.angle})`}>
          <rect width="6" height="6" fill={c.color} />
          <line x1="0" y1="0" x2="0" y2="6" stroke={line} strokeWidth="2" />
        </pattern>
      ))}
    </defs>
  )
}

export const AXIS_COLOR_DARK = '#4A70CC'
export const AXIS_COLOR_LIGHT = '#2451C8'
export const GRID_COLOR_DARK = 'rgba(74,112,204,0.15)'
export const GRID_COLOR_LIGHT = 'rgba(26,63,150,0.12)'

export function tooltipStyle(isDark: boolean) {
  return {
    contentStyle: {
      background: isDark ? '#0D1B46' : '#ffffff',
      border: `1px solid ${isDark ? 'rgba(26,63,150,0.3)' : 'rgba(26,63,150,0.2)'}`,
      borderRadius: 8,
      fontSize: 12,
    },
    labelStyle: { color: isDark ? '#C8D5EE' : '#0A1545' },
  }
}

export function ChartCard({ title, reading, children }: { isDark?: boolean; title: string; reading?: string; children: ReactNode }) {
  return (
    <figure className="adm-card p-5 sm:p-6 m-0">
      <figcaption className="mb-4">
        <span className="adm-display block text-[1.05rem] font-semibold" style={{ color: 'var(--adm-text)' }}>{title}</span>
        {reading && <span className="block text-[0.875rem] mt-1" style={{ color: 'var(--adm-muted)' }}>{reading}</span>}
      </figcaption>
      {children}
    </figure>
  )
}

export function TimeSeriesAreaChart({
  isDark, title, reading, data, dataKey, color, bucketUnit,
}: {
  isDark: boolean
  title: string
  reading?: string
  data: { bucket: string; [key: string]: number | string }[]
  dataKey: string
  color: string
  bucketUnit: 'day' | 'month'
}) {
  const dateFormatOptions: Intl.DateTimeFormatOptions = bucketUnit === 'month'
    ? { month: 'short', year: 'numeric', timeZone: 'UTC' }
    : { day: '2-digit', month: 'short', timeZone: 'UTC' }
  const formatted = data.map(d => ({
    ...d,
    bucket: new Date(d.bucket as string).toLocaleDateString('es-CO', dateFormatOptions),
  }))
  const gradientId = `gradient-${dataKey}-${color.replace('#', '')}`
  return (
    <ChartCard isDark={isDark} title={title} reading={reading}>
      <ResponsiveContainer width="100%" height={220}>
        <AreaChart data={formatted} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={color} stopOpacity={0.4} />
              <stop offset="95%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke={isDark ? GRID_COLOR_DARK : GRID_COLOR_LIGHT} vertical={false} />
          <XAxis dataKey="bucket" tick={{ fill: isDark ? AXIS_COLOR_DARK : AXIS_COLOR_LIGHT, fontSize: 11 }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fill: isDark ? AXIS_COLOR_DARK : AXIS_COLOR_LIGHT, fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
          <Tooltip {...tooltipStyle(isDark)} />
          <Area
            type="monotone"
            dataKey={dataKey}
            stroke={color}
            fill={`url(#${gradientId})`}
            strokeWidth={2}
            isAnimationActive={!prefersReducedMotion()} animationDuration={700}
            animationEasing="ease-out"
          />
        </AreaChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

export function CategoryBarChart({
  isDark, title, reading, data, xKey, yKey, colorMap, defaultColor,
}: {
  isDark: boolean
  title: string
  reading?: string
  data: Record<string, string | number>[]
  xKey: string
  yKey: string
  colorMap?: Record<string, string>
  defaultColor: string
}) {
  return (
    <ChartCard isDark={isDark} title={title} reading={reading}>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data} margin={{ top: 18, right: 8, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={isDark ? GRID_COLOR_DARK : GRID_COLOR_LIGHT} vertical={false} />
          <XAxis dataKey={xKey} tick={{ fill: isDark ? AXIS_COLOR_DARK : AXIS_COLOR_LIGHT, fontSize: 11 }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fill: isDark ? AXIS_COLOR_DARK : AXIS_COLOR_LIGHT, fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
          <Tooltip {...tooltipStyle(isDark)} />
          <Bar dataKey={yKey} radius={[6, 6, 0, 0]} isAnimationActive={!prefersReducedMotion()} animationDuration={700} animationEasing="ease-out">
            {data.map((entry, i) => (
              <Cell key={i} fill={(colorMap && colorMap[String(entry[xKey])]) || defaultColor} />
            ))}
            <LabelList dataKey={yKey} position="top" style={{ fill: isDark ? '#C8D5EE' : '#0A1545', fontSize: 11 }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

export function RankedHorizontalBarChart({
  isDark, title, reading, data, xKey, yKey, color, valueFormatter,
}: {
  isDark: boolean
  title: string
  reading?: string
  data: Record<string, string | number>[]
  xKey: string
  yKey: string
  color: string
  valueFormatter?: (value: number) => string
}) {
  const height = Math.max(120, data.length * 36)
  return (
    <ChartCard isDark={isDark} title={title} reading={reading}>
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 40, left: 8, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={isDark ? GRID_COLOR_DARK : GRID_COLOR_LIGHT} horizontal={false} />
          <XAxis type="number" tick={{ fill: isDark ? AXIS_COLOR_DARK : AXIS_COLOR_LIGHT, fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
          <YAxis
            type="category"
            dataKey={xKey}
            tick={{ fill: isDark ? AXIS_COLOR_DARK : AXIS_COLOR_LIGHT, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={150}
            tickFormatter={(label: unknown) => {
              const text = String(label)
              return text.length > 20 ? `${text.slice(0, 20)}…` : text
            }}
          />
          <Tooltip
            {...tooltipStyle(isDark)}
            formatter={(value, _name, item: { payload?: Record<string, string | number> }) => {
              const formatted = valueFormatter && typeof value === 'number' ? valueFormatter(value) : value
              const enrolledCount = item?.payload?.enrolledCount
              return typeof enrolledCount === 'number' ? `${formatted} (${enrolledCount} inscritos)` : formatted
            }}
          />
          <Bar dataKey={yKey} fill={color} radius={[0, 6, 6, 0]} isAnimationActive={!prefersReducedMotion()} animationDuration={700} animationEasing="ease-out">
            <LabelList dataKey={yKey} position="right" formatter={(v: unknown) => (valueFormatter && typeof v === 'number' ? valueFormatter(v) : String(v ?? ''))}
              style={{ fill: isDark ? '#C8D5EE' : '#0A1545', fontSize: 11 }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}
