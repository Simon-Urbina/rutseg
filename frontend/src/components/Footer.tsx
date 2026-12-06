import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTheme } from '../context/ThemeContext'
import { LogoWordmark } from './Logo'
import { installApp, useCanInstallApp } from '../lib/installApp'
import '../styles/expedition.css'

const FOOTER_COLUMNS: { label: string; links: { label: string; to: string; page?: boolean }[] }[] = [
  {
    label: 'Aprende',
    links: [
      // Páginas estáticas (/aprende): fuera de la SPA, carga completa
      { label: 'Cursos', to: '/aprende', page: true },
      { label: 'Laboratorio de prueba', to: '/demo' },
      { label: 'Foro', to: '/forum' },
    ],
  },
  {
    label: 'Tu cuenta',
    links: [
      { label: 'Panel', to: '/dashboard' },
      { label: 'Tus cursos', to: '/cursos' },
      { label: 'Ligas', to: '/ligas' },
    ],
  },
  {
    label: 'RutSeg',
    links: [
      { label: 'Acerca de', to: '/about' },
      { label: 'Accesibilidad', to: '/accesibilidad' },
      { label: 'Política de privacidad', to: '/privacy-policy' },
      { label: 'Términos de uso', to: '/terms-of-use' },
      { label: 'Donar', to: '/donar' },
    ],
  },
]

const SOCIAL = [
  {
    label: 'Instagram',
    href: 'https://www.instagram.com/rut__seg/',
    svg: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
      </svg>
    ),
  },
  {
    label: 'LinkedIn',
    href: 'https://www.linkedin.com/in/simon-urbina-martinez/',
    svg: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.95v5.66H9.36V9h3.41v1.56h.05c.47-.9 1.63-1.85 3.36-1.85 3.59 0 4.26 2.36 4.26 5.43v6.31ZM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12ZM7.12 20.45H3.56V9h3.56v11.45ZM22.23 0H1.77C.79 0 0 .77 0 1.72v20.56C0 23.23.79 24 1.77 24h20.46c.98 0 1.77-.77 1.77-1.72V1.72C24 .77 23.21 0 22.23 0Z"/>
      </svg>
    ),
  },
  {
    label: 'YouTube',
    href: 'https://www.youtube.com/@simon__urbina',
    svg: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M23.5 6.19a3.02 3.02 0 0 0-2.12-2.14C19.54 3.5 12 3.5 12 3.5s-7.54 0-9.38.55A3.02 3.02 0 0 0 .5 6.19C0 8.04 0 12 0 12s0 3.96.5 5.81a3.02 3.02 0 0 0 2.12 2.14C4.46 20.5 12 20.5 12 20.5s7.54 0 9.38-.55a3.02 3.02 0 0 0 2.12-2.14C24 15.96 24 12 24 12s0-3.96-.5-5.81ZM9.75 15.5V8.5l6.25 3.5-6.25 3.5Z"/>
      </svg>
    ),
  },
]

/** "Instalar la app": solo aparece si el navegador de verdad puede instalar RutSeg desde un botón. */
function InstallAppButton() {
  const canInstall = useCanInstallApp()
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  async function onClick() {
    if (busy) return
    setBusy(true)
    try {
      const r = await installApp()
      setStatus(r === 'accepted' ? 'Listo: RutSeg quedó instalada.' : r === 'dismissed' ? 'Instalación cancelada.' : '')
    } catch {
      setStatus('No se pudo instalar desde aquí; prueba con el menú del navegador.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      {canInstall && (
        <button type="button" className="ex-foot-install" onClick={onClick} aria-disabled={busy}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 3v12" /><path d="m7 10 5 5 5-5" /><path d="M5 21h14" />
          </svg>
          Instalar la app
        </button>
      )}
      <p className="ex-foot-install-status" role="status">{status}</p>
    </>
  )
}

/** Pie de página de todo el sitio (menos el panel de admin), con la paleta "Expedición". */
export default function Footer() {
  const { theme } = useTheme()
  const isDark = theme === 'dark'

  return (
    <footer className="ex ex-foot">
      <div className="ex-foot-in">
        <div className="ex-foot-brand">
          <Link to="/" className="inline-flex w-fit" aria-label="RutSeg, inicio">
            <LogoWordmark isDark={isDark} size="lg" />
          </Link>
          <p>Laboratorios de ciberseguridad en el navegador, en español y gratis.</p>
          <ul className="ex-foot-social" aria-label="RutSeg en redes">
            {SOCIAL.map(({ label, href, svg }) => (
              <li key={label}>
                <a href={href} target="_blank" rel="noopener noreferrer" aria-label={`${label} (se abre en otra pestaña)`}>{svg}</a>
              </li>
            ))}
          </ul>
          <InstallAppButton />
        </div>

        <nav className="ex-foot-cols" aria-label="Pie de página">
          {FOOTER_COLUMNS.map(({ label, links }) => (
            <div key={label}>
              <h2>{label}</h2>
              <ul>
                {links.map(link => (
                  <li key={link.label}>
                    {link.page ? <a href={link.to}>{link.label}</a> : <Link to={link.to}>{link.label}</Link>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      <div className="ex-foot-bottom">
        <p>© 2026 RutSeg · Simón Jacobo Urbina Martínez</p>
        <p>V.UCHIE-1.1</p>
      </div>
    </footer>
  )
}
