import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useTheme } from '../context/ThemeContext'
import { useAuth } from '../context/AuthContext'
import {
  A11Y_EVENT, COLOR_VISION, FONT_SIZES, TYPEFACES, cvdFilterId, ensureCvdFilters, ensureTypeface, getFontSize, getMotion, getPrefs, hasCustomA11y,
  prefersReducedMotion, resetA11y, setFontSize, setMotion, setPref, type A11yPrefs, type FontSize,
} from '../lib/a11y'

type Section = 'size' | 'color' | 'targets' | 'contrast' | 'typeface' | 'spacing' | 'links' | 'motion' | 'sound'

interface State { size: FontSize; reduce: boolean; motionAuto: boolean; prefs: A11yPrefs }
const readState = (): State => ({ size: getFontSize(), reduce: prefersReducedMotion(), motionAuto: getMotion() === 'auto', prefs: getPrefs() })

/** Colores de marca para ver cómo quedan con cada ajuste de daltonismo. */
const SWATCHES = [
  { c: '#1E5FD9', n: 'azul' }, { c: '#04BCE1', n: 'cian' }, { c: '#FDC010', n: 'amarillo' },
  { c: '#4ADE80', n: 'correcto' }, { c: '#F87171', n: 'error' },
]

function UniversalAccessIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="7.2" r="1.3" fill="currentColor" stroke="none" />
      <path d="M7.5 10h9M12 10v4.2M12 14.2l-2.4 4M12 14.2l2.4 4" />
    </svg>
  )
}

/**
 * Menú "Accesibilidad" del encabezado. En pantallas anchas: categorías a la izquierda y sus
 * opciones a la derecha. En el celular: lista de categorías y, al tocar una, sus opciones.
 * Es una divulgación (botón + panel), no un menú ARIA: se recorre con Tab; Escape cierra.
 */
