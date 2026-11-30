import type { Reading, Severity } from '../../../lib/adminApi'

/** Estado de una lectura: ícono + nombre (no solo color). */
const SEVERITY_LABEL: Record<Severity, string> = {
  mal: 'Malo',
  ojo: 'Para vigilar',
  bien: 'Va bien',
  info: 'Para saber',
}
const ICON: Record<Severity, string> = { mal: '!', ojo: '~', bien: '✓', info: 'i' }
const SEVERITY_VAR: Record<Severity, string> = {
  mal: 'var(--adm-bad)',
  ojo: 'var(--adm-watch)',
  bien: 'var(--adm-good)',
  info: 'var(--adm-info)',
}

export function SeverityMark({ severity, size = 32 }: { severity: Severity; size?: number }) {
  return (
    <span
      className="inline-grid place-items-center rounded-full font-bold shrink-0"
      style={{ width: size, height: size, background: SEVERITY_VAR[severity], color: 'var(--adm-bg)', fontSize: size * 0.5 }}
      title={SEVERITY_LABEL[severity]}
    >
      <span aria-hidden="true">{ICON[severity]}</span>
      <span className="sr-only">{SEVERITY_LABEL[severity]}:</span>
    </span>
  )
}

/** Una lectura completa: estado, título, qué pasó, qué hacer y aviso de pocos datos. */
export function ReadingItem({ reading, headingLevel = 3 }: { reading: Reading; headingLevel?: 3 | 4 }) {
  const H = headingLevel === 3 ? 'h3' : 'h4'
  return (
    <article className="grid grid-cols-[32px_minmax(0,1fr)] gap-4 py-4">
      <SeverityMark severity={reading.severity} />
      <div className="min-w-0">
        <H className="adm-display text-[1.125rem] font-semibold leading-snug m-0" style={{ color: 'var(--adm-text)' }}>{reading.title}</H>
        <p className="mt-1 mb-0 max-w-[70ch]" style={{ color: 'var(--adm-muted)' }}>{reading.what}</p>
        {reading.action && (
          <p className="mt-2 mb-0 max-w-[70ch]" style={{ color: 'var(--adm-text)' }}>
            <strong style={{ color: 'var(--adm-cyan)' }}>Qué hacer:</strong> {reading.action}
          </p>
        )}
        {reading.lowData && <p className="mt-2 mb-0 text-[0.8125rem]" style={{ color: 'var(--adm-muted)' }}>{reading.lowData}</p>}
      </div>
    </article>
  )
}

