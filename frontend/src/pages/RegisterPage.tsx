import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import useSound from 'use-sound'
import { useSoundsMuted } from '../lib/a11y'
import popDown from '../sounds/pop-down.wav'
import popUpOn from '../sounds/pop-up-on.wav'
import popUpOff from '../sounds/pop-up-off.wav'
import { useAuth, type AuthUser } from '../context/AuthContext'
import { api } from '../lib/api'
import { POLICY_VERSION, type AgeGroup } from '../lib/policies'
import AuthLayout from '../components/AuthLayout'
import AuthField, { AuthError } from '../components/AuthField'
import SocialAuthButtons from '../components/SocialAuthButtons'

export default function RegisterPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ username: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  // Step 2: email verification
  const [step, setStep] = useState<'register' | 'verify'>('register')
  const [pendingEmail, setPendingEmail] = useState('')
  const [code, setCode] = useState('')
  const [resendCooldown, setResendCooldown] = useState(0)
  const [privacyAccepted, setPrivacyAccepted] = useState(false)
  const [ageGroup, setAgeGroup] = useState<AgeGroup | null>(null)
  const [guardian, setGuardian] = useState(false)
  const ageOk = ageGroup === 'adulto' || (ageGroup === 'adolescente' && guardian)
  // Ref: https://www.joshwcomeau.com/react/announcing-use-sound-react-hook/
  const muted = useSoundsMuted()
  const [playActive] = useSound(popDown, { volume: 0.25, soundEnabled: !muted })
  const [playOn] = useSound(popUpOn, { volume: 0.25, soundEnabled: !muted })
  const [playOff] = useSound(popUpOff, { volume: 0.25, soundEnabled: !muted })

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await api.post<{ message: string; email: string }>('/api/auth/register', {
        ...form,
        privacyPolicyVersion: POLICY_VERSION,
        ageGroup,
        guardianAuthorized: ageGroup === 'adolescente' && guardian,
      })
      setPendingEmail(res.email)
      setStep('verify')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await api.post<{ token: string; user: AuthUser }>('/api/auth/verify-email', {
        email: pendingEmail,
        code: code.trim(),
      })
      login(res.token, res.user)
      navigate(res.user.role === 'admin' ? '/admin' : '/bienvenida')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleResend = async () => {
    if (resendCooldown > 0) return
    try {
      await api.post('/api/auth/resend-verification', { email: pendingEmail })
      setResendCooldown(60)
      const interval = setInterval(() => {
        setResendCooldown(prev => {
          if (prev <= 1) { clearInterval(interval); return 0 }
          return prev - 1
        })
      }, 1000)
    } catch {
      // silently fail — backend always returns success
    }
  }


  if (step === 'verify') {
    return (
      <AuthLayout
        kicker="Un paso más"
        headline={<>Confirma <em>tu correo.</em></>}
        subheadline="Así sabemos que el correo es tuyo y podemos ayudarte si algún día olvidas la contraseña."
      >
        <p className="st-kicker">Crear cuenta · paso 2 de 2</p>
        <h1 className="st-h1">Revisa tu correo</h1>
        <p className="au-switch">Te enviamos un código de 6 dígitos a <b className="break-all" style={{ color: 'var(--ex-text)' }}>{pendingEmail}</b>.</p>

        <form onSubmit={handleVerify} className="au-form">
          <div className="st-field">
            <label htmlFor="codigo" className="st-label">Código de verificación</label>
            <input
              id="codigo"
              className="st-input au-code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              required
              value={code}
              onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="000000"
              aria-describedby="codigo-hint"
            />
            <p id="codigo-hint" className="st-hint m-0">Vence en 15 minutos. Si no lo ves, mira en spam.</p>
          </div>
          <AuthError message={error} />
          <button type="submit" disabled={loading || code.length < 6} className="btn-neon au-submit">
            {loading ? 'Verificando…' : 'Verificar y crear la cuenta'}
          </button>
          <p className="st-muted text-center text-[0.92rem] m-0">
            ¿No te llegó?{' '}
            {resendCooldown > 0
              ? <span>Puedes pedir otro en {resendCooldown} s</span>
              : <button type="button" onClick={handleResend} className="st-text-btn" style={{ color: 'var(--ex-text)', fontWeight: 600 }}>Reenviar el código</button>}
          </p>
        </form>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      kicker="La Ruta · del Mar al Nevado"
      headline={<>Empieza tu <em>ruta.</em></>}
      subheadline="Laboratorios de ciberseguridad en el navegador, en español y gratis. Sube de liga cada semana y gana tus certificados."
    >
      <p className="st-kicker">Crear cuenta · paso 1 de 2</p>
      <h1 className="st-h1">Crea tu cuenta</h1>
      <p className="au-switch">¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link></p>

      <form onSubmit={handleRegister} className="au-form">
        <AuthField label="Nombre de usuario" type="text" autoComplete="username"
          value={form.username} onChange={v => setForm(f => ({ ...f, username: v }))}
          hint="Sale en tu certificado y en las ligas: tu nombre completo real hace que el certificado se vea más profesional." />
        <AuthField label="Correo electrónico" type="email" autoComplete="email"
          value={form.email} onChange={v => setForm(f => ({ ...f, email: v }))} placeholder="tu@correo.com" />
        <AuthField label="Contraseña" type="password" autoComplete="new-password" minLength={8}
          value={form.password} onChange={v => setForm(f => ({ ...f, password: v }))} hint="Mínimo 8 caracteres." />

        {/* Edad — RutSeg es para 14+; de 14 a 17 con autorización (Ley 1581 art. 7) */}
        <fieldset className="au-fieldset">
          <legend>¿Cuántos años tienes?</legend>
          {([['adulto', '18 años o más'], ['adolescente', 'Entre 14 y 17 años']] as const).map(([id, label]) => (
            <label key={id} className="st-option">
              <input type="radio" name="edad" value={id} checked={ageGroup === id} onChange={() => setAgeGroup(id)} />
              <span>{label}</span>
            </label>
          ))}
          {ageGroup === 'adolescente' && (
            <label className="au-check st-note" style={{ borderRadius: '0 12px 12px 0' }}>
              <input type="checkbox" checked={guardian} onChange={e => setGuardian(e.target.checked)} />
              <span style={{ color: 'var(--ex-text)' }}>Mi papá, mamá o tutor leyó la política de privacidad y autoriza que use RutSeg.</span>
            </label>
          )}
          <p className="st-hint m-0">RutSeg es para personas de 14 años o más.</p>
        </fieldset>

        {/* Consentimiento — Ley 1581 de 2012 */}
        <label className="au-check">
          <input
            type="checkbox"
            checked={privacyAccepted}
            onChange={e => {
              playActive()
              if (e.target.checked) playOn()
              else playOff()
              setPrivacyAccepted(e.target.checked)
            }}
          />
          <span>
            He leído y acepto los <Link to="/terms-of-use" target="_blank">Términos de uso</Link> y la{' '}
            <Link to="/privacy-policy" target="_blank">Política de privacidad</Link> (versión {POLICY_VERSION}) y autorizo
            el tratamiento de mis datos personales conforme a la Ley 1581 de 2012 de Colombia.
          </span>
        </label>

        <AuthError message={error} />
        <button type="submit" disabled={loading || !privacyAccepted || !ageOk} className="btn-neon au-submit">
          {loading ? 'Enviando el código…' : 'Crear cuenta gratis'}
        </button>
        {(!privacyAccepted || !ageOk) && !loading && (
          <p className="st-hint text-center m-0">Para seguir, elige tu edad y acepta los términos.</p>
        )}
      </form>

      <SocialAuthButtons />
    </AuthLayout>
  )
}
