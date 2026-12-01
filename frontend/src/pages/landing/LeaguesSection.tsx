import { ACHIEVEMENTS, LEAGUES, miniBadge } from './content'

/** Las 9 ligas como franjas de ecosistema y, debajo, los logros. */
export default function LeaguesSection() {
  return (
    <section className="lp-s lp-ligas" id="ligas" aria-labelledby="ligas-h">
      <div className="lp-wrap">
        <h2 id="ligas-h">Del mar al nevado, una liga por semana</h2>
        <p className="lp-intro">
          Cada semana compites con hasta 30 personas de tu liga. Los que más practican suben de ecosistema: del mar
          Caribe hasta el nevado del cóndor, pasando por el manglar, el río, el desierto, la llanura y la selva.
        </p>

        <ol className="lp-eco" tabIndex={0} aria-label={`Las ${LEAGUES.length} ligas, de la más baja a la más alta`}>
          {LEAGUES.map((l, i) => (
            <li key={l.emblem} style={{ background: `linear-gradient(to bottom, ${l.sky[0]}, ${l.sky[1]})` }}>
              <span className="lp-n" aria-hidden="true">{i + 1}</span>
              <img src={miniBadge(l.emblem)} alt="" width={84} height={84} loading="lazy" decoding="async" />
              <b>{l.animal}</b>
              <span>{l.place}</span>
            </li>
          ))}
        </ol>
        <div className="lp-eco-hint" aria-hidden="true"><span>Mar, la primera</span><span>Nevado, la cima</span></div>

        <h3>Y logros por el camino</h3>
        <p className="lp-muted" style={{ margin: '.4rem 0 0', maxWidth: '40rem' }}>
          Insignias ilustradas que ganas por practicar: tu primera actividad, una racha de 7 días, aprobar un lab de madrugada…
        </p>
        <p className="lp-logros-hint lp-muted" aria-hidden="true">Desliza para ver los {ACHIEVEMENTS.length}</p>
        <ul className="lp-logros" tabIndex={0} aria-label="Logros">
          {ACHIEVEMENTS.map(a => (
            <li key={a.slug} className="lp-logro">
              <img src={miniBadge(a.slug)} alt="" width={84} height={84} loading="lazy" decoding="async" />
              <b>{a.name}</b>
              <span>{a.how}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
