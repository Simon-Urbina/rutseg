import { useSyncExternalStore } from 'react'

/**
 * Preferencias de accesibilidad guardadas en el navegador (menú "Accesibilidad" del encabezado).
 *
 * - Tamaño de letra: todo el texto está en rem, así que basta cambiar el tamaño base de <html>.
 * - Animaciones: siguen al sistema (prefers-reduced-motion) hasta que la persona elija.
 * - Daltonismo: un filtro de corrección (daltonización) sobre toda la página, que pasa la
 *   información de color que la persona no distingue a los canales que sí ve.
 * - Contraste alto (textos secundarios y bordes más marcados, sin oscurecer el fondo), botones
 *   grandes, tipo de letra, espaciado y subrayar enlaces: clases o
 *   atributos en <html> que aplica index.css (sección "MODOS DE ACCESIBILIDAD").
 */
export type FontSize = 'sm' | 'md' | 'lg' | 'xl'
export type MotionPref = 'auto' | 'reduce' | 'full'
export type ColorVision = 'none' | 'protan' | 'deutan' | 'tritan'
export type Typeface = 'rutseg' | 'legible' | 'lexend'

export interface A11yPrefs {
  colorVision: ColorVision
  highContrast: boolean
  largeTargets: boolean
  typeface: Typeface
  wideSpacing: boolean
  underlineLinks: boolean
  /** Silencia los sonidos de los labs y del registro (§11). */
  muteSounds: boolean
}

export const FONT_SIZES: { id: FontSize; label: string; name: string; percent: string }[] = [
  { id: 'sm', label: 'A−', name: 'Pequeño', percent: '87.5%' },
  { id: 'md', label: 'A', name: 'Normal', percent: '100%' },
  { id: 'lg', label: 'A+', name: 'Grande', percent: '115%' },
  { id: 'xl', label: 'A++', name: 'Muy grande', percent: '130%' },
]

export const COLOR_VISION: { id: ColorVision; name: string; detail: string }[] = [
  { id: 'none', name: 'Sin ajuste', detail: 'Los colores originales' },
  { id: 'protan', name: 'Protanopía', detail: 'Cuesta ver el rojo' },
  { id: 'deutan', name: 'Deuteranopía', detail: 'Cuesta ver el verde (la más común)' },
  { id: 'tritan', name: 'Tritanopía', detail: 'Cuesta ver el azul y el amarillo' },
]

export const TYPEFACES: { id: Typeface; name: string; detail: string; family: string }[] = [
  { id: 'rutseg', name: 'RutSeg', detail: 'La letra de siempre', family: "'DM Sans', sans-serif" },
  { id: 'legible', name: 'Atkinson Hyperlegible', detail: 'Pensada para baja visión', family: "'Atkinson Hyperlegible', sans-serif" },
  { id: 'lexend', name: 'Lexend', detail: 'Más espaciada; ayuda a algunas personas con dislexia', family: "'Lexend', sans-serif" },
]

/**
 * Matrices de daltonización (feColorMatrix, en RGB lineal): C = I + E·(I − S), con S la
 * simulación de Machado et al. (2009, severidad 1) y E la que reparte el error en los
 * canales visibles. Ver docs/Documentacion/Documentacion-Frontend.md (Accesibilidad).
 */
const CVD_MATRICES: Record<Exclude<ColorVision, 'none'>, string> = {
  protan: '1 0 0 0 0  0.4789 0.4769 0.0442 0 0  0.5973 -0.6887 1.0914 0 0  0 0 0 1 0',
  deutan: '1 0 0 0 0  0.1628 0.725 0.1122 0 0  0.4547 -0.6454 1.1907 0 0  0 0 0 1 0',
  tritan: '0.9967 -0.484 0.4873 0 0  -0.0033 0.516 0.4873 0 0  0 0 1 0 0  0 0 0 1 0',
}
export const cvdFilterId = (cv: ColorVision) => (cv === 'none' ? null : `rutseg-cvd-${cv}`)

const DEFAULT_PREFS: A11yPrefs = {
  colorVision: 'none', highContrast: false, largeTargets: false,
  typeface: 'rutseg', wideSpacing: false, underlineLinks: false, muteSounds: false,
}

const FONT_KEY = 'a11y_font_size'
const MOTION_KEY = 'a11y_motion'
const PREFS_KEY = 'a11y_prefs'
export const A11Y_EVENT = 'rutseg:a11y'
/** Solo cuando la persona cambia algo en el menú (no al aplicar): lo escucha la sincronización con el perfil. */
export const A11Y_CHANGE_EVENT = 'rutseg:a11y-change'

const systemReduce = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

