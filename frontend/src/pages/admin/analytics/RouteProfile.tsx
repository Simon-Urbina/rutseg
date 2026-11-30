import type { RouteCourse } from '../../../lib/adminApi'

const W = 1060
const H = 360
const MAX_DOTS = 30
const PER_ROW = 5

interface Station { step: number; title: string; x: number; y: number; present: number; watch: number; stuck: number; reached: number }

/** Personas en cada estación: las que llegaron a ese lab y no a uno más arriba. */
function stations(course: RouteCourse): Station[] {
  const labs = [...course.labs].sort((a, b) => a.step - b.step)
  const n = labs.length
  const span = Math.max(n - 1, 1)
  return labs.map((l, i) => {
    const nextReached = i + 1 < n ? labs[i + 1].reached : course.certified
    const present = Math.max(0, l.reached - nextReached)
    return {
      step: l.step, title: l.title, reached: l.reached, stuck: l.stuck,
      x: 110 + (i * 800) / span,
      y: 318 - (i * 210) / span,
      present,
      watch: Math.min(l.stuck, present),
    }
  })
}

function Dots({ s, i }: { s: Station; i: number }) {
  if (s.present === 0) return null
  if (s.present > MAX_DOTS) {
    return (
      <g className="adm-climb" style={{ '--i': i } as React.CSSProperties}>
        <circle cx={s.x} cy={s.y - 30} r={16} style={{ fill: s.watch > s.present / 2 ? 'var(--adm-watch)' : 'var(--adm-snow)' }} />
        <text x={s.x} y={s.y - 25} textAnchor="middle" fontSize="13" fontWeight="700" style={{ fill: 'var(--adm-bg)' }}>{s.present}</text>
      </g>
    )
  }
  const dots = Array.from({ length: s.present }, (_, k) => {
    const row = Math.floor(k / PER_ROW)
    const col = k % PER_ROW
    const inRow = Math.min(PER_ROW, s.present - row * PER_ROW)
    return { cx: s.x + (col - (inRow - 1) / 2) * 10, cy: s.y - 16 - row * 10, watch: k < s.watch }
  })
  return (
    <g className="adm-climb" style={{ '--i': i } as React.CSSProperties}>
      {dots.map((d, k) => <circle key={k} cx={d.cx} cy={d.cy} r={4} style={{ fill: d.watch ? 'var(--adm-watch)' : 'var(--adm-snow)' }} />)}
    </g>
  )
}

/**
 * La Ruta de un curso: la subida a la montaña, lab por lab, hasta el certificado en la cima.
 * Cada punto es una persona en el lab más alto al que llegó; en amarillo, quienes se quedaron ahí.
 */
