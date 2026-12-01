import { ROUTE, ROUTE_COURSES, type RouteCourse } from './content'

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

const href = (c: RouteCourse) => `/aprende/${c.slug}`
const describe = (c: RouteCourse) => `${c.level} · ${c.labs} labs`

function Station({ course, small }: { course: RouteCourse; small?: boolean }) {
  const s = STATIONS[course.slug]
  const label = small ? `OWASP ${course.short}: ${course.name}, ${describe(course)}` : `${course.name}, ${describe(course)}`
  return (
    <a href={href(course)} aria-label={label}>
      <circle cx={s.x} cy={s.y} r={small ? 7 : 10} />
      <text x={s.lx} y={s.ly} aria-hidden="true">{course.short}</text>
    </a>
  )
}

/** La ruta de los 14 cursos: una montaña en pantallas anchas y una lista en celular. */
export default function RouteSection() {
  const [base, owasp, cima] = ROUTE
  return (
    <section className="lp-s lp-ruta" id="ruta" aria-labelledby="ruta-h">
      <div className="lp-wrap">
        <h2 id="ruta-h">Una ruta de la base a la cima</h2>
        <p className="lp-intro">
          Empiezas en el campamento base con los fundamentos y la ética, cruzas redes y criptografía, escalas el
          Top 10 de OWASP y terminas con pentesting avanzado. Cada curso que completas te da un certificado verificable.
        </p>

        <div className="lp-mtn">
          <svg viewBox="0 0 1200 540" role="group" aria-labelledby="mtn-t">
            <title id="mtn-t">La ruta de los {ROUTE_COURSES.length} cursos de RutSeg, de los fundamentos a la cima</title>
            <path d="M0 470 L150 380 L260 420 L420 280 L520 330 L700 170 L800 230 L980 90 L1080 140 L1200 70 L1200 540 L0 540Z" fill="var(--lp-hill2)" opacity=".8" aria-hidden="true" />
            <path d="M0 520 L80 495 L240 455 L380 395 L520 345 L640 300 L760 250 L880 200 L980 150 L1080 105 L1200 85 L1200 540 L0 540Z" fill="var(--lp-hill)" aria-hidden="true" />
            <path d="M1035 122 L1080 105 L1200 85 L1200 112 L1110 128Z" fill="var(--lp-snow)" opacity=".9" aria-hidden="true" />
            <polyline className="lp-trail lp-trail-draw" points={TRAIL} aria-hidden="true" />
            <text className="lp-leg" x="70" y="515" aria-hidden="true">{base.title.toUpperCase()}</text>
            <text className="lp-leg" x="520" y="400" aria-hidden="true">{owasp.title.toUpperCase()}</text>
            <g className="lp-st">
              {base.courses.map(c => <Station key={c.slug} course={c} />)}
              <g className="lp-sm">{owasp.courses.map(c => <Station key={c.slug} course={c} small />)}</g>
              {cima.courses.map(c => <Station key={c.slug} course={c} />)}
              <g aria-hidden="true">
                <path d="M1095 98 L1095 50 L1130 62 L1095 74" fill="var(--lp-gold)" stroke="var(--lp-gold)" strokeWidth="2" />
                <text className="lp-flag-text" x="1040" y="38">Certificado</text>
              </g>
            </g>
          </svg>
        </div>

        <ol className="lp-ruta-list" aria-label="Los cursos en orden">
          <li className="lp-leg-title" aria-hidden="true">{base.title}</li>
          {base.courses.map(c => (
            <li key={c.slug}><a href={href(c)}>{c.name}</a><small>{describe(c)}</small></li>
          ))}
          <li className="lp-leg-title" aria-hidden="true">{owasp.title}</li>
          <li>
            <ul className="lp-owasp" aria-label={owasp.title}>
              {owasp.courses.map(c => (
                <li key={c.slug}><a href={href(c)} aria-label={`OWASP ${c.short}: ${c.name}, ${describe(c)}`}><b>{c.short}</b>{c.name}</a></li>
              ))}
            </ul>
          </li>
          <li className="lp-leg-title" aria-hidden="true">{cima.title}</li>
          {cima.courses.map(c => (
            <li key={c.slug}><a href={href(c)}>{c.name}</a><small>{describe(c)}</small></li>
          ))}
          <li className="lp-top"><b>Certificado verificable</b><small>Uno por cada curso que completes</small></li>
        </ol>

        <div className="lp-ruta-foot">
          <span className="lp-muted">Toca un curso para ver de qué trata y qué labs tiene.</span>
          <a className="btn-ghost-light" href="/aprende">Ver todos los cursos</a>
        </div>
      </div>
    </section>
  )
}
