import { Link } from 'react-router-dom'
import { ROUTE, ROUTE_COURSES, type RouteCourse } from '../pages/landing/content'
import '../styles/expedition.css'

/** Estación de cada curso sobre la montaña (viewBox 1200×540) y dónde va su nombre. */
const STATIONS: Record<string, { x: number; y: number; lx: number; ly: number }> = {
  'fundamentos-ciberseguridad': { x: 110, y: 480, lx: 80, ly: 460 },
  'etica-legislacion-ciberseguridad': { x: 220, y: 456, lx: 196, ly: 486 },
  'redes-criptografia': { x: 360, y: 402, lx: 300, ly: 382 },
  'pentesting-avanzado': { x: 960, y: 160, lx: 978, ly: 194 },
}
// Los 10 de OWASP suben en fila; sus etiquetas se alternan arriba y abajo para no chocar.
ROUTE[1].courses.forEach((c, i) => {
  const x = 470 + i * 40
  const y = Math.round(368 - i * 16.9)
  STATIONS[c.slug] = { x, y, lx: x - 14, ly: i % 2 === 0 ? y - 16 : y + 26 }
})

const TRAIL = [...ROUTE_COURSES.map(c => `${STATIONS[c.slug].x},${STATIONS[c.slug].y}`), '1095,98'].join(' ')

export type StationState = 'done' | 'doing' | 'enrolled' | 'new'

interface Props {
  /** A dónde lleva cada estación. */
  href: (course: RouteCourse) => string
  /** Nombre accesible de cada estación (ya trae nivel y labs). */
  label: (course: RouteCourse) => string
  /** Estado de cada curso, para pintar la estación (solo en /cursos). */
  state?: (course: RouteCourse) => StationState | undefined
  titleId: string
  title: string
  /** true: las estaciones son enlaces de la app (Link); false: páginas aparte (/aprende). */
  internal?: boolean
}

/**
 * La montaña de la ruta: los 14 cursos como estaciones, del campamento base a la cima.
 * Se esconde por debajo de 760 px: ahí cada página muestra su lista.
 */
export default function RouteMountain({ href, label, state, titleId, title, internal = false }: Props) {
  const [base, owasp, cima] = ROUTE
  const station = (c: RouteCourse, small?: boolean) => {
    const s = STATIONS[c.slug]
    const st = state?.(c)
    const inner = (
      <>
        <circle cx={s.x} cy={s.y} r={small ? 7 : 10} />
        <text x={s.lx} y={s.ly} aria-hidden="true">{c.short}</text>
      </>
    )
    const cls = st ? `is-${st}` : undefined
    return internal
      ? <Link key={c.slug} to={href(c)} aria-label={label(c)} className={cls}>{inner}</Link>
      : <a key={c.slug} href={href(c)} aria-label={label(c)} className={cls}>{inner}</a>
  }
  return (
    <div className="ex-mtn">
      <svg viewBox="0 0 1200 540" role="group" aria-labelledby={titleId}>
        <title id={titleId}>{title}</title>
        <path d="M0 470 L150 380 L260 420 L420 280 L520 330 L700 170 L800 230 L980 90 L1080 140 L1200 70 L1200 540 L0 540Z" fill="var(--ex-hill2)" opacity=".8" aria-hidden="true" />
        <path d="M0 520 L80 495 L240 455 L380 395 L520 345 L640 300 L760 250 L880 200 L980 150 L1080 105 L1200 85 L1200 540 L0 540Z" fill="var(--ex-hill)" aria-hidden="true" />
        <path d="M1035 122 L1080 105 L1200 85 L1200 112 L1110 128Z" fill="var(--ex-snow)" opacity=".9" aria-hidden="true" />
        <polyline className="ex-trail ex-trail-draw" points={TRAIL} aria-hidden="true" />
        <text className="ex-leg" x="70" y="515" aria-hidden="true">{base.title.toUpperCase()}</text>
        <text className="ex-leg" x="520" y="400" aria-hidden="true">{owasp.title.toUpperCase()}</text>
        <g className="ex-st">
          {base.courses.map(c => station(c))}
          <g className="ex-sm">{owasp.courses.map(c => station(c, true))}</g>
          {cima.courses.map(c => station(c))}
          <g aria-hidden="true">
            <path d="M1095 98 L1095 50 L1130 62 L1095 74" fill="var(--ex-gold)" stroke="var(--ex-gold)" strokeWidth="2" />
            <text className="ex-flag-text" x="1040" y="38">Certificado</text>
          </g>
        </g>
      </svg>
    </div>
  )
}
