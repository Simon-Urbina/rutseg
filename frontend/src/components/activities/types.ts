export type ActivityType = 'terminal' | 'code_review' | 'classify' | 'order' | 'http' | 'log' | 'packets' | 'memory'

export interface AttemptResponse {
  isCorrect: boolean
  feedback: string
  generatedResponse: string | null
  alreadyCompleted?: boolean
  nearMiss?: string | null
  hint?: string | null
  details?: Record<string, unknown> | null
}

export interface Palette {
  panel: string
  surface: string
  text: string
  muted: string
  faint: string
  border: string
  accent: string
  ok: string
  bad: string
  code: string
  selected: string
}

export function palette(isDark: boolean): Palette {
  return isDark
    ? { panel: '#0B1633', surface: '#0F1D40', text: '#EEF3FC', muted: '#9DB4EA', faint: '#5C7BC4', border: 'rgba(91,124,212,0.35)', accent: '#2596be', ok: '#4ade80', bad: '#f87171', code: '#070F24', selected: 'rgba(37,150,190,0.22)' }
    : { panel: '#FFFFFF', surface: '#F4F7FD', text: '#0A1545', muted: '#2451C8', faint: '#5A73B5', border: 'rgba(26,63,150,0.20)', accent: '#1A3F96', ok: '#2E7D46', bad: '#B23B3B', code: '#F4F7FD', selected: 'rgba(26,63,150,0.10)' }
}

/** Lo que cada componente le entrega al panel para enviarlo al servidor. */
export interface ActivityBodyProps {
  config: Record<string, any>
  isDark: boolean
  pal: Palette
  busy: boolean
  done: boolean
  /** Envía un intento; devuelve la respuesta del servidor. */
  submit: (payload: Record<string, unknown>) => Promise<AttemptResponse | null>
  last: AttemptResponse | null
}
