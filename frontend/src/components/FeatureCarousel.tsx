import { useEffect, useRef, useState, type ReactNode } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { useTheme } from '../context/ThemeContext'

export interface FeatureCarouselCard {
  id: string
  title: string
  kicker: string
  body: string
  icon: ReactNode
  accent: string
}

function CardChrome({ isDark, accent, children }: { isDark: boolean; accent: string; children: ReactNode }) {
  return (
    <span
      className="hud-panel h-full block"
      style={{
        background: isDark ? 'rgba(13,27,70,0.85)' : '#f8faff',
        '--hud-border': `${accent}40`,
        '--hud-border-hover': accent,
        '--hud-focus': accent,
      } as React.CSSProperties}
    >
      {children}
    </span>
  )
}

function IconBadge({ isDark, accent, icon, compact = false }: { isDark: boolean; accent: string; icon: ReactNode; compact?: boolean }) {
  return (
    <span
      className="rounded-xl flex items-center justify-center shrink-0"
      style={{
        width: compact ? 36 : 48,
        height: compact ? 36 : 48,
        background: isDark ? `${accent}26` : `${accent}14`,
        border: `1px solid ${accent}40`,
        color: accent,
      }}
    >
      {icon}
    </span>
  )
}

export function FeatureCarousel({ cards }: { cards: FeatureCarouselCard[] }) {
  const { theme } = useTheme()
  const isDark = theme === 'dark'
  const [activeId, setActiveId] = useState<string | null>(null)

  const activeCard = cards.find(c => c.id === activeId)
  const restCards = cards.filter(c => c.id !== activeId)

  // Con teclado: al abrir una tarjeta el foco pasa a su título; al cerrarla, vuelve a su botón
  const rootRef = useRef<HTMLDivElement>(null)
  const lastOpened = useRef<string | null>(null)
  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    if (activeId) {
      lastOpened.current = activeId
      root.querySelector<HTMLElement>('[data-feature-title]')?.focus({ preventScroll: true })
    } else if (lastOpened.current && root.contains(document.activeElement) === false && document.activeElement === document.body) {
      root.querySelector<HTMLElement>(`[data-feature-id="${lastOpened.current}"]`)?.focus({ preventScroll: true })
    }
  }, [activeId])

  const handleBackgroundClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) setActiveId(null)
  }

  return (
    <div ref={rootRef} onClick={handleBackgroundClick}>
      <motion.div layout className="flex flex-col gap-4">
        <AnimatePresence mode="popLayout">
          {activeCard && (
            <motion.div
              key={activeCard.id}
              layoutId={activeCard.id}
              onClick={() => setActiveId(null)}
              className="cursor-pointer"
              transition={{ type: 'spring', bounce: 0.2, duration: 0.5 }}
            >
              <CardChrome isDark={isDark} accent={activeCard.accent}>
                <div className="p-7 sm:p-8 flex flex-col justify-between h-full min-h-[220px]">
                  <div className="flex items-center justify-between mb-6">
                    <IconBadge isDark={isDark} accent={activeCard.accent} icon={activeCard.icon} />
                    <span
                      className="font-mono text-[0.625rem] tracking-[0.18em] uppercase px-3 py-1 rounded border font-semibold"
                      style={{ color: activeCard.accent, background: `${activeCard.accent}10`, borderColor: `${activeCard.accent}30` }}
                    >
                      {activeCard.kicker}
                    </span>
                  </div>
                  <div>
                    <h3 data-feature-title tabIndex={-1} className="font-display text-2xl font-bold mb-3 focus:outline-none" style={{ color: isDark ? '#EEF3FC' : '#0A1545' }}>
                      {activeCard.title}
                    </h3>
                    <p className="text-sm font-light leading-relaxed" style={{ color: isDark ? '#7B9FE8' : '#2451C8' }}>
                      {activeCard.body}
                    </p>
                    <button
                      type="button"
                      onClick={e => { e.stopPropagation(); setActiveId(null) }}
                      className="mt-4 font-mono text-[0.6875rem] tracking-[0.14em] uppercase underline underline-offset-4"
                      style={{ color: isDark ? '#A9BEEB' : '#1A3F96' }}
                    >
                      Cerrar
                    </button>
                  </div>
                </div>
              </CardChrome>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.div layout className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          {(activeId ? restCards : cards).map(card => (
            <motion.div
              key={card.id}
              layoutId={card.id}
              transition={{ type: 'spring', bounce: 0.2, duration: 0.5 }}
              whileHover={{ y: -4 }}
            >
              <button
                type="button"
                data-feature-id={card.id}
                aria-expanded={false}
                onClick={e => { e.stopPropagation(); setActiveId(card.id) }}
                className="block w-full h-full text-left cursor-pointer rounded-2xl"
              >
                <CardChrome isDark={isDark} accent={card.accent}>
                  <span className="p-4 sm:p-5 flex flex-col gap-3 h-full min-h-[104px] sm:min-h-[120px]">
                    <IconBadge isDark={isDark} accent={card.accent} icon={card.icon} compact />
                    <span className="font-display text-sm sm:text-base font-bold leading-tight" style={{ color: isDark ? '#EEF3FC' : '#0A1545' }}>
                      {card.title}
                    </span>
                  </span>
                </CardChrome>
              </button>
            </motion.div>
          ))}
        </motion.div>
      </motion.div>
    </div>
  )
}
