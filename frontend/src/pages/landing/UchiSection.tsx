/** Uchi, el asistente, con un ejemplo de cómo guía sin dar la respuesta. */
export default function UchiSection() {
  return (
    <section className="lp-s" aria-labelledby="uchi-h">
      <div className="lp-wrap lp-uchi-cols">
        <div>
          <h2 id="uchi-h">Uchi te guía, no te da la respuesta</h2>
          <p className="lp-intro" style={{ margin: 0 }}>
            Uchi es el asistente de RutSeg. Conoce el lab en el que estás y te ayuda a pensar, como un buen compañero de estudio.
          </p>
          <ul className="lp-points">
            <li>Te explica los conceptos con ejemplos del lab.</li>
            <li>Si te trabas, te da una pista y no la solución.</li>
            <li>Te recomienda por dónde seguir según lo que te gusta.</li>
          </ul>
        </div>
        <figure className="lp-chat" style={{ margin: 0 }}>
          <figcaption className="lp-chat-top">
            <span className="lp-cat" aria-hidden="true">🐾</span>Uchi <small>en el lab «IDOR en el campus»</small>
          </figcaption>
          <p className="lp-msg lp-msg-me"><span className="sr-only">Tú: </span>¿Cuál es la respuesta de la pregunta 3?</p>
          <p className="lp-msg lp-msg-uchi">
            <span className="sr-only">Uchi: </span>Esa no te la doy, pero vamos juntos. Mira la dirección de tu factura:{' '}
            <code>/api/facturas/1001</code>. ¿Qué pasa si cambias el número?
          </p>
          <p className="lp-msg lp-msg-me"><span className="sr-only">Tú: </span>Me sale la factura de otra persona…</p>
          <p className="lp-msg lp-msg-uchi">
            <span className="sr-only">Uchi: </span>Eso es un IDOR: el servidor no revisa de quién es el recurso. Con eso ya puedes responder la 3.
          </p>
        </figure>
      </div>
    </section>
  )
}
