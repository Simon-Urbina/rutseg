/**
 * Preferencias de accesibilidad guardadas en el navegador: tamaño de letra y animaciones.
 * Todo el texto de la página está en rem, así que basta cambiar el tamaño base de <html>.
 * "Reducir animaciones" sigue al sistema (prefers-reduced-motion) hasta que la persona elija.
 */
export type FontSize = 'sm' | 'md' | 'lg' | 'xl'
export type MotionPref = 'auto' | 'reduce' | 'full'

export const FONT_SIZES: { id: FontSize; label: string; name: string; percent: string }[] = [
  { id: 'sm', label: 'A−', name: 'Pequeño', percent: '87.5%' },
  { id: 'md', label: 'A', name: 'Normal', percent: '100%' },
  { id: 'lg', label: 'A+', name: 'Grande', percent: '115%' },
  { id: 'xl', label: 'A++', name: 'Muy grande', percent: '130%' },
]

const FONT_KEY = 'a11y_font_size'
const MOTION_KEY = 'a11y_motion'
const systemReduce = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

function read(key: string): string | null {
  try { return localStorage.getItem(key) } catch { return null }
}
function write(key: string, value: string) {
  try { localStorage.setItem(key, value) } catch { /* modo privado: solo para esta visita */ }
}

export function getFontSize(): FontSize {
  const v = read(FONT_KEY)
  return FONT_SIZES.some(f => f.id === v) ? (v as FontSize) : 'md'
}
export function getMotion(): MotionPref {
  const v = read(MOTION_KEY)
  return v === 'reduce' || v === 'full' ? v : 'auto'
}
/** ¿Hay que evitar animaciones ahora? (la elección de la persona, o la del sistema). */
export function prefersReducedMotion(): boolean {
  const m = getMotion()
  return m === 'reduce' || (m === 'auto' && !!systemReduce())
}

export function applyA11y() {
  const html = document.documentElement
  html.style.fontSize = FONT_SIZES.find(f => f.id === getFontSize())!.percent
  html.classList.toggle('reduce-motion', prefersReducedMotion())
}

export function setFontSize(size: FontSize) { write(FONT_KEY, size); applyA11y() }
export function setMotion(pref: MotionPref) { write(MOTION_KEY, pref); applyA11y() }

/** Aplica al cargar y sigue los cambios del sistema mientras la preferencia sea "auto". */
export function initA11y() {
  applyA11y()
  window.matchMedia?.('(prefers-reduced-motion: reduce)').addEventListener?.('change', applyA11y)
}
