import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTheme } from '../context/ThemeContext'
import { LogoWordmark } from './Logo'
import ThemeToggle from './ThemeToggle'
import AccessibilityMenu from './AccessibilityMenu'
import { api } from '../lib/api'

interface AuthLayoutProps {
  children: React.ReactNode
  /** Rótulo corto sobre el titular del panel izquierdo. */
  kicker: string
  /** Titular del panel izquierdo; lo que vaya en <em> sale en dorado. */
  headline: React.ReactNode
  subheadline: string
}

/** La cordillera del certificado y de la portada, con el camino punteado hacia el nevado. */
function Ridge() {
  return (
    <svg className="au-range" viewBox="0 0 600 220" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 150 L80 96 L150 126 L240 58 L320 112 L400 70 L470 108 L540 34 L600 72 L600 220 L0 220Z" fill="#8FA8DE" opacity=".55" />
      <path d="M540 34 L520 50 L533 48 L545 58 L556 46 L566 52Z" fill="#fff" opacity=".9" />
      <path d="M0 176 L110 132 L200 160 L300 118 L390 150 L480 120 L600 140 L600 220 L0 220Z" fill="#4F6FC4" />
      <path d="M0 200 L140 176 L280 194 L430 172 L600 186 L600 220 L0 220Z" fill="#1E3A8A" />
      <path d="M20 204 C120 196 170 180 250 170 S380 150 430 128 S510 70 540 40" fill="none" stroke="#FDC010" strokeWidth="2.4" strokeDasharray="1 7" strokeLinecap="round" />
    </svg>
  )
}

export default function AuthLayout({ children, kicker, headline, subheadline }: AuthLayoutProps) {
  const { theme } = useTheme()
  const [stats, setStats] = useState<{ courseCount: number; labCount: number } | null>(null)
  useEffect(() => {
    api.get<{ courseCount: number; labCount: number }>('/api/stats').then(setStats).catch(() => {})
  }, [])

  return (
    <div className="st au">
      <aside className="au-side" aria-label="Qué es RutSeg">
        <Link to="/" className="au-side-logo"><img src="/logo/rutseg-blanco.svg" alt="RutSeg, ir a la portada" /></Link>
        <div className="au-side-body">
          <p className="au-kicker">{kicker}</p>
          <h2>{headline}</h2>
          <p>{subheadline}</p>
          {/* Sin servidor no se muestran cifras (nunca un guion) */}
          {stats && (
            <dl className="au-stats">
              <div><dt>Cursos</dt><dd>{stats.courseCount}</dd></div>
              <div><dt>Labs</dt><dd>{stats.labCount}</dd></div>
              <div><dt>Ligas</dt><dd>9</dd></div>
            </dl>
          )}
        </div>
        <span className="au-sun" aria-hidden="true" />
        <Ridge />
      </aside>

      <div className="au-main">
        <header className="au-top">
          <Link to="/" className="au-top-logo" aria-label="RutSeg, ir a la portada">
            <LogoWordmark isDark={theme === 'dark'} size="sm" />
          </Link>
          <div className="flex items-center gap-1">
            <AccessibilityMenu showLabel />
            <ThemeToggle />
          </div>
        </header>
        <main id="contenido" tabIndex={-1} className="au-form-wrap">
          <div className="au-card">{children}</div>
        </main>
        <footer className="au-foot">
          <Link to="/">Portada</Link> · <Link to="/demo">Laboratorio de prueba</Link> · <Link to="/privacy-policy">Privacidad</Link>
        </footer>
      </div>
    </div>
  )
}
