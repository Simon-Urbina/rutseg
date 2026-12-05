import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { Sparkles } from './Sparkles'
import { badgeImage } from '../lib/leagues'
import { PROGRESS_EVENT } from '../lib/celebrate'
import { useDialog } from '../lib/useDialog'
import { useConsentPending } from '../lib/consentSignal'

interface NewBadge {
  slug: string
  name: string
  description: string
  category: 'liga' | 'logro'
  leagueTier: number | null
  earnedAt: string
  nextLeague: { tier: number; name: string; habitat: string } | null
}

/** Cada cuánto, como mínimo, se pregunta al cambiar de página (ms). */
const MIN_INTERVAL = 30_000

/** Muestra una celebración cuando el usuario gana una insignia o sube de liga. */
export default function BadgeCelebration() {
  const { user } = useAuth()
  const { theme } = useTheme()
  const isDark = theme === 'dark'
  const location = useLocation()
  const [queue, setQueue] = useState<NewBadge[]>([])
  const [index, setIndex] = useState(0)
  const lastCheck = useRef(0)
  const closeRef = useRef<HTMLButtonElement>(null)

  const check = useCallback(async (force = false) => {
    if (!user) return
    const now = Date.now()
    if (!force && now - lastCheck.current < MIN_INTERVAL) return
    lastCheck.current = now
    try {
      const badges = await api.get<NewBadge[]>('/api/leagues/me/badges/unseen')
      if (badges.length) {
        setQueue(badges)
        setIndex(0)
      }
    } catch {
      // Si falla, no pasa nada: se vuelve a intentar en la próxima página.
    }
  }, [user])

  // Al entrar y al cambiar de página
  useEffect(() => { check() }, [check, location.pathname])

  // Justo después de ganar XP (con un respiro para que el servidor guarde todo)
  useEffect(() => {
    const onProgress = () => setTimeout(() => check(true), 600)
    window.addEventListener(PROGRESS_EVENT, onProgress)
    return () => window.removeEventListener(PROGRESS_EVENT, onProgress)
  }, [check])

  const current = queue[index]
  // No sale encima del aviso de la política: espera a que se acepte.
  const consentPending = useConsentPending()

  useEffect(() => {
    if (current && !consentPending) closeRef.current?.focus()
  }, [current, consentPending])

  const finish = useCallback(async () => {
    const slugs = queue.map(b => b.slug)
    setQueue([])
    setIndex(0)
    try { await api.post('/api/leagues/me/badges/seen', { slugs }) } catch { /* se mostrará otra vez */ }
  }, [queue])

  const dialogRef = useRef<HTMLDivElement>(null)
  useDialog(dialogRef, !!current && !consentPending, finish)

  if (!current || consentPending) return null

  const isLast = index === queue.length - 1
  const isLeague = current.category === 'liga'
  const title = isLeague
    ? current.nextLeague ? `¡Subiste a la Liga ${current.nextLeague.name}!` : '¡Llegaste a la cima!'
    : '¡Nueva insignia!'

  const text = isDark ? '#EEF3FC' : '#0A1545'
  const muted = isDark ? '#7B9FE8' : '#2451C8'

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-6"
      style={{ background: 'rgba(6,13,31,0.72)', backdropFilter: 'blur(4px)' }}
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="badge-celebration-title"
      onClick={e => { if (e.target === e.currentTarget) finish() }}
    >
      <div
        className="hud-panel hud-static w-full max-w-sm p-8 text-center badge-pop"
        style={{ background: isDark ? '#0B1633' : '#ffffff' }}
      >
        {queue.length > 1 && (
          <p className="font-mono text-[0.625rem] tracking-[0.2em] uppercase mb-2" style={{ color: muted }}>
            {index + 1} de {queue.length}
          </p>
        )}
        <Sparkles>
          <img
            key={current.slug}
            src={badgeImage(current.slug)}
            alt=""
            className="w-48 h-auto mx-auto badge-emblem-in"
          />
        </Sparkles>
        <h2 id="badge-celebration-title" className="font-display text-2xl mt-4" style={{ color: text }}>{title}</h2>
        <p className="text-[0.9375rem] font-semibold mt-2" style={{ color: text }}>{current.name}</p>
        <p className="text-[0.8125rem] mt-1" style={{ color: muted, lineHeight: 1.5 }}>{current.description}</p>
        {isLeague && current.nextLeague && (
          <p className="text-[0.75rem] mt-2" style={{ color: muted }}>
            Esta semana compites en {current.nextLeague.habitat}.
          </p>
        )}
        <div className="flex gap-3 justify-center mt-6">
          {isLast ? (
            <>
              <Link to="/ligas" onClick={finish} className="btn-ghost-light px-4 py-2 rounded-xl text-[0.8125rem]">
                Ver mis insignias
              </Link>
              <button ref={closeRef} type="button" onClick={finish} className="btn-neon px-5 py-2 rounded-xl text-[0.8125rem] font-semibold">
                ¡A seguir!
              </button>
            </>
          ) : (
            <button ref={closeRef} type="button" onClick={() => setIndex(i => i + 1)} className="btn-neon px-5 py-2 rounded-xl text-[0.8125rem] font-semibold">
              Siguiente
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
