import { useEffect, useId, useRef, useState } from 'react'
import { useTheme } from '../context/ThemeContext'
import { FONT_SIZES, getFontSize, getMotion, prefersReducedMotion, setFontSize, setMotion, type FontSize } from '../lib/a11y'

/** Botón "Aa" con el tamaño de letra y la opción de reducir animaciones. */
export default function A11yMenu({ className = '' }: { className?: string }) {
  const { theme } = useTheme()
  const isDark = theme === 'dark'
  const [open, setOpen] = useState(false)
  const [size, setSize] = useState<FontSize>(getFontSize)
  const [reduce, setReduce] = useState(prefersReducedMotion)
  const ref = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const panelId = useId()

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    // Escape cierra y devuelve el foco al botón "Aa"
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); buttonRef.current?.focus() } }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey) }
  }, [open])

  const color = isDark ? '#7B9FE8' : '#1A3F96'
  const text = isDark ? '#C8D5EE' : '#0A1545'
  const accent = isDark ? '#2596be' : '#1A3F96'

  const chooseSize = (s: FontSize) => { setFontSize(s); setSize(s) }
  const toggleMotion = () => {
    const next = !reduce
    setMotion(next ? 'reduce' : 'full')
    setReduce(next)
  }

  return (
    <div ref={ref} className={`relative ${className}`}>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-label="Tamaño de letra y animaciones"
        aria-expanded={open}
        aria-controls={panelId}
        className="w-9 h-9 rounded-lg flex items-center justify-center font-display text-[0.9375rem] transition-colors"
        style={{ color, background: open ? (isDark ? 'rgba(26,63,150,0.12)' : 'rgba(26,63,150,0.08)') : 'transparent' }}
      >
        Aa
      </button>
      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label="Accesibilidad"
          className="absolute right-0 mt-2 w-64 rounded-xl border p-4 space-y-4 z-50 text-left"
          style={{
            background: isDark ? '#0A1530' : '#FFFFFF',
            borderColor: isDark ? 'rgba(26,63,150,0.35)' : 'rgba(26,63,150,0.18)',
            boxShadow: isDark ? '0 12px 32px rgba(0,0,0,0.5)' : '0 12px 28px rgba(26,63,150,0.15)',
          }}
        >
          <fieldset>
            <legend className="text-[0.8125rem] font-semibold mb-2" style={{ color: text }}>Tamaño de letra</legend>
            <div className="grid grid-cols-4 gap-1.5">
              {FONT_SIZES.map(f => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => chooseSize(f.id)}
                  aria-pressed={size === f.id}
                  aria-label={`Letra ${f.name.toLowerCase()}`}
                  className="h-10 rounded-lg border font-semibold transition-colors"
                  style={{
                    fontSize: { sm: '0.8125rem', md: '0.9375rem', lg: '1.0625rem', xl: '1.1875rem' }[f.id],
                    color: size === f.id ? '#FFFFFF' : text,
                    background: size === f.id ? accent : 'transparent',
                    borderColor: size === f.id ? accent : (isDark ? 'rgba(26,63,150,0.35)' : 'rgba(26,63,150,0.20)'),
                  }}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </fieldset>
          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <span className="text-[0.8125rem] font-semibold" style={{ color: text }}>
              Reducir animaciones
              <span className="block text-[0.75rem] font-normal" style={{ color }}>
                {getMotion() === 'auto' ? 'Siguiendo tu sistema' : 'Elegido por ti'}
              </span>
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={reduce}
              onClick={toggleMotion}
              className="relative w-11 h-6 rounded-full shrink-0 transition-colors"
              style={{ background: reduce ? accent : (isDark ? 'rgba(123,159,232,0.25)' : 'rgba(26,63,150,0.20)') }}
            >
              <span className="sr-only">Reducir animaciones</span>
              <span
                className="absolute top-0.5 w-5 h-5 rounded-full bg-white transition-transform"
                style={{ left: 2, transform: reduce ? 'translateX(20px)' : 'none' }}
              />
            </button>
          </label>
        </div>
      )}
    </div>
  )
}
