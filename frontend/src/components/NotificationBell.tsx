import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useTheme } from '../context/ThemeContext'
import { api } from '../lib/api'

interface Item {
  id: string
  kind: 'respuesta' | 'mencion' | 'aceptada' | 'voto'
  actorUsername: string | null
  commentId: string | null
  threadId: string | null
  excerpt: string | null
  createdAt: string
  readAt: string | null
}

const POLL_MS = 60_000

function message(n: Item) {
  const who = n.actorUsername ?? 'Alguien'
  switch (n.kind) {
    case 'respuesta': return `${who} respondió tu hilo`
    case 'mencion': return `${who} te mencionó`
    case 'aceptada': return `${who} marcó tu respuesta como la aceptada`
    case 'voto': return `A ${who} le pareció útil tu comentario`
  }
}

function ago(iso: string) {
  const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000)
  if (m < 1) return 'ahora'
  if (m < 60) return `hace ${m} min`
  const h = Math.floor(m / 60)
  if (h < 24) return `hace ${h} h`
  return `hace ${Math.floor(h / 24)} d`
}

/**
 * Campana de avisos del foro: respuestas a tus hilos, menciones, respuestas aceptadas y votos.
 * Pregunta cuántos hay sin leer cada minuto (solo con la pestaña visible) y al cambiar de página.
 */
export default function NotificationBell() {
  const { theme } = useTheme()
  const isDark = theme === 'dark'
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const [unread, setUnread] = useState(0)
  const [items, setItems] = useState<Item[] | null>(null)
  const [error, setError] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const panelId = useId()

  const refreshCount = useCallback(() => {
    if (document.visibilityState !== 'visible') return
    api.get<{ unread: number }>('/api/notifications/unread').then(r => setUnread(r.unread)).catch(() => {})
  }, [])

  useEffect(() => {
    refreshCount()
    const t = window.setInterval(refreshCount, POLL_MS)
    document.addEventListener('visibilitychange', refreshCount)
    return () => { window.clearInterval(t); document.removeEventListener('visibilitychange', refreshCount) }
  }, [refreshCount])
  useEffect(refreshCount, [pathname, refreshCount])

  useEffect(() => {
    if (!open) return
    setError(false)
    api.get<{ unread: number; items: Item[] }>('/api/notifications')
      .then(r => { setItems(r.items); setUnread(r.unread) })
      .catch(() => setError(true))
    const onDown = (e: MouseEvent) => { if (!wrapRef.current?.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); buttonRef.current?.focus() } }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey) }
  }, [open])

  async function markAll() {
    await api.post('/api/notifications/read', {}).catch(() => {})
    setUnread(0)
    setItems(its => its?.map(i => ({ ...i, readAt: i.readAt ?? new Date().toISOString() })) ?? null)
  }

  async function go(n: Item) {
    if (!n.readAt) {
      api.post('/api/notifications/read', { ids: [n.id] }).catch(() => {})
      setUnread(u => Math.max(0, u - 1))
    }
    setOpen(false)
    if (n.threadId) navigate(`/forum?hilo=${n.threadId}${n.commentId ? `&c=${n.commentId}` : ''}`)
  }

  const text = isDark ? '#E3EAF8' : '#0A1545'
  const muted = isDark ? '#9DB2E6' : '#3A5FBB'
  const line = isDark ? 'rgba(123,159,232,0.22)' : 'rgba(26,63,150,0.16)'
  const label = unread > 0 ? `Avisos: ${unread} sin leer` : 'Avisos'

  return (
    <div ref={wrapRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={label}
        className="relative w-9 h-9 rounded-lg flex items-center justify-center transition-colors"
        style={{ color: isDark ? '#9DB2E6' : '#1A3F96', background: open ? (isDark ? 'rgba(26,63,150,0.18)' : 'rgba(26,63,150,0.08)') : 'transparent' }}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
        {unread > 0 && (
          <span aria-hidden="true" className="absolute -top-0.5 -right-0.5 min-w-[1.125rem] h-[1.125rem] px-1 rounded-full text-[0.625rem] font-bold flex items-center justify-center"
            style={{ background: '#E5484D', color: '#fff' }}>
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>
      <p className="sr-only" aria-live="polite">{unread > 0 ? `${unread} avisos sin leer` : ''}</p>

      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label="Avisos"
          className="fixed sm:absolute left-3 right-3 sm:left-auto sm:right-0 top-[5.25rem] sm:top-full sm:mt-2 z-[60] sm:w-[24rem] rounded-2xl border overflow-hidden flex flex-col"
          style={{ background: isDark ? '#0B1838' : '#FFFFFF', borderColor: line, maxHeight: 'min(30rem, calc(100dvh - 7rem))',
            boxShadow: isDark ? '0 18px 48px rgba(0,0,0,0.55)' : '0 18px 40px rgba(26,63,150,0.18)' }}
        >
          <div className="flex items-center justify-between px-4 py-3 border-b" style={{ borderColor: line }}>
            <h2 className="text-[0.9375rem] font-semibold" style={{ color: text }}>Avisos</h2>
            {unread > 0 && (
              <button type="button" onClick={markAll} className="text-[0.75rem] font-semibold underline underline-offset-2" style={{ color: muted }}>
                Marcar todo como leído
              </button>
            )}
          </div>
          <div className="overflow-y-auto">
            {error ? (
              <p className="px-4 py-6 text-[0.8125rem]" style={{ color: muted }}>No se pudieron cargar los avisos.</p>
            ) : !items ? (
              <p className="px-4 py-6 text-[0.8125rem]" style={{ color: muted }}>Cargando…</p>
            ) : items.length === 0 ? (
              <p className="px-4 py-6 text-[0.8125rem]" style={{ color: muted }}>
                Aquí verás cuando respondan tus hilos, te mencionen con @ o marquen tu respuesta como útil.
              </p>
            ) : (
              <ul>
                {items.map(n => (
                  <li key={n.id} style={{ borderTop: `1px solid ${line}` }}>
                    <button type="button" onClick={() => go(n)} className="w-full text-left px-4 py-3 flex gap-3 items-start transition-colors"
                      style={{ background: n.readAt ? 'transparent' : (isDark ? 'rgba(37,150,190,0.10)' : 'rgba(26,63,150,0.05)') }}>
                      <span aria-hidden="true" className="mt-1.5 w-2 h-2 rounded-full shrink-0" style={{ background: n.readAt ? 'transparent' : '#2596be' }} />
                      <span className="flex-1 min-w-0">
                        <span className="block text-[0.8438rem]" style={{ color: text, fontWeight: n.readAt ? 400 : 600 }}>
                          {message(n)}{!n.readAt && <span className="sr-only"> (sin leer)</span>}
                        </span>
                        {n.excerpt && <span className="block text-[0.75rem] truncate" style={{ color: muted }}>{n.excerpt}</span>}
                        <span className="block text-[0.6875rem] mt-0.5" style={{ color: muted }}>{ago(n.createdAt)}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