function read(key: string): string | null {
  try { return localStorage.getItem(key) } catch { return null }
}
function write(key: string, value: string) {
  try { localStorage.setItem(key, value) } catch { /* modo privado: solo para esta visita */ }
}
function remove(key: string) {
  try { localStorage.removeItem(key) } catch { /* nada */ }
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

export function getPrefs(): A11yPrefs {
  try {
    const saved = JSON.parse(read(PREFS_KEY) ?? '{}') as Partial<A11yPrefs>
    const p = { ...DEFAULT_PREFS, ...saved }
    if (!COLOR_VISION.some(c => c.id === p.colorVision)) p.colorVision = 'none'
    if (!TYPEFACES.some(t => t.id === p.typeface)) p.typeface = 'rutseg'
    return p
  } catch {
    return { ...DEFAULT_PREFS }
  }
}

/** Filtros SVG de daltonización, una sola vez por página. */
export function ensureCvdFilters() {
  if (document.getElementById('rutseg-cvd-filters')) return
  const ns = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(ns, 'svg')
  svg.id = 'rutseg-cvd-filters'
  svg.setAttribute('aria-hidden', 'true')
  svg.setAttribute('focusable', 'false')
  svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden'
  for (const [cv, values] of Object.entries(CVD_MATRICES)) {
    const filter = document.createElementNS(ns, 'filter')
    filter.id = `rutseg-cvd-${cv}`
    const m = document.createElementNS(ns, 'feColorMatrix')
    m.setAttribute('type', 'matrix')
    m.setAttribute('values', values)
    filter.appendChild(m)
    svg.appendChild(filter)
  }
  document.body.appendChild(svg)
}

/** Fuentes alternativas: se cargan solo si alguien las elige. */
export function ensureTypeface(t: Typeface) {
  if (t === 'rutseg' || document.getElementById(`rutseg-font-${t}`)) return
  const link = document.createElement('link')
  link.id = `rutseg-font-${t}`
  link.rel = 'stylesheet'
  link.href = t === 'legible'
    ? 'https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:ital,wght@0,400;0,700;1,400&display=swap'
    : 'https://fonts.googleapis.com/css2?family=Lexend:wght@300;400;500;600;700&display=swap'
  document.head.appendChild(link)
}

export function applyA11y() {
  const html = document.documentElement
  const p = getPrefs()
  html.style.fontSize = FONT_SIZES.find(f => f.id === getFontSize())!.percent
  html.classList.toggle('reduce-motion', prefersReducedMotion())
  html.classList.toggle('a11y-high-contrast', p.highContrast)
  html.classList.toggle('a11y-large-targets', p.largeTargets)
  html.classList.toggle('a11y-wide-spacing', p.wideSpacing)
  html.classList.toggle('a11y-underline-links', p.underlineLinks)
  if (p.typeface === 'rutseg') html.removeAttribute('data-typeface')
  else { ensureTypeface(p.typeface); html.setAttribute('data-typeface', p.typeface) }

  // Daltonismo: un `filter` en <html> (en la raíz no rompe los elementos fijos). El contraste alto
  // no usa filtro (oscurecería el fondo): sube los textos secundarios y los bordes en index.css.
  const id = cvdFilterId(p.colorVision)
  if (id) ensureCvdFilters()
  html.style.filter = id ? `url(#${id})` : ''

  window.dispatchEvent(new Event(A11Y_EVENT))
}

const changed = () => window.dispatchEvent(new Event(A11Y_CHANGE_EVENT))

export function setFontSize(size: FontSize) { write(FONT_KEY, size); applyA11y(); changed() }
export function setMotion(pref: MotionPref) { write(MOTION_KEY, pref); applyA11y(); changed() }
export function setPref<K extends keyof A11yPrefs>(key: K, value: A11yPrefs[K]) {
  write(PREFS_KEY, JSON.stringify({ ...getPrefs(), [key]: value }))
  applyA11y()
  changed()
}

/** Todo lo del menú en un solo objeto plano: es lo que se guarda en el perfil (§11). */
export type A11ySnapshot = A11yPrefs & { fontSize: FontSize; motion: MotionPref }
export function exportA11y(): A11ySnapshot {
  return { fontSize: getFontSize(), motion: getMotion(), ...getPrefs() }
}
/** Aplica lo que venga del perfil (los valores desconocidos se ignoran) sin avisar de un cambio. */
export function importA11y(s: Partial<Record<string, unknown>>) {
  const { fontSize, motion, ...rest } = s
  if (FONT_SIZES.some(f => f.id === fontSize)) write(FONT_KEY, fontSize as string); else remove(FONT_KEY)
  if (motion === 'reduce' || motion === 'full') write(MOTION_KEY, motion); else remove(MOTION_KEY)
  const prefs: Partial<A11yPrefs> = {}
  for (const k of Object.keys(DEFAULT_PREFS) as (keyof A11yPrefs)[]) {
    if (k in rest && typeof rest[k] === typeof DEFAULT_PREFS[k]) (prefs as Record<string, unknown>)[k] = rest[k]
  }
  write(PREFS_KEY, JSON.stringify(prefs))
  applyA11y()
}

/** ¿Hay algo distinto de lo normal? (para mostrar "Restablecer"). */
export function hasCustomA11y(): boolean {
  const p = getPrefs()
  return getFontSize() !== 'md' || getMotion() !== 'auto'
    || (Object.keys(DEFAULT_PREFS) as (keyof A11yPrefs)[]).some(k => p[k] !== DEFAULT_PREFS[k])
}
export function resetA11y() {
  remove(FONT_KEY); remove(MOTION_KEY); remove(PREFS_KEY)
  applyA11y()
  changed()
}

/** Aplica al cargar y sigue los cambios del sistema mientras la preferencia sea "auto". */
export function initA11y() {
  applyA11y()
  window.matchMedia?.('(prefers-reduced-motion: reduce)').addEventListener?.('change', applyA11y)
}

/** ¿Están silenciados los sonidos? Se actualiza al cambiar la preferencia. */
export function useSoundsMuted(): boolean {
  return useSyncExternalStore(
    cb => { window.addEventListener(A11Y_EVENT, cb); return () => window.removeEventListener(A11Y_EVENT, cb) },
    () => getPrefs().muteSounds,
    () => false,
  )
}
