import type { ReactNode } from 'react'

export function StatusMessage({ message }: { message: string }) {
  return <div role="status" aria-live="polite" className="adm-toast" data-visible={message ? 'true' : 'false'}>{message}</div>
}

const TONE = {
  bad: { icon: '!', color: 'var(--adm-bad)' },
  watch: { icon: '~', color: 'var(--adm-watch)' },
  good: { icon: '✓', color: 'var(--adm-good)' },
  info: { icon: '–', color: 'var(--adm-line)' },
} as const

/** Etiqueta de estado: ícono + texto (el color no es lo único que la distingue). */
export function StateTag({ tone, children }: { tone: keyof typeof TONE; children: ReactNode }) {
  const t = TONE[tone]
  return (
    <span className="adm-tag">
      <span aria-hidden="true" className="adm-tag-icon" style={{ background: t.color, color: tone === 'info' ? 'var(--adm-text)' : 'var(--adm-bg)' }}>{t.icon}</span>
      {children}
    </span>
  )
}
