import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../lib/api'
import AuthLayout from '../components/AuthLayout'
import AuthField, { AuthError } from '../components/AuthField'

export default function ResetPasswordPage() {
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''

  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (password.length < 8) { setError('La contraseña debe tener al menos 8 caracteres.'); return }
    if (password !== confirm) { setError('Las contraseñas no coinciden.'); return }
    setError('')
    setLoading(true)
    try {
      await api.post('/api/auth/reset-password', { token, newPassword: password })
      setDone(true)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      kicker="Recuperar el acceso"
      headline={<>Una contraseña <em>nueva.</em></>}
      subheadline="Elige una de al menos 8 caracteres. Una frase larga que recuerdes es más segura que una palabra con símbolos."
    >
      <p className="st-kicker">Contraseña</p>
      <h1 className="st-h1">Restablecer contraseña</h1>

      {!token ? (
        <div className="au-done">
          <div className="au-done-icon" data-tone="bad" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><line x1="6" y1="6" x2="18" y2="18" /><line x1="18" y1="6" x2="6" y2="18" /></svg>
          </div>
          <p className="font-semibold text-[1.1rem] m-0 mb-2">Este enlace no sirve</p>
          <p className="st-muted m-0">Le falta una parte o ya se usó. Pide uno nuevo y ábrelo desde el correo.</p>
          <p className="mt-5 mb-0"><Link to="/forgot-password" className="au-link">Pedir un enlace nuevo</Link></p>
        </div>
      ) : done ? (
        <div className="au-done" role="status">
          <div className="au-done-icon" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><polyline points="20 6 9 17 4 12" /></svg>
          </div>
          <p className="font-semibold text-[1.1rem] m-0 mb-2">Contraseña actualizada</p>
          <p className="st-muted m-0">Ya puedes iniciar sesión con la contraseña nueva.</p>
          <div className="st-actions justify-center">
            <Link to="/login" className="btn-neon st-btn-sm">Iniciar sesión</Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="au-form mt-6">
          <AuthField label="Contraseña nueva" type="password" autoComplete="new-password" minLength={8}
            value={password} onChange={setPassword} hint="Mínimo 8 caracteres." />
          <AuthField label="Repite la contraseña" type="password" autoComplete="new-password"
            value={confirm} onChange={setConfirm} />
          <AuthError message={error} />
          <button type="submit" disabled={loading} className="btn-neon au-submit">
            {loading ? 'Guardando…' : 'Guardar la contraseña'}
          </button>
        </form>
      )}
    </AuthLayout>
  )
}