export default function RouteProfile({ course }: { course: RouteCourse }) {
  const st = stations(course)
  const worst = st.reduce<Station | null>((a, s) => (s.stuck > 0 && (!a || s.stuck > a.stuck) ? s : a), null)
  const summit = { x: 1000, y: 62 }
  const compact = st.length > 8
  const ladera = [`0,${H - 20}`, ...st.map(s => `${s.x},${s.y + 12}`), `${summit.x},${summit.y + 10}`, `${W},${summit.y - 6}`, `${W},${H}`, `0,${H}`].join(' ')
  const camino = [...st.map(s => `${s.x},${s.y}`), `${summit.x},${summit.y}`].join(' ')
  const label = `La Ruta de ${course.title}: ${course.enrolled} personas empezaron y ${course.certified} llegaron al certificado.`
    + (worst ? ` Donde más se quedan es el lab ${worst.step}, ${worst.title}: ${worst.stuck} personas.` : '')

  return (
    <>
      {/* Por debajo de ~880 px el dibujo no se encoge más (el texto quedaría ilegible): se desliza dentro de la tarjeta */}
      <div className="overflow-x-auto adm-scroll" tabIndex={0} role="region" aria-label="La Ruta del curso. En pantallas angostas se desliza de lado.">
      <svg viewBox={`0 0 ${W} ${H}`} className="block w-full min-w-[880px] h-auto" role="img" aria-label={label}>
        <rect width={W} height={H} style={{ fill: 'var(--adm-route-sky)' }} />
        <path d="M0 300 L120 240 L210 270 L330 180 L430 230 L560 140 L660 190 L790 90 L880 140 L1060 60 L1060 360 L0 360Z" style={{ fill: 'var(--adm-route-back)' }} opacity="0.7" />
        <polygon points={ladera} style={{ fill: 'var(--adm-route-hill)' }} />
        <path d={`M${summit.x - 60} ${summit.y + 26} L${summit.x} ${summit.y + 10} L${W} ${summit.y - 6} L${W} ${summit.y + 16} L${summit.x + 10} ${summit.y + 30}Z`} style={{ fill: 'var(--adm-snow)' }} opacity="0.85" />
        <polyline points={camino} fill="none" strokeWidth="2" strokeDasharray="6 6" style={{ stroke: 'var(--adm-cyan)' }} />

        {st.map((s, i) => (
          <g key={s.step}>
            <circle cx={s.x} cy={s.y} r={7} strokeWidth={worst?.step === s.step ? 3 : 2}
              style={{ fill: 'var(--adm-route-sky)', stroke: worst?.step === s.step ? 'var(--adm-watch)' : 'var(--adm-cyan)' }} />
            <text x={s.x} y={s.y + 30} textAnchor="middle" fontSize="13" style={{ fill: 'var(--adm-muted)' }}>
              {compact && i > 0 ? s.step : `Lab ${s.step}`}
            </text>
            <Dots s={s} i={i} />
          </g>
        ))}

        <path d={`M${summit.x} ${summit.y} L${summit.x} ${summit.y - 36} L${summit.x + 30} ${summit.y - 26} L${summit.x} ${summit.y - 16}`} style={{ fill: 'var(--adm-watch)', stroke: 'var(--adm-watch)' }} />
        {course.certified > 0 && (
          <g className="adm-climb" style={{ '--i': st.length } as React.CSSProperties}>
            {course.certified > MAX_DOTS
              ? <text x={summit.x - 14} y={summit.y - 4} textAnchor="end" fontSize="14" fontWeight="700" style={{ fill: 'var(--adm-snow)' }}>{course.certified}</text>
              : Array.from({ length: course.certified }, (_, k) => (
                <circle key={k} cx={summit.x - 12 - (k % PER_ROW) * 10} cy={summit.y - 6 - Math.floor(k / PER_ROW) * 10} r={4} style={{ fill: 'var(--adm-snow)' }} />
              ))}
          </g>
        )}
        <text x={summit.x - 6} y={22} textAnchor="end" fontSize="14" fontWeight="600" style={{ fill: 'var(--adm-text)' }}>Certificado</text>

        {worst && (
          <g>
            <line x1={worst.x} y1={worst.y - 22 - Math.ceil(Math.min(worst.present, MAX_DOTS) / PER_ROW) * 10} x2={worst.x} y2={worst.y - 70 - Math.ceil(Math.min(worst.present, MAX_DOTS) / PER_ROW) * 10} strokeWidth="1.5" style={{ stroke: 'var(--adm-watch)' }} />
            <text x={worst.x} y={worst.y - 78 - Math.ceil(Math.min(worst.present, MAX_DOTS) / PER_ROW) * 10} textAnchor="middle" fontSize="15" fontWeight="600"
              style={{ fill: 'var(--adm-watch)', fontFamily: "'Bricolage Grotesque', 'DM Sans', sans-serif" }}>
              {worst.stuck === 1 ? '1 se quedó aquí' : `${worst.stuck} se quedaron aquí`}
            </text>
          </g>
        )}

        <text x={24} y={30} fontSize="14" style={{ fill: 'var(--adm-muted)' }}>{course.enrolled === 1 ? '1 empezó' : `${course.enrolled} empezaron`}</text>
        <text x={24} y={50} fontSize="14" style={{ fill: 'var(--adm-text)' }}>{course.certified === 1 ? '1 llegó al certificado' : `${course.certified} llegaron al certificado`}</text>
      </svg>
      </div>
      <p className="lg:hidden m-0 px-5 py-2 text-[0.8125rem]" style={{ color: 'var(--adm-muted)' }} aria-hidden="true">Desliza la montaña de lado para ver hasta la cima.</p>

      {/* La tabla va dentro de un div: un <table> con sr-only no se recorta y desborda en pantallas angostas */}
      <div className="sr-only">
      <table>
        <caption>Personas por lab en {course.title}</caption>
        <thead><tr><th scope="col">Lab</th><th scope="col">Llegaron</th><th scope="col">Se quedaron</th></tr></thead>
        <tbody>
          {st.map(s => <tr key={s.step}><th scope="row">{s.step}. {s.title}</th><td>{s.reached}</td><td>{s.stuck}</td></tr>)}
          <tr><th scope="row">Certificado</th><td>{course.certified}</td><td>—</td></tr>
        </tbody>
      </table>
      </div>
    </>
  )
}
