import { useSyncExternalStore } from 'react'

/** Lo que el navegador deja hacer para instalar RutSeg como app (§10). */
type BeforeInstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }

let deferred: BeforeInstallPrompt | null = null
let installed = false
const listeners = new Set<() => void>()
const emit = () => listeners.forEach(l => l())

const supportsWebInstall = () => typeof (Navigator.prototype as { install?: unknown }).install === 'function'
const isStandalone = () => typeof window !== 'undefined' && window.matchMedia?.('(display-mode: standalone)').matches

/** Registra el service worker y escucha el aviso de instalación. Se llama una vez, antes del primer render. */
export function initInstallApp() {
  if (typeof window === 'undefined') return
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault()   // el botón propio decide cuándo mostrar el diálogo del navegador
    deferred = e as BeforeInstallPrompt
    emit()
  })
  window.addEventListener('appinstalled', () => { installed = true; deferred = null; emit() })
  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    window.addEventListener('load', () => { navigator.serviceWorker.register(`/sw.js?v=${__BUILD_ID__}`).catch(() => {}) })
  }
}

/** true si hay una forma real de instalar desde un botón (y no se está usando ya como app). */
export function useCanInstallApp(): boolean {
  return useSyncExternalStore(
    cb => { listeners.add(cb); return () => listeners.delete(cb) },
    () => !installed && !isStandalone() && (supportsWebInstall() || deferred !== null),
    () => false,
  )
}

/** Abre el diálogo de instalación del navegador. Llamar directo desde el clic (necesita el gesto). */
export async function installApp(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
  if (supportsWebInstall()) {
    try {
      await (navigator as Navigator & { install: () => Promise<unknown> }).install()
      installed = true; emit()
      return 'accepted'
    } catch (err) {
      if ((err as Error).name === 'AbortError') return 'dismissed'
      throw err
    }
  }
  const ev = deferred
  if (!ev) return 'unavailable'
  deferred = null   // el aviso sirve una sola vez
  emit()
  await ev.prompt()
  const { outcome } = await ev.userChoice
  if (outcome === 'accepted') { installed = true; emit() }
  return outcome
}