export default function AccessibilityMenu({ showLabel = false }: { showLabel?: boolean }) {
  const { theme } = useTheme()
  const { token } = useAuth()
  const location = useLocation()
  const isDark = theme === 'dark'
  const [open, setOpen] = useState(false)
  const [section, setSection] = useState<Section | null>(null)
  const [st, setSt] = useState<State>(readState)
  const [narrow, setNarrow] = useState(() => window.innerWidth < 640)
  const wrapRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const panelId = useId()

  useEffect(() => {
    const sync = () => setSt(readState())
    const onResize = () => setNarrow(window.innerWidth < 640)
    window.addEventListener(A11Y_EVENT, sync)
    window.addEventListener('resize', onResize)
    return () => { window.removeEventListener(A11Y_EVENT, sync); window.removeEventListener('resize', onResize) }
  }, [])

  useEffect(() => {
    if (!open) return
    ensureCvdFilters() // para las vistas previas de daltonismo
    const onDown = (e: MouseEvent) => { if (!wrapRef.current?.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      // En el celular, Escape primero vuelve a la lista
      if (narrow && section) { setSection(null); return }
      setOpen(false); buttonRef.current?.focus()
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey) }
  }, [open, narrow, section])

  // Las vistas previas de "Tipo de letra" necesitan sus fuentes
  useEffect(() => {
    if (section === 'typeface') { ensureTypeface('legible'); ensureTypeface('lexend') }
  }, [section])

  const toggle = () => {
    setOpen(o => {
      if (!o) setSection(narrow ? null : 'size')
      return !o
    })
  }

  // ── Paleta ──
  const text = isDark ? '#E3EAF8' : '#0A1545'
  const muted = isDark ? '#9DB2E6' : '#3A5FBB'
  const accent = isDark ? '#2596be' : '#1A3F96'
  const line = isDark ? 'rgba(123,159,232,0.22)' : 'rgba(26,63,150,0.16)'
  const panelBg = isDark ? '#0B1838' : '#FFFFFF'
  const listBg = isDark ? '#08122B' : '#F3F6FD'
  const selBg = isDark ? 'rgba(37,150,190,0.16)' : 'rgba(26,63,150,0.08)'

  const p = st.prefs
  const sizeLabel = FONT_SIZES.find(f => f.id === st.size)!.label
  const sections: { id: Section; label: string; value: string; icon: ReactNode }[] = [
    { id: 'size', label: 'Tamaño de letra', value: sizeLabel, icon: <span className="font-display text-[0.9375rem] leading-none">Aa</span> },
    { id: 'color', label: 'Daltonismo', value: COLOR_VISION.find(c => c.id === p.colorVision)!.name, icon: <IconEye /> },
    { id: 'targets', label: 'Botones más grandes', value: p.largeTargets ? 'Sí' : 'No', icon: <IconTarget /> },
    { id: 'contrast', label: 'Contraste', value: p.highContrast ? 'Alto' : 'Normal', icon: <IconContrast /> },
    { id: 'typeface', label: 'Tipo de letra', value: TYPEFACES.find(t => t.id === p.typeface)!.name, icon: <span className="font-display text-[0.9375rem] leading-none italic">f</span> },
    { id: 'spacing', label: 'Espacio en el texto', value: p.wideSpacing ? 'Amplio' : 'Normal', icon: <IconSpacing /> },
    { id: 'links', label: 'Subrayar enlaces', value: p.underlineLinks ? 'Sí' : 'No', icon: <span className="underline underline-offset-2 text-[0.8125rem] font-semibold leading-none">ab</span> },
    { id: 'motion', label: 'Animaciones', value: st.reduce ? 'Reducidas' : 'Normales', icon: <IconMotion /> },
    { id: 'sound', label: 'Sonidos', value: p.muteSounds ? 'Silenciados' : 'Activados', icon: <IconSound /> },
  ]

  // ── Piezas de las opciones ──
  // Funciones (no componentes) para que React no vuelva a montar los botones y no se pierda el foco
  const choice = ({ key, selected, onClick, title, detail, children }: {
    key: string; selected: boolean; onClick: () => void; title: string; detail?: string; children?: ReactNode
  }) => (
    <button
      key={key}
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className="w-full text-left rounded-xl border px-3.5 py-2.5 transition-colors flex items-center gap-3"
      style={{ borderColor: selected ? accent : line, background: selected ? selBg : 'transparent' }}
    >
      <span className="w-4 h-4 rounded-full border-2 shrink-0 flex items-center justify-center" style={{ borderColor: selected ? accent : muted }}>
        {selected && <span className="w-2 h-2 rounded-full" style={{ background: accent }} />}
      </span>
      <span className="flex-1 min-w-0">
        <span className="block text-[0.875rem] font-semibold" style={{ color: text }}>{title}</span>
        {detail && <span className="block text-[0.75rem]" style={{ color: muted }}>{detail}</span>}
        {children}
      </span>
    </button>
  )

  const onOff = ({ value, onChange, on, off, onDetail, offDetail }: {
    value: boolean; onChange: (v: boolean) => void; on: string; off: string; onDetail?: string; offDetail?: string
  }) => (
    <div className="space-y-2">
      {choice({ key: 'off', selected: !value, onClick: () => onChange(false), title: off, detail: offDetail })}
      {choice({ key: 'on', selected: value, onClick: () => onChange(true), title: on, detail: onDetail })}
    </div>
  )

  const detail = (s: Section) => {
    switch (s) {
      case 'size':
        return (
          <div className="grid grid-cols-4 gap-2">
            {FONT_SIZES.map(f => {
              const on = st.size === f.id
              return (
                <button key={f.id} type="button" onClick={() => setFontSize(f.id)} aria-pressed={on}
                  aria-label={`Letra ${f.name.toLowerCase()}`}
                  className="rounded-xl border py-3 flex flex-col items-center gap-1 transition-colors"
                  style={{ borderColor: on ? accent : line, background: on ? accent : 'transparent', color: on ? '#fff' : text }}>
                  <span className="font-semibold leading-none" style={{ fontSize: { sm: '0.875rem', md: '1rem', lg: '1.1875rem', xl: '1.375rem' }[f.id] }}>
                    {f.label === 'A−' ? '-A' : f.label}
                  </span>
                  <span className="text-[0.6875rem]" style={{ color: on ? '#fff' : muted }}>{f.percent}</span>
                </button>
              )
            })}
          </div>
        )
      case 'color':
        return (
          <div className="space-y-2">
            {COLOR_VISION.map(c => {
              const id = cvdFilterId(c.id)
              return (
                choice({
                  key: c.id, selected: p.colorVision === c.id, onClick: () => setPref('colorVision', c.id), title: c.name, detail: c.detail,
                  // Vista previa de los colores de RutSeg con ese ajuste
                  children: (
                    <span className="flex gap-1 mt-1.5" aria-hidden="true" style={{ filter: id && p.colorVision !== c.id ? `url(#${id})` : undefined }}>
                      {SWATCHES.map(sw => <span key={sw.n} title={sw.n} className="w-5 h-3 rounded-sm" style={{ background: sw.c }} />)}
                    </span>
                  ),
                })
              )
            })}
            <p className="text-[0.75rem] pt-1" style={{ color: muted }}>
              Corrige los colores de toda la página para que se distingan mejor. Correcto e incorrecto siempre llevan también ✓ y ✗.
            </p>
          </div>
        )
      case 'targets':
        return onOff({ value: p.largeTargets, onChange: v => setPref('largeTargets', v), off: 'Tamaño normal', on: 'Más grandes',
          onDetail: 'Botones, casillas y enlaces de al menos 44 × 44 px: más fáciles de tocar' })
      case 'contrast':
        return onOff({ value: p.highContrast, onChange: v => setPref('highContrast', v), off: 'Normal', on: 'Alto',
          offDetail: 'Ya cumple el contraste mínimo (WCAG AA)', onDetail: 'Textos secundarios y bordes más marcados, sin oscurecer el fondo' })
      case 'typeface':
        return (
          <div className="space-y-2">
            {TYPEFACES.map(t => (
              choice({
                key: t.id, selected: p.typeface === t.id, onClick: () => setPref('typeface', t.id), title: t.name, detail: t.detail,
                children: <span className="block text-[1rem] mt-1" style={{ color: text, fontFamily: t.family }}>Aprende ciberseguridad 123</span>,
              })
            ))}
          </div>
        )
      case 'spacing':
        return onOff({ value: p.wideSpacing, onChange: v => setPref('wideSpacing', v), off: 'Normal', on: 'Amplio',
          onDetail: 'Más espacio entre líneas, letras y palabras' })
      case 'links':
        return onOff({ value: p.underlineLinks, onChange: v => setPref('underlineLinks', v), off: 'Solo color', on: 'Subrayados',
          onDetail: 'Todos los enlaces del texto llevan línea debajo' })
      case 'motion':
        return (
          <div className="space-y-2">
            {onOff({ value: st.reduce, onChange: v => setMotion(v ? 'reduce' : 'full'), off: 'Normales', on: 'Reducidas',
              onDetail: 'Sin movimientos, destellos ni transiciones' })}
            <p className="text-[0.75rem]" style={{ color: muted }}>
              {st.motionAuto ? 'Ahora sigue la opción de tu sistema.' : 'Elegido por ti.'}
            </p>
          </div>
        )
      case 'sound':
        return onOff({ value: p.muteSounds, onChange: v => setPref('muteSounds', v), off: 'Activados', on: 'Silenciados',
          offDetail: 'Sonidos cortos al responder en los labs y al registrarte', onDetail: 'Sin sonidos; los resultados se siguen viendo en pantalla' })
    }
  }

  const current = sections.find(s => s.id === section)

  return (
    <div ref={wrapRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label="Accesibilidad"
        className={`h-9 rounded-lg flex items-center justify-center gap-2 text-[0.875rem] font-medium transition-colors ${showLabel ? 'w-9 xl:w-auto xl:px-2.5' : 'w-9'}`}
        style={{
          color: isDark ? '#9DB2E6' : '#1A3F96',
          background: open ? (isDark ? 'rgba(26,63,150,0.18)' : 'rgba(26,63,150,0.08)') : 'transparent',
        }}
      >
        <UniversalAccessIcon />
        {showLabel && <span className="hidden xl:inline">Accesibilidad</span>}
        {showLabel && (
          <svg className="hidden xl:block" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true"
            style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .15s' }}>
            <polyline points="6 9 12 15 18 9" />
          </svg>
        )}
      </button>

      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label="Accesibilidad"
          className={narrow
            ? 'fixed left-3 right-3 top-[5.25rem] z-[60] rounded-2xl border overflow-hidden'
            : 'absolute right-0 top-full mt-2 z-[60] rounded-2xl border overflow-hidden flex'}
          style={{
            background: panelBg, borderColor: line,
            boxShadow: isDark ? '0 18px 48px rgba(0,0,0,0.55)' : '0 18px 40px rgba(26,63,150,0.18)',
            width: narrow ? undefined : '36rem',
            maxHeight: narrow ? 'calc(100dvh - 6.5rem)' : 'min(36rem, calc(100dvh - 7rem))',
          }}
        >
          {/* Lista de categorías (en el celular se oculta al entrar a una) */}
          {(!narrow || !section) && (
            <div className={`${narrow ? 'w-full' : 'w-[15rem] shrink-0 border-r'} flex flex-col`} style={{ background: listBg, borderColor: line }}>
              <p className="px-4 pt-4 pb-2 font-mono text-[0.6875rem] tracking-[0.18em] uppercase" style={{ color: muted }}>
                Accesibilidad
              </p>
              <ul className="flex-1 overflow-y-auto px-2 pb-2 space-y-0.5">
                {sections.map(s => {
                  const on = !narrow && section === s.id
                  return (
                    <li key={s.id}>
                      <button
                        type="button"
                        onClick={() => setSection(s.id)}
                        aria-current={on ? 'true' : undefined}
                        className="w-full flex items-center gap-3 px-2.5 py-2 rounded-lg text-left transition-colors"
                        style={{ background: on ? selBg : 'transparent' }}
                      >
                        <span className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ color: on ? accent : muted, border: `1px solid ${on ? accent : line}` }}>
                          {s.icon}
                        </span>
                        <span className="flex-1 min-w-0">
                          <span className="block text-[0.8438rem] font-semibold truncate" style={{ color: text }}>{s.label}</span>
                          <span className="block text-[0.75rem] truncate" style={{ color: muted }}>{s.value}</span>
                        </span>
                        <span aria-hidden="true" className="text-[0.875rem]" style={{ color: on ? accent : muted }}>›</span>
                      </button>
                    </li>
                  )
                })}
              </ul>
              <div className="px-4 py-3 border-t flex items-center justify-between gap-2" style={{ borderColor: line }}>
                <span className="text-[0.6875rem]" style={{ color: muted }}>
                  {token ? 'Se guarda en tu cuenta y en tus otros equipos' : 'Se guarda en este navegador'}
                </span>
                {hasCustomA11y() && (
                  <button type="button" onClick={resetA11y} className="text-[0.75rem] font-semibold underline underline-offset-2" style={{ color: accent }}>
                    Restablecer
                  </button>
                )}
              </div>
              <div className="px-4 pb-3">
                <Link to="/accesibilidad#reportar" state={{ desde: location.pathname }} onClick={() => setOpen(false)} className="text-[0.75rem] underline underline-offset-2" style={{ color: accent }}>
                  ¿Algo no te funciona? Cuéntanos
                </Link>
              </div>
            </div>
          )}

          {/* Opciones de la categoría elegida, a la derecha */}
          {current && (
            <section className="flex-1 min-w-0 flex flex-col" aria-labelledby={`${panelId}-titulo`}>
              <div className="flex items-center gap-2 px-4 pt-4 pb-3">
                {narrow && (
                  <button type="button" onClick={() => setSection(null)} aria-label="Volver a las categorías"
                    className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ color: text, border: `1px solid ${line}` }}>‹</button>
                )}
                <h2 id={`${panelId}-titulo`} className="text-[0.9375rem] font-semibold" style={{ color: text }}>{current.label}</h2>
              </div>
              <div className="flex-1 overflow-y-auto px-4 pb-4">{detail(current.id)}</div>
            </section>
          )}
        </div>
      )}
    </div>
  )
}

function IconEye() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" />
    </svg>
  )
}
function IconTarget() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M9 11V5a2 2 0 1 1 4 0v5" /><path d="M13 10a2 2 0 1 1 4 0v1a2 2 0 1 1 4 0v4a6 6 0 0 1-6 6h-2a6 6 0 0 1-5-2.7L5 14a2 2 0 0 1 3.2-2.4L9 13" />
    </svg>
  )
}
function IconContrast() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <circle cx="12" cy="12" r="9" /><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" />
    </svg>
  )
}
function IconSpacing() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  )
}
function IconSound() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M11 5 6 9H2v6h4l5 4V5z" /><path d="M15.5 8.5a5 5 0 0 1 0 7" /><path d="M19 5a10 10 0 0 1 0 14" />
    </svg>
  )
}

function IconMotion() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M3 12h4l3-8 4 16 3-8h4" />
    </svg>
  )
}
