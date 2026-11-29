import { useEffect, useRef } from 'react'
import { useAuth } from '../context/AuthContext'
import { api } from '../lib/api'
import { A11Y_CHANGE_EVENT, exportA11y, hasCustomA11y, importA11y } from '../lib/a11y'

const SAVE_DELAY_MS = 800

/**
 * Lleva las preferencias del menú "Accesibilidad" al perfil (§11).
 * - Al iniciar sesión (o al abrir con la sesión guardada): si el perfil tiene preferencias,
 *   mandan las del perfil; si no tiene y este navegador sí, se suben las del navegador.
 * - Cada cambio en el menú se guarda en el perfil (agrupando los cambios seguidos).
 * Si el backend no responde, no pasa nada: siguen funcionando en el navegador.
 */
export default function A11yProfileSync() {
  const { token, user } = useAuth()
  const userId = user?.id ?? null
  const changedDuringLoad = useRef(false)
  const ready = useRef(false)

  useEffect(() => {
    ready.current = false
    changedDuringLoad.current = false
    if (!token || !userId) return
    let cancelled = false
    api.get<{ prefs: Record<string, unknown> | null }>('/api/users/me/accessibility')
      .then(({ prefs }) => {
        if (cancelled) return
        if (changedDuringLoad.current) {
          api.put('/api/users/me/accessibility', { prefs: exportA11y() }).catch(() => {})
        } else if (prefs) {
          importA11y(prefs)
        } else if (hasCustomA11y()) {
          api.put('/api/users/me/accessibility', { prefs: exportA11y() }).catch(() => {})
        }
      })
      .catch(() => {})
      .finally(() => { if (!cancelled) ready.current = true })
    return () => { cancelled = true }
  }, [token, userId])

  useEffect(() => {
    if (!token) return
    let timer: number | undefined
    const onChange = () => {
      if (!ready.current) { changedDuringLoad.current = true; return }
      window.clearTimeout(timer)
      timer = window.setTimeout(() => {
        api.put('/api/users/me/accessibility', { prefs: exportA11y() }).catch(() => {})
      }, SAVE_DELAY_MS)
    }
    window.addEventListener(A11Y_CHANGE_EVENT, onChange)
    return () => { window.removeEventListener(A11Y_CHANGE_EVENT, onChange); window.clearTimeout(timer) }
  }, [token])

  return null
}
