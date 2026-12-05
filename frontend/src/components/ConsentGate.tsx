import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { api } from '../lib/api'
import { useDialog } from '../lib/useDialog'
import { POLICY_CHANGES, POLICY_DATE, POLICY_VERSION, type AgeGroup } from '../lib/policies'
import { setConsentPending } from '../lib/consentSignal'

interface ConsentStatus {
  current: string
  version: string | null
  acceptedAt: string | null
  ageGroup: AgeGroup | null
  required: boolean
}

// Para poder leer las políticas antes de aceptarlas, en sus páginas no se muestra el aviso
const EXEMPT = ['/privacy-policy', '/terms-of-use', '/accesibilidad']

/**
 * Aviso al entrar (§13): si la persona no ha aceptado la política vigente o no ha dicho su edad
 * (cuentas anteriores a la v2.0 y cuentas nuevas con Google), le pide aceptarla antes de seguir.
 * Guarda la aceptación con su versión y fecha (prueba del consentimiento, Ley 1581).
 * Si el backend desplegado todavía no tiene la ruta, no se muestra nada.
 */
export default function ConsentGate() {
  const { token, user, logout } = useAuth()
  const { theme } = useTheme()
  const isDark = theme === 'dark'
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [status, setStatus] = useState<ConsentStatus | null>(null)
  // Si ya se preguntó al backend (aunque haya fallado): hasta entonces las celebraciones esperan.
  const [checked, setChecked] = useState(false)
  const [ageGroup, setAgeGroup] = useState<AgeGroup | null>(null)
  const [guardian, setGuardian] = useState(false)
  const [read, setRead] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setStatus(null)
    setChecked(false)
    if (!token || !user) return
    let cancelled = false
    api.get<ConsentStatus>('/api/users/me/consent')
      .then(s => { if (!cancelled) { setStatus(s); setAgeGroup(s.ageGroup) } })
      .catch(() => {})
      .finally(() => { if (!cancelled) setChecked(true) })
    return () => { cancelled = true }
  }, [token, user?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const open = !!status?.required && !EXEMPT.includes(pathname)
  useDialog(ref, open)
  const blocking = open || (!!token && !!user && !checked)
  useEffect(() => { setConsentPending(blocking) }, [blocking])
  useEffect(() => () => setConsentPending(false), [])

  if (!open || !status) return null

  const isUpdate = status.version !== POLICY_VERSION
  const needsAge = status.ageGroup === null
  const ageOk = ageGroup === 'adulto' || (ageGroup === 'adolescente' && guardian)
  const canAccept = read && ageOk && !busy

  async function accept() {
    setBusy(true); setError('')
    try {
      const s = await api.post<ConsentStatus>('/api/users/me/consent', {
        version: POLICY_VERSION, ageGroup, guardianAuthorized: ageGroup === 'adolescente' && guardian,
      })
      setStatus(s)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar. Inténtalo de nuevo.')
    }
    setBusy(false)
  }

  const text = isDark ? '#E3EAF8' : '#0A1545'
  const body = isDark ? '#B5C6EC' : '#1E2A4A'
  const muted = isDark ? '#9DB2E6' : '#3A5FBB'
  const accent = isDark ? '#5585E6' : '#1A3F96'
  const line = isDark ? 'rgba(123,159,232,0.22)' : 'rgba(26,63,150,0.16)'
  const link = 'underline underline-offset-2 font-semibold'

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4" style={{ background: 'rgba(4,8,16,0.72)', backdropFilter: 'blur(6px)' }}>
      <div
        ref={ref}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="consent-titulo"
        aria-describedby="consent-desc"
        className="w-full max-w-lg max-h-[calc(100vh-2rem)] overflow-y-auto rounded-2xl border p-6 sm:p-7 outline-none"
        style={{ background: isDark ? '#0B1838' : '#FFFFFF', borderColor: line }}
      >
        <p className="font-mono text-[0.625rem] tracking-[0.2em] uppercase mb-2" style={{ color: muted }}>
          Versión {POLICY_VERSION} · {POLICY_DATE}
        </p>
        <h2 id="consent-titulo" className="font-display text-[1.375rem] leading-snug mb-3" style={{ color: text }}>
          {isUpdate ? 'Actualizamos la política de privacidad y los términos de uso' : 'Antes de seguir, unos datos sobre ti'}
        </h2>
        <div id="consent-desc" className="text-[0.875rem] leading-relaxed space-y-3" style={{ color: body }}>
          {isUpdate ? (
            <>
              <p>Lo principal que cambió:</p>
              <ul className="list-disc pl-5 space-y-1.5">
                {POLICY_CHANGES.map(c => <li key={c}>{c}</li>)}
              </ul>
            </>
          ) : (
            <p>Para usar RutSeg necesitamos saber tu edad y que aceptes cómo tratamos tus datos.</p>
          )}
          <p>
            Léelas completas:{' '}
            <a href="/privacy-policy" target="_blank" rel="noopener" className={link} style={{ color: accent }}>política de privacidad</a> y{' '}
            <a href="/terms-of-use" target="_blank" rel="noopener" className={link} style={{ color: accent }}>términos de uso</a> (se abren en otra pestaña).
          </p>
        </div>

        <form className="mt-5 space-y-4" onSubmit={e => { e.preventDefault(); if (canAccept) accept() }}>
          {(needsAge || isUpdate) && (
            <fieldset className="space-y-2">
              <legend className="text-[0.875rem] font-semibold mb-2" style={{ color: text }}>¿Cuántos años tienes?</legend>
              {([['adulto', '18 años o más'], ['adolescente', 'Entre 14 y 17 años']] as const).map(([id, label]) => (
                <label key={id} className="flex items-center gap-3 text-[0.875rem] cursor-pointer" style={{ color: text }}>
                  <input type="radio" name="consent-edad" value={id} checked={ageGroup === id} onChange={() => setAgeGroup(id)}
                    className="w-4 h-4 accent-[#1A3F96]" />
                  {label}
                </label>
              ))}
              {ageGroup === 'adolescente' && (
                <label className="flex items-start gap-3 text-[0.8125rem] leading-relaxed cursor-pointer mt-2 p-3 rounded-lg"
                  style={{ color: text, border: `1px solid ${line}` }}>
                  <input type="checkbox" checked={guardian} onChange={e => setGuardian(e.target.checked)} className="mt-0.5 w-4 h-4 shrink-0 accent-[#1A3F96]" />
                  <span>Mi papá, mamá o tutor leyó la política de privacidad y autoriza que use RutSeg.</span>
                </label>
              )}
              <p className="text-[0.75rem]" style={{ color: muted }}>
                RutSeg es para personas de 14 años o más. Si eres menor de 14, escríbenos para borrar tu cuenta.
              </p>
            </fieldset>
          )}

          <label className="flex items-start gap-3 text-[0.875rem] leading-relaxed cursor-pointer" style={{ color: text }}>
            <input type="checkbox" checked={read} onChange={e => setRead(e.target.checked)} className="mt-0.5 w-4 h-4 shrink-0 accent-[#1A3F96]" />
            <span>Leí y acepto los términos de uso y la política de privacidad (versión {POLICY_VERSION}).</span>
          </label>

          {error && <p role="alert" className="text-[0.8125rem] text-error">{error}</p>}

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <button type="submit" disabled={!canAccept} className="btn-neon px-6 py-2.5 rounded-xl text-[0.875rem] font-semibold disabled:opacity-50 disabled:cursor-not-allowed">
              {busy ? 'Guardando…' : 'Acepto'}
            </button>
            <button type="button" onClick={() => { logout(); navigate('/') }} className="text-[0.8125rem] underline underline-offset-2" style={{ color: muted }}>
              No acepto, cerrar sesión
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
