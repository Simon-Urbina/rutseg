// Eventos de uso para las analíticas del panel (§6): tiempo dentro del lab, terminal abierta y
// preguntas a Uchi (nunca el texto). Se mandan en lote a /api/events. Nunca rompen nada: si
// algo falla, se ignora. Sin sesión no se registra nada.
// Modern Web Guidance: fetchLater() con activateAfter para agrupar y entregar aunque la persona
// cierre la pestaña; donde no existe, fetch con keepalive al ocultar la página.
import { useEffect } from 'react'

export type ClientEvent =
  | { type: 'lab_time'; laboratoryId: string; seconds: number }
  | { type: 'terminal_opened'; activityId: string }
  | { type: 'uchi_question'; page: string; laboratoryId?: string }

const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'
const ENDPOINT = `${BASE_URL}/api/events`
const BATCH_WINDOW = 30_000
const MAX_BATCH = 20
const MAX_LAB_SECONDS = 3600

type FetchLaterResult = { activated: boolean }
type FetchLater = (url: string, init: RequestInit & { activateAfter?: number }) => FetchLaterResult
const fetchLater = (globalThis as { fetchLater?: FetchLater }).fetchLater

let queue: ClientEvent[] = []
let pending: { controller: AbortController; result: FetchLaterResult } | null = null
let timer: ReturnType<typeof setTimeout> | null = null

function token(): string | null {
  try { return localStorage.getItem('token') } catch { return null }
}

function request(events: ClientEvent[], t: string): RequestInit {
  return {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${t}` },
    body: JSON.stringify({ events }),
  }
}

/** Manda ya lo que haya en la cola (al llenarse o al ocultarse la página sin fetchLater). */
export function flushEvents(): void {
  const t = token()
  if (pending) { pending.controller.abort(); pending = null }
  if (timer) { clearTimeout(timer); timer = null }
  if (!t || queue.length === 0) { queue = []; return }
  const events = queue
  queue = []
  try { void fetch(ENDPOINT, { ...request(events, t), keepalive: true }).catch(() => {}) } catch { /* se ignora */ }
}

function schedule(t: string): void {
  if (fetchLater) {
    if (pending) pending.controller.abort()
    const controller = new AbortController()
    try {
      const result = fetchLater(ENDPOINT, { ...request(queue, t), signal: controller.signal, activateAfter: BATCH_WINDOW })
      pending = { controller, result }
    } catch { flushEvents() }
    return
  }
  if (!timer) timer = setTimeout(flushEvents, BATCH_WINDOW)
}

export function trackEvent(e: ClientEvent): void {
  const t = token()
  if (!t) return
  // Si el lote programado ya salió, se empieza uno nuevo
  if (pending?.result.activated) { pending = null; queue = [] }
  queue.push(e)
  if (queue.length >= MAX_BATCH) flushEvents()
  else schedule(t)
}

if (typeof window !== 'undefined' && !fetchLater) {
  // Sin fetchLater: al ocultar o cerrar la página se manda lo pendiente con keepalive
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushEvents() })
  window.addEventListener('pagehide', flushEvents)
}

/**
 * Milisegundos con la página visible entre `start` y ahora (relojes de performance.now()).
 * Usa las entradas 'visibility-state' del Performance Timeline donde existen; si no,
 * el acumulado manual de `fallback`.
 */
function foregroundSince(start: number, fallback: { visibleSince: number | null; acc: number }): number {
  const entries = typeof performance.getEntriesByType === 'function' ? performance.getEntriesByType('visibility-state') : []
  const now = performance.now()
  if (entries.length === 0) return fallback.acc + (fallback.visibleSince !== null ? now - fallback.visibleSince : 0)
  let total = 0
  for (let i = 0; i < entries.length; i++) {
    if (entries[i].name !== 'visible') continue
    const a = Math.max(entries[i].startTime, start)
    const b = i + 1 < entries.length ? entries[i + 1].startTime : now
    if (b > a) total += b - a
  }
  return total
}

/** Cuenta el tiempo con la pestaña visible dentro de un lab y lo registra al salir, al ocultarse o al cerrar. */
export function useLabTimer(laboratoryId: string | undefined): void {
  useEffect(() => {
    if (!laboratoryId) return
    let start = performance.now()
    const fallback = { visibleSince: document.visibilityState === 'visible' ? start : null as number | null, acc: 0 }

    const record = () => {
      const seconds = Math.min(MAX_LAB_SECONDS, Math.floor(foregroundSince(start, fallback) / 1000))
      start = performance.now()
      fallback.acc = 0
      fallback.visibleSince = document.visibilityState === 'visible' ? start : null
      if (seconds >= 1) trackEvent({ type: 'lab_time', laboratoryId, seconds })
    }
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        if (fallback.visibleSince !== null) { fallback.acc += performance.now() - fallback.visibleSince; fallback.visibleSince = null }
        record()
        if (!fetchLater) flushEvents()
      } else {
        fallback.visibleSince = performance.now()
      }
    }
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', record)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pagehide', record)
      record()
    }
  }, [laboratoryId])
}
