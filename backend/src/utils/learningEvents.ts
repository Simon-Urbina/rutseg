/**
 * Eventos de uso que manda el navegador (§6). Solo se aceptan tres tipos y solo los campos
 * conocidos: lo demás se descarta en silencio. Nunca se guarda texto escrito por la persona.
 * `hint_shown` no está aquí: lo registra el servidor cuando decide mostrar la pista.
 */
export const MAX_BATCH = 20
export const MAX_LAB_SECONDS = 3600
const MAX_PAGE = 60
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export type ClientEvent =
  | { type: 'lab_time'; laboratoryId: string; seconds: number }
  | { type: 'terminal_opened'; activityId: string }
  | { type: 'uchi_question'; page: string; laboratoryId?: string }

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const uuid = (v: unknown): string | null => (typeof v === 'string' && UUID_RE.test(v) ? v.toLowerCase() : null)

function parseOne(raw: unknown): ClientEvent | null {
  if (!isObj(raw)) return null
  switch (raw.type) {
    case 'lab_time': {
      const laboratoryId = uuid(raw.laboratoryId)
      const seconds = typeof raw.seconds === 'number' && Number.isFinite(raw.seconds) ? Math.floor(raw.seconds) : NaN
      if (!laboratoryId || !(seconds >= 1 && seconds <= MAX_LAB_SECONDS)) return null
      return { type: 'lab_time', laboratoryId, seconds }
    }
    case 'terminal_opened': {
      const activityId = uuid(raw.activityId)
      return activityId ? { type: 'terminal_opened', activityId } : null
    }
    case 'uchi_question': {
      const page = typeof raw.page === 'string' ? raw.page.slice(0, MAX_PAGE) : ''
      if (!page) return null
      const laboratoryId = uuid(raw.laboratoryId)
      return laboratoryId ? { type: 'uchi_question', page, laboratoryId } : { type: 'uchi_question', page }
    }
    default:
      return null
  }
}

export function parseEventBatch(body: unknown): { events: ClientEvent[]; dropped: number } {
  const list = isObj(body) && Array.isArray(body.events) ? body.events : []
  const events: ClientEvent[] = []
  let dropped = 0
  for (const raw of list) {
    const e = events.length < MAX_BATCH ? parseOne(raw) : null
    if (e) events.push(e)
    else dropped++
  }
  return { events, dropped }
}
