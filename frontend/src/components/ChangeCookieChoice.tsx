import { useState } from 'react'
import { CONSENT_EVENT, CONSENT_KEY } from '../lib/adsDecision'

function readConsent(): string | null {
  try { return localStorage.getItem(CONSENT_KEY) } catch { return null }
}

const LABEL: Record<string, string> = { all: '"Aceptar todo" (con anuncios)', essential: '"Solo esenciales" (sin anuncios)' }

/**
 * Cambiar la elección del aviso de cookies (§13). Borra la elección y recarga: así el aviso vuelve a
 * salir y, si ya se habían cargado anuncios, dejan de estar en la página.
 */
export default function ChangeCookieChoice() {
  const [current] = useState(readConsent)
  const reset = () => {
    try { localStorage.removeItem(CONSENT_KEY) } catch { /* sin almacenamiento */ }
    window.dispatchEvent(new Event(CONSENT_EVENT))
    window.location.reload()
  }
  return (
    <p className="mt-3 flex flex-wrap items-center gap-3">
      <span>Tu elección actual: <strong>{current ? LABEL[current] ?? current : 'todavía no has elegido'}</strong>.</span>
      <button type="button" onClick={reset} className="underline underline-offset-2 font-semibold">
        Cambiar mi elección de cookies
      </button>
    </p>
  )
}
