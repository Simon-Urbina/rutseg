import { useId, useState } from 'react'

interface AuthFieldProps {
  label: string
  type: 'text' | 'email' | 'password'
  value: string
  onChange: (v: string) => void
  placeholder?: string
  hint?: string
  autoComplete?: string
  minLength?: number
}

/** Campo de las pantallas de acceso: etiqueta unida al input, pista opcional y, si es
 * contraseña, el botón de mostrarla (con nombre para lectores de pantalla). */
export default function AuthField({ label, type, value, onChange, placeholder, hint, autoComplete, minLength }: AuthFieldProps) {
  const id = useId()
  const [show, setShow] = useState(false)
  const isPassword = type === 'password'
  const input = (
    <input
      id={id}
      className="st-input"
      type={isPassword && show ? 'text' : type}
      required
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      autoComplete={autoComplete}
      minLength={minLength}
      aria-describedby={hint ? `${id}-hint` : undefined}
    />
  )
  return (
    <div className="st-field">
      <label htmlFor={id} className="st-label">{label}</label>
      {isPassword ? (
        <div className="au-pw">
          {input}
          <button type="button" className="au-eye" onClick={() => setShow(s => !s)}
            aria-label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'} aria-pressed={show}>
            {show ? (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                <line x1="1" y1="1" x2="23" y2="23" />
              </svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            )}
          </button>
        </div>
      ) : input}
      {hint && <p id={`${id}-hint`} className="st-hint m-0">{hint}</p>}
    </div>
  )
}

/** Error de un formulario de acceso: se anuncia al aparecer. */
export function AuthError({ message }: { message: string }) {
  if (!message) return null
  return <p className="st-note m-0" data-tone="bad" role="alert">{message}</p>
}
