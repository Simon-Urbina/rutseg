import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import AuthLayout from '../components/AuthLayout'
import AuthField, { AuthError } from '../components/AuthField'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await api.post('/api/auth/forgot-password', { email })
      setSent(true)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      kicker="Recuperar el acceso"
      headline={<>Recupera <em>tu acceso.</em></>}
      subheadline="Escribe tu correo y te enviamos un enlace para elegir una contraseña nueva. Tu avance no se pierde."
    >
      <p className="st-kicker">Contraseña</p>
      <h1 className="st-h1">¿Olvidaste tu contraseña?</h1>

      {sent ? (
        <div className="au-done" role="status">
          <div className="au-done-icon" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><polyline points="20 6 9 17 4 12" /></svg>
          </div>
          <p className="font-semibold text-[1.1rem] m-0 mb-2">Revisa tu correo</p>
          <p className="st-muted m-0">Si <b className="break-all">{email}</b> tiene cuenta en RutSeg, te llegará un enlace para restablecer la contraseña. Mira también en spam.</p>
          <p className="mt-5 mb-0"><Link to="/login" className="au-link">Volver a iniciar sesión</Link></p>
        </div>
      ) : (
        <>
          <p className="au-switch">¿Ya la recordaste? <Link to="/login">Inicia sesión</Link></p>
          <form onSubmit={handleSubmit} className="au-form">
            <AuthField label="Correo electrónico" type="email" autoComplete="email"
              value={email} onChange={setEmail} placeholder="tu@correo.com" />
            <AuthError message={error} />
            <button type="submit" disabled={loading} className="btn-neon au-submit">
              {loading ? 'Enviando…' : 'Enviar el enlace'}
            </button>
          </form>
        </>
      )}
    </AuthLayout>
  )
}
