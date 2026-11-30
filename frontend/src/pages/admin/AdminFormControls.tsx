import { useId, type ChangeEvent } from 'react'

/**
 * Campos del panel con el estilo nuevo (§6): etiqueta visible unida a su campo, pista debajo de la
 * etiqueta y colores del tema (`styles/admin.css`). `isDark` se conserva por compatibilidad; los
 * colores salen de las variables `--adm-*`.
 */
interface FieldProps {
  label: string
  isDark?: boolean
  hint?: string
}

function Label({ id, label, hint }: { id: string; label: string; hint?: string }) {
  return (
    <>
      <label htmlFor={id} className="block font-semibold" style={{ color: 'var(--adm-text)' }}>{label}</label>
      {hint && <p id={`${id}-pista`} className="m-0 text-[0.85rem]" style={{ color: 'var(--adm-muted)' }}>{hint}</p>}
    </>
  )
}

export function AdminInput({
  label, value, onChange, placeholder, hint, type = 'text',
}: FieldProps & { value: string; onChange: (v: string) => void; placeholder?: string; type?: string }) {
  const id = useId()
  return (
    <div className="space-y-1">
      <Label id={id} label={label} hint={hint} />
      <input
        id={id}
        type={type}
        value={value}
        onChange={(e: ChangeEvent<HTMLInputElement>) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-describedby={hint ? `${id}-pista` : undefined}
        className="adm-input"
      />
    </div>
  )
}

export function AdminTextarea({
  label, value, onChange, placeholder, hint, rows = 6, mono = false,
}: FieldProps & { value: string; onChange: (v: string) => void; placeholder?: string; rows?: number; mono?: boolean }) {
  const id = useId()
  return (
    <div className="space-y-1">
      <Label id={id} label={label} hint={hint} />
      <textarea
        id={id}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        rows={rows}
        aria-describedby={hint ? `${id}-pista` : undefined}
        className={`adm-input resize-y ${mono ? 'font-mono text-[0.85rem]' : ''}`}
      />
    </div>
  )
}

export function AdminSelect({
  label, value, onChange, options, hint,
}: FieldProps & { value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
  const id = useId()
  return (
    <div className="space-y-1">
      <Label id={id} label={label} hint={hint} />
      <select id={id} value={value} onChange={e => onChange(e.target.value)} className="adm-input adm-select"
        aria-describedby={hint ? `${id}-pista` : undefined}>
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  )
}

/** Error de una acción: se anuncia y dice qué pasó, con ícono y texto. */
export function ErrorBanner({ message }: { message: string; isDark?: boolean }) {
  return (
    <div role="alert" className="adm-note flex items-start gap-3" data-severity="mal">
      <span aria-hidden="true" className="adm-tag-icon shrink-0 mt-0.5" style={{ background: 'var(--adm-bad)', color: 'var(--adm-bg)' }}>!</span>
      <p className="m-0" style={{ color: 'var(--adm-text)' }}>{message}</p>
    </div>
  )
}
