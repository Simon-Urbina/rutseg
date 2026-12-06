import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { Link } from 'react-router-dom'
import { useTheme } from '../context/ThemeContext'
import { useAuth } from '../context/AuthContext'
import { api } from '../lib/api'
import Header from '../components/Header'
import Footer from '../components/Footer'
import HeroSpotlight from '../components/HeroSpotlight'
import RouteSection from './landing/RouteSection'
import LeaguesSection from './landing/LeaguesSection'
import UchiSection from './landing/UchiSection'
import TopFiveSection from './landing/TopFiveSection'
import { heroStats, type ServerStats } from './landing/heroStats'
import '../styles/expedition.css'
import './landing/landing.css'

/**
 * Portada: la cuadrícula del hero, la ruta de los cursos sobre una montaña, las ligas
 * del mar al nevado con los logros, Uchi, el top 5 y una invitación a empezar.
 */
export default function LandingPage() {
  const { theme } = useTheme()
  const { token } = useAuth()
  const [server, setServer] = useState<ServerStats | null>(null)

  useEffect(() => {
    let alive = true
    api.get<ServerStats>('/api/stats').then(s => { if (alive) setServer(s) }).catch(() => {})
    return () => { alive = false }
  }, [])

  // El brillo del hero sigue al puntero; se mueve por variables CSS para no re-renderizar.
  const spotRef = useRef<HTMLDivElement>(null)
  const moveSpot = (e: PointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    spotRef.current?.style.setProperty('--x', `${((e.clientX - rect.left) / rect.width) * 100}%`)
    spotRef.current?.style.setProperty('--y', `${((e.clientY - rect.top) / rect.height) * 100}%`)
  }

  return (
    <div className="lp">
      <Header />
      <main id="contenido" tabIndex={-1}>
        <section className="lp-hero" aria-labelledby="hero-h" onPointerMove={moveSpot}>
          <HeroSpotlight ref={spotRef} isDark={theme === 'dark'} />
          <div className="lp-hero-in">
            <h1 id="hero-h">Tu ruta segura hacia el hacking real.</h1>
            <p className="lp-lead lp-muted">
              Laboratorios prácticos de ciberseguridad en el navegador, en español y gratis. Terminal, peticiones HTTP,
              logs y paquetes de verdad, con validación automática.
            </p>
            <div className="lp-cta">
              {token ? (
                <>
                  <Link to="/dashboard" className="btn-neon">Seguir aprendiendo</Link>
                  <a href="/aprende" className="btn-ghost-light">Ver todos los cursos</a>
                </>
              ) : (
                <>
                  <Link to="/register" className="btn-neon">Empezar gratis</Link>
                  <Link to="/demo" className="btn-ghost-light">Probar un lab sin registrarte</Link>
                </>
              )}
            </div>
            <ul className="lp-stats" aria-label="RutSeg en cifras">
              {heroStats(server).map(s => (
                <li key={s.label}><b>{s.value}</b><span>{s.label}</span></li>
              ))}
            </ul>
          </div>
        </section>

        <RouteSection />
        <LeaguesSection />
        <UchiSection />
        <TopFiveSection />

        {!token && (
          <section className="lp-s lp-end" aria-labelledby="end-h">
            <div className="lp-wrap">
              <h2 id="end-h">Tu ruta empieza en el mar</h2>
              <p className="lp-muted">
                Crea tu cuenta gratis, haz tu primer lab y entra a la Liga Ballena Jorobada esta misma semana.
              </p>
              <div className="lp-cta">
                <Link to="/register" className="btn-neon">Crear cuenta gratis</Link>
                <Link to="/demo" className="btn-ghost-light">Probar un lab sin registrarte</Link>
              </div>
            </div>
          </section>
        )}
      </main>
      <Footer />
    </div>
  )
}
