import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useTheme } from '../context/ThemeContext'
import { useAuth } from '../context/AuthContext'
import { api, NETWORK_ERROR, NOT_AVAILABLE } from '../lib/api'
import Header from '../components/Header'
import Footer from '../components/Footer'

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
  const { theme } = useTheme()
  const isDark = theme === 'dark'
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

  const text = isDark ? '#C8D5EE' : '#0A1545'
  const body = isDark ? '#A9BEE6' : '#1E2A4A'
  const muted = isDark ? '#8AA6EA' : '#3A5FBB'
  const accent = isDark ? '#5585E6' : '#1A3F96'
  const border = isDark ? 'rgba(26,63,150,0.30)' : 'rgba(26,63,150,0.22)'
  const panel = {
    background: isDark ? 'rgba(13,27,70,0.60)' : '#f8faff',
    '--hud-border': border, '--hud-border-hover': border,
  } as React.CSSProperties
  const field = { background: isDark ? 'rgba(6,13,31,0.6)' : '#fff', color: text }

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

  const h2 = 'font-display text-[1.25rem] mb-4'
  const list = 'space-y-2 list-disc pl-5'

  return (
    <div style={{ background: isDark ? '#060D1F' : '#EEF3FC' }}>
      <Header />
      <main id="contenido" tabIndex={-1}>
        <div className="border-b" style={{ borderColor: isDark ? 'rgba(26,63,150,0.12)' : 'rgba(26,63,150,0.10)' }}>
          <div className="max-w-4xl mx-auto px-6 lg:px-10 py-14">
            <p className="font-mono text-[0.625rem] tracking-[0.22em] uppercase mb-4" style={{ color: muted }}>// accesibilidad</p>
            <h1 className="font-display mb-4" style={{ fontSize: 'clamp(2rem, 4vw, 3rem)', lineHeight: 1.1, color: text }}>
              RutSeg para <span style={{ color: accent }}>todas las personas</span>
            </h1>
            <p className="max-w-xl" style={{ color: body, lineHeight: 1.65 }}>
              Queremos que cualquier persona pueda aprender ciberseguridad aquí, use lector de pantalla, solo el teclado,
              letra grande o vea los colores de otra forma. Esta página cuenta qué hay, qué falta y cómo avisarnos.
            </p>
            <p className="font-mono text-[0.6875rem] mt-6" style={{ color: muted }}>Última revisión: {REVIEWED}</p>
          </div>
        </div>

        <div className="max-w-4xl mx-auto px-6 lg:px-10 py-14 space-y-8 text-[0.9375rem] leading-relaxed" style={{ color: body }}>
          <section className="hud-panel hud-static p-8" style={panel} aria-labelledby="meta">
            <h2 id="meta" className={h2} style={{ color: text }}>Nuestra meta</h2>
            <p>
              Seguir las Pautas de Accesibilidad para el Contenido Web <strong>WCAG 2.2, nivel AA</strong>. Hoy RutSeg las
              cumple <strong>en parte</strong>: revisamos todas las páginas con la herramienta automática axe (sin errores en
              los dos temas) y las recorrimos con el teclado, pero todavía falta probarlas con lectores de pantalla y con
              personas con discapacidad.
            </p>
          </section>

          <section className="hud-panel hud-static p-8" style={panel} aria-labelledby="ofrece">
            <h2 id="ofrece" className={h2} style={{ color: text }}>Qué puedes ajustar</h2>
            <p className="mb-3">
              En el botón <strong>Accesibilidad</strong> del menú de arriba (el ícono de la persona dentro de un círculo):
            </p>
            <ul className={list}>
              <li><strong>Tamaño de letra</strong> en cuatro niveles, sin que se rompa la página.</li>
              <li><strong>Daltonismo</strong>: corrección de color para protanopía, deuteranopía y tritanopía.</li>
              <li><strong>Contraste alto</strong>, <strong>botones más grandes</strong> (de al menos 44 × 44 px) y <strong>enlaces subrayados</strong>.</li>
              <li><strong>Tipo de letra</strong>: Atkinson Hyperlegible (baja visión) o Lexend (puede ayudar con la dislexia), y más <strong>espacio en el texto</strong>.</li>
              <li><strong>Animaciones reducidas</strong> (por defecto sigue la opción de tu sistema) y <strong>sonidos silenciados</strong>.</li>
              <li>Tema claro u oscuro, con el botón del sol o la luna.</li>
            </ul>
            <p className="mt-3">
              {token
                ? 'Como iniciaste sesión, tus ajustes se guardan en tu cuenta y se aplican cuando entras desde otro equipo.'
                : 'Se guardan en este navegador. Si inicias sesión, también quedan en tu cuenta y se aplican en tus otros equipos.'}
            </p>
          </section>

          <section className="hud-panel hud-static p-8" style={panel} aria-labelledby="funciona">
            <h2 id="funciona" className={h2} style={{ color: text }}>Cómo está hecha</h2>
            <ul className={list}>
              <li>Todo se puede usar con el teclado: <kbd>Tab</kbd> para avanzar, <kbd>Escape</kbd> para cerrar menús y ventanas, y el enlace <strong>Saltar al contenido</strong> al principio de cada página.</li>
              <li>El foco siempre se ve: un borde amarillo en el tema oscuro y azul en el claro.</li>
              <li>Las páginas tienen encabezados y regiones para que un lector de pantalla las recorra, y los resultados (respuestas correctas, errores, avisos) se anuncian.</li>
              <li>Las imágenes del foro llevan una descripción obligatoria para quien no las ve.</li>
              <li>Los colores del texto cumplen el contraste mínimo (4,5:1) en los dos temas, y los estados no dependen solo del color: llevan texto o ✓ ✗.</li>
              <li>No hay límites de tiempo para responder los quizzes, las actividades ni el reto del día.</li>
            </ul>
          </section>

          <section className="hud-panel hud-static p-8" style={panel} aria-labelledby="falta">
            <h2 id="falta" className={h2} style={{ color: text }}>Lo que sabemos que falta</h2>
            <ul className={list}>
              <li>Probar RutSeg con NVDA (Windows) y TalkBack (Android), y con personas con baja visión o daltonismo.</li>
              <li>Algunas actividades de los labs son muy visuales (el visor de paquetes y el visualizador de memoria). Se pueden usar con el teclado, pero la descripción para lectores de pantalla todavía es básica.</li>
              <li>Los certificados en PDF todavía no están etiquetados para lectores de pantalla.</li>
            </ul>
            <p className="mt-3">Si encuentras algo más, cuéntanos abajo: cada reporte lo lee una persona.</p>
          </section>

          <section id="reportar" className="hud-panel hud-static p-8" style={panel} aria-labelledby="reportar-titulo">
            <h2 id="reportar-titulo" className={h2} style={{ color: text }}>Reporta una barrera</h2>
            <p className="mb-5">
              ¿Algo no te dejó usar RutSeg o te costó más de la cuenta? Escríbelo como te salga. También puedes escribir a{' '}
              <a href={`mailto:${CONTACT}?subject=${encodeURIComponent('Accesibilidad en RutSeg')}`} className="underline underline-offset-2 [overflow-wrap:anywhere]" style={{ color: accent }}>{CONTACT}</a>.
            </p>

            <div aria-live="polite">
              {sent && (
                <p className="rounded-lg p-4 mb-5 text-[0.875rem]" role="status" style={{ border: '1px solid #2E8B57', color: isDark ? '#7DDBA3' : '#1F6B42' }}>
                  ¡Gracias! Recibimos tu reporte y lo vamos a revisar.{!token && ' Si dejaste tu correo, te escribimos cuando esté resuelto.'}
                </p>
              )}
            </div>

            <form onSubmit={submit} noValidate className="space-y-4">
              <label className="block text-[0.875rem] font-semibold" style={{ color: text }}>
                ¿Con qué tuviste problemas? <span aria-hidden="true">*</span>
                <select value={category} onChange={e => { setCategory(e.target.value); setSent(false) }} required aria-required="true"
                  className="tech-input mt-1.5 w-full px-3 py-2.5 text-[0.9375rem] font-normal" style={field}>
                  <option value="">Elige una opción</option>
                  {CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
                </select>
              </label>

              <label className="block text-[0.875rem] font-semibold" style={{ color: text }}>
                ¿Qué pasó? <span aria-hidden="true">*</span>
                <span className="block font-normal text-[0.8125rem]" style={{ color: muted }} id="desc-ayuda">
                  Qué intentabas hacer y qué ocurrió. Mínimo 10 caracteres.
                </span>
                <textarea value={description} onChange={e => { setDescription(e.target.value); setSent(false) }} required aria-required="true"
                  minLength={10} maxLength={2000} rows={5} aria-describedby="desc-ayuda"
                  className="tech-input mt-1.5 w-full px-3 py-2.5 text-[0.9375rem] font-normal resize-y" style={field} />
              </label>

              <div className="grid sm:grid-cols-2 gap-4">
                <label className="block text-[0.875rem] font-semibold" style={{ color: text }}>
                  Página (opcional)
                  <input value={page} onChange={e => setPage(e.target.value)} maxLength={300} placeholder="p. ej. /courses/fundamentos"
                    className="tech-input mt-1.5 w-full px-3 py-2.5 text-[0.9375rem] font-normal" style={field} />
                </label>
                <label className="block text-[0.875rem] font-semibold" style={{ color: text }}>
                  Qué usas (opcional)
                  <input value={assistive} onChange={e => setAssistive(e.target.value)} maxLength={200} placeholder="p. ej. NVDA con Chrome, zoom al 200 %"
                    className="tech-input mt-1.5 w-full px-3 py-2.5 text-[0.9375rem] font-normal" style={field} />
                </label>
              </div>

              {!token && (
                <label className="block text-[0.875rem] font-semibold" style={{ color: text }}>
                  Tu correo (opcional, solo para responderte)
                  <input type="email" value={email} onChange={e => setEmail(e.target.value)} maxLength={254} autoComplete="email"
                    className="tech-input mt-1.5 w-full px-3 py-2.5 text-[0.9375rem] font-normal" style={field} />
                </label>
              )}

              {/* Trampa para bots: oculta para las personas y para los lectores de pantalla */}
              <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', width: 1, height: 1, overflow: 'hidden' }}>
                <label>No llenar<input tabIndex={-1} autoComplete="off" value={website} onChange={e => setWebsite(e.target.value)} name="website" /></label>
              </div>

              {error && <p role="alert" className="text-[0.875rem] text-error">{error}</p>}

              <div className="flex flex-wrap items-center gap-4">
                <button type="submit" disabled={sending} className="btn-neon px-5 py-2.5 rounded-xl text-[0.875rem] font-semibold disabled:opacity-50">
                  {sending ? 'Enviando…' : 'Enviar reporte'}
                </button>
                <span className="text-[0.75rem]" style={{ color: muted }}>
                  Lo trata como dice la <Link to="/privacy-policy" className="underline underline-offset-2" style={{ color: accent }}>política de privacidad</Link>.
                </span>
              </div>
            </form>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  )
}
