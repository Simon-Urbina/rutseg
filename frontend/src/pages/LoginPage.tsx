import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth, type AuthUser } from '../context/AuthContext'
import { api } from '../lib/api'
import AuthLayout from '../components/AuthLayout'
import AuthField, { AuthError } from '../components/AuthField'
import SocialAuthButtons from '../components/SocialAuthButtons'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await api.post<{ token: string; user: AuthUser }>('/api/auth/login', form)
      login(res.token, res.user)
      navigate(res.user.role === 'admin' ? '/admin' : '/dashboard')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      kicker="La Ruta · del Mar al Nevado"
      headline={<>Bienvenido <em>de vuelta.</em></>}
      subheadline="Retoma tus laboratorios donde los dejaste, cuida tu racha y sube de liga esta semana."
    >
      <p className="st-kicker">Acceso</p>
      <h1 className="st-h1">Iniciar sesión</h1>
      <p className="au-switch">¿Primera vez? <Link to="/register">Crea tu cuenta gratis</Link></p>

      <form onSubmit={handleSubmit} className="au-form">
        <AuthField label="Correo electrónico" type="email" autoComplete="email"
          value={form.email} onChange={v => setForm(f => ({ ...f, email: v }))} placeholder="tu@correo.com" />
        <AuthField label="Contraseña" type="password" autoComplete="current-password"
          value={form.password} onChange={v => setForm(f => ({ ...f, password: v }))} />
        <Link to="/forgot-password" className="au-forgot">¿Olvidaste tu contraseña?</Link>
        <AuthError message={error} />
        <button type="submit" disabled={loading} className="btn-neon au-submit">
          {loading ? 'Entrando…' : 'Iniciar sesión'}
        </button>
      </form>

      <SocialAuthButtons />
    </AuthLayout>
  )
}
