import { ROUTE, ROUTE_COURSES, type RouteCourse } from './content'
import RouteMountain from '../../components/RouteMountain'

const href = (c: RouteCourse) => `/aprende/${c.slug}`
const describe = (c: RouteCourse) => `${c.level} · ${c.labs} labs`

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

        <RouteMountain
          href={href}
          label={c => c.slug.startsWith('owasp') ? `OWASP ${c.short}: ${c.name}, ${describe(c)}` : `${c.name}, ${describe(c)}`}
          titleId="mtn-t"
          title={`La ruta de los ${ROUTE_COURSES.length} cursos de RutSeg, de los fundamentos a la cima`}
        />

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
