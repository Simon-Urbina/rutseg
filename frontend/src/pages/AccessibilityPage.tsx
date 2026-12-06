import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { api, NETWORK_ERROR, NOT_AVAILABLE } from '../lib/api'
import { StudentShell } from './student/ui'

const CONTACT = 'jacobitourbinalol@gmail.com'
const REVIEWED = '29 de noviembre de 2026'

const CATEGORIES: { id: string; label: string }[] = [
  { id: 'lector', label: 'Lector de pantalla' },
  { id: 'teclado', label: 'Usar solo el teclado' },
  { id: 'contraste', label: 'Colores o contraste' },
  { id: 'tamano', label: 'Tamaño del texto o zoom' },
  { id: 'daltonismo', label: 'Daltonismo' },
  { id: 'movil', label: 'Celular o pantalla táctil' },
  { id: 'video', label: 'Sonido, video o animaciones' },
  { id: 'otro', label: 'Otra cosa' },
]

/** §11: qué ofrece RutSeg en accesibilidad, qué falta y un formulario para reportar barreras. */
export default function AccessibilityPage() {
  const { token } = useAuth()
  const location = useLocation()
  const from = (location.state as { desde?: string } | null)?.desde ?? ''

  // Desde el menú se llega a #reportar: el formulario queda a la vista y con el foco en su título
  useEffect(() => {
    if (location.hash !== '#reportar') return
    const id = window.setTimeout(() => {
      const h = document.getElementById('reportar-titulo')
      if (!h) return
      h.setAttribute('tabindex', '-1')
      h.scrollIntoView({ block: 'start' })
      h.focus({ preventScroll: true })
    }, 60)
    return () => window.clearTimeout(id)
  }, [location.hash, location.key])

  const [category, setCategory] = useState('')
  const [page, setPage] = useState(from)
  const [description, setDescription] = useState('')
  const [assistive, setAssistive] = useState('')
  const [email, setEmail] = useState('')
  const [website, setWebsite] = useState('') // campo trampa para bots
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (!category) { setError('Elige qué tipo de barrera encontraste.'); return }
    if (description.trim().length < 10) { setError('Cuéntanos qué pasó en al menos 10 caracteres.'); return }
    setSending(true)
    try {
      await api.post('/api/accessibility/reports', {
        category, page: page.trim() || null, description: description.trim(),
        assistive: assistive.trim() || null, email: token ? null : email.trim() || null, website,
      })
      setSent(true)
      setCategory(''); setDescription(''); setAssistive(''); setEmail('')
    } catch (err) {
      const msg = err instanceof Error ? err.message : ''
      setError(!msg || msg === NETWORK_ERROR || msg === NOT_AVAILABLE || msg.startsWith('RutSeg no está respondiendo')
        ? `No pudimos enviar el reporte ahora. Escríbenos a ${CONTACT} y lo revisamos igual.`
        : msg)
    }
    setSending(false)
  }

  return (
    <StudentShell>
      <header>
        <p className="st-kicker">Accesibilidad</p>
        <h1 className="st-h1">RutSeg para todas las personas</h1>
        <p className="st-lead">
          Queremos que cualquier persona pueda aprender ciberseguridad aquí, use lector de pantalla, solo el teclado,
          letra grande o vea los colores de otra forma. Esta página cuenta qué hay, qué falta y cómo avisarnos.
        </p>
        <p className="st-muted text-[0.9rem] mt-3 mb-0">Última revisión: {REVIEWED}</p>
        <ul className="st-toc" aria-label="En esta página">
          <li><a href="#meta">Nuestra meta</a></li>
          <li><a href="#ofrece">Qué puedes ajustar</a></li>
          <li><a href="#funciona">Cómo está hecha</a></li>
          <li><a href="#falta">Lo que falta</a></li>
          <li><a href="#reportar">Reportar una barrera</a></li>
        </ul>
      </header>

      <div className="st-prose st-section" style={{ marginTop: '2rem' }}>
        <h2 id="meta">Nuestra meta</h2>
        <p>
          Seguir las Pautas de Accesibilidad para el Contenido Web <strong>WCAG 2.2, nivel AA</strong>. Hoy RutSeg las
          cumple <strong>en parte</strong>: revisamos todas las páginas con la herramienta automática axe (sin errores en
          los dos temas) y las recorrimos con el teclado, pero todavía falta probarlas con lectores de pantalla y con
          personas con discapacidad.
        </p>

        <h2 id="ofrece">Qué puedes ajustar</h2>
        <p>En el botón <strong>Accesibilidad</strong> del menú de arriba (el ícono de la persona dentro de un círculo):</p>
        <ul>
          <li><strong>Tamaño de letra</strong> en cuatro niveles, sin que se rompa la página.</li>
          <li><strong>Daltonismo</strong>: corrección de color para protanopía, deuteranopía y tritanopía.</li>
          <li><strong>Contraste alto</strong>, <strong>botones más grandes</strong> (de al menos 44 × 44 px) y <strong>enlaces subrayados</strong>.</li>
          <li><strong>Tipo de letra</strong>: Atkinson Hyperlegible (baja visión) o Lexend (puede ayudar con la dislexia), y más <strong>espacio en el texto</strong>.</li>
          <li><strong>Animaciones reducidas</strong> (por defecto sigue la opción de tu sistema) y <strong>sonidos silenciados</strong>.</li>
          <li>Tema claro u oscuro, con el botón del sol o la luna.</li>
        </ul>
        <p>
          {token
            ? 'Como iniciaste sesión, tus ajustes se guardan en tu cuenta y se aplican cuando entras desde otro equipo.'
            : 'Se guardan en este navegador. Si inicias sesión, también quedan en tu cuenta y se aplican en tus otros equipos.'}
        </p>

        <h2 id="funciona">Cómo está hecha</h2>
        <ul>
          <li>Todo se puede usar con el teclado: <kbd>Tab</kbd> para avanzar, <kbd>Escape</kbd> para cerrar menús y ventanas, y el enlace <strong>Saltar al contenido</strong> al principio de cada página.</li>
          <li>El foco siempre se ve: un borde amarillo en el tema oscuro y azul en el claro.</li>
          <li>Las páginas tienen encabezados y regiones para que un lector de pantalla las recorra, y los resultados (respuestas correctas, errores, avisos) se anuncian.</li>
          <li>Las imágenes del foro llevan una descripción obligatoria para quien no las ve.</li>
          <li>Los colores del texto cumplen el contraste mínimo (4,5:1) en los dos temas, y los estados no dependen solo del color: llevan texto o ✓ ✗.</li>
          <li>No hay límites de tiempo para responder los quizzes, las actividades ni el reto del día.</li>
        </ul>

        <h2 id="falta">Lo que sabemos que falta</h2>
        <ul>
          <li>Probar RutSeg con NVDA (Windows) y TalkBack (Android), y con personas con baja visión o daltonismo.</li>
          <li>Algunas actividades de los labs son muy visuales (el visor de paquetes y el visualizador de memoria). Se pueden usar con el teclado, pero la descripción para lectores de pantalla todavía es básica.</li>
          <li>Los certificados en PDF todavía no están etiquetados para lectores de pantalla.</li>
        </ul>
        <p>Si encuentras algo más, cuéntanos abajo: cada reporte lo lee una persona.</p>
      </div>

      <section id="reportar" className="st-panel st-section" aria-labelledby="reportar-titulo" style={{ maxWidth: '46rem' }}>
        <h2 id="reportar-titulo" className="st-h2">Reporta una barrera</h2>
        <p className="st-muted mt-3">
          ¿Algo no te dejó usar RutSeg o te costó más de la cuenta? Escríbelo como te salga. También puedes escribir a{' '}
          <a href={`mailto:${CONTACT}?subject=${encodeURIComponent('Accesibilidad en RutSeg')}`} className="st-link [overflow-wrap:anywhere]">{CONTACT}</a>.
        </p>

        <div aria-live="polite">
          {sent && (
            <p className="st-note mt-4" role="status">
              ¡Gracias! Recibimos tu reporte y lo vamos a revisar.{!token && ' Si dejaste tu correo, te escribimos cuando esté resuelto.'}
            </p>
          )}
        </div>

        <form onSubmit={submit} noValidate>
          <div className="st-field">
            <label className="st-label" htmlFor="a11y-cat">¿Con qué tuviste problemas? <span aria-hidden="true">*</span></label>
            <select id="a11y-cat" value={category} onChange={e => { setCategory(e.target.value); setSent(false) }} required aria-required="true" className="st-input">
              <option value="">Elige una opción</option>
              {CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </div>

          <div className="st-field">
            <label className="st-label" htmlFor="a11y-desc">¿Qué pasó? <span aria-hidden="true">*</span></label>
            <span className="st-hint" id="desc-ayuda">Qué intentabas hacer y qué ocurrió. Mínimo 10 caracteres.</span>
            <textarea id="a11y-desc" value={description} onChange={e => { setDescription(e.target.value); setSent(false) }} required aria-required="true"
              minLength={10} maxLength={2000} rows={5} aria-describedby="desc-ayuda" className="st-input" />
          </div>

          <div className="grid sm:grid-cols-2 gap-x-4">
            <div className="st-field">
              <label className="st-label" htmlFor="a11y-page">Página (opcional)</label>
              <input id="a11y-page" value={page} onChange={e => setPage(e.target.value)} maxLength={300} placeholder="p. ej. /courses/fundamentos" className="st-input" />
            </div>
            <div className="st-field">
              <label className="st-label" htmlFor="a11y-tech">Qué usas (opcional)</label>
              <input id="a11y-tech" value={assistive} onChange={e => setAssistive(e.target.value)} maxLength={200} placeholder="p. ej. NVDA con Chrome, zoom al 200 %" className="st-input" />
            </div>
          </div>

          {!token && (
            <div className="st-field">
              <label className="st-label" htmlFor="a11y-mail">Tu correo (opcional, solo para responderte)</label>
              <input id="a11y-mail" type="email" value={email} onChange={e => setEmail(e.target.value)} maxLength={254} autoComplete="email" className="st-input" />
            </div>
          )}

          {/* Trampa para bots: oculta para las personas y para los lectores de pantalla */}
          <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', width: 1, height: 1, overflow: 'hidden' }}>
            <label>No llenar<input tabIndex={-1} autoComplete="off" value={website} onChange={e => setWebsite(e.target.value)} name="website" /></label>
          </div>

          {error && <p role="alert" className="st-error mt-4">{error}</p>}

          <div className="st-actions">
            <button type="submit" disabled={sending} className="btn-neon st-btn-sm disabled:opacity-50">{sending ? 'Enviando…' : 'Enviar reporte'}</button>
            <span className="st-hint">Lo trata como dice la <Link to="/privacy-policy" className="st-link">política de privacidad</Link>.</span>
          </div>
        </form>
      </section>
    </StudentShell>
  )
}
