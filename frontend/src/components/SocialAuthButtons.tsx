import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { api } from '../lib/api'
import { GOOGLE_CLIENT_ID, loadGoogleScript } from '../lib/googleIdentity'
import { POLICY_VERSION } from '../lib/policies'

interface AuthResponse {
  token: string
  user: { id: string; username: string; email: string; role: 'user' | 'admin' }
}

/** Botón de "Continuar con Google" — sirve tanto para iniciar sesión como para crear cuenta
 * la primera vez (find-or-create en el backend). Siempre está activo: el consentimiento se
 * cubre con el texto debajo del botón ("al continuar, aceptas..."), no con un checkbox previo.
 *
 * Nota: Microsoft se quitó temporalmente (registro de la app en Azure sin terminar) — el
 * backend ya soporta el provider 'microsoft' (ver oauthProviders.ts / user_oauth_accounts),
 * solo falta reintroducir el botón aquí cuando esté lista la app de Azure. */
export default function SocialAuthButtons() {
  const { login } = useAuth()
  const { theme } = useTheme()
  const navigate = useNavigate()
  const isDark = theme === 'dark'
  const googleButtonRef = useRef<HTMLDivElement>(null)
  const [error, setError] = useState('')

  const finishAuth = (res: AuthResponse & { isNewUser?: boolean }) => {
    login(res.token, res.user)
    // Cuenta nueva con Google: pasa por el test de perfil (§10), igual que el registro con correo
    navigate(res.user.role === 'admin' ? '/admin' : res.isNewUser ? '/bienvenida' : '/dashboard')
  }

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return
    let cancelled = false

    loadGoogleScript()
      .then(() => {
        if (cancelled) return
        const google = (window as any).google
        google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: async (response: { credential: string }) => {
            setError('')
            try {
              const res = await api.post<AuthResponse>('/api/auth/google', {
                idToken: response.credential,
                privacyPolicyVersion: POLICY_VERSION,
              })
              finishAuth(res)
            } catch (err: any) {
              setError(err.message ?? 'No se pudo iniciar sesión con Google.')
            }
          },
        })
        if (googleButtonRef.current) {
          googleButtonRef.current.innerHTML = ''
          // Google no soporta ancho porcentual — se mide el contenedor real para que
          // el botón nunca se desborde en tarjetas angostas (teléfonos pequeños).
          const measured = Math.floor(googleButtonRef.current.getBoundingClientRect().width)
          const width = measured > 0 ? Math.min(320, measured) : 280
          google.accounts.id.renderButton(googleButtonRef.current, {
            theme: isDark ? 'filled_black' : 'outline',
            size: 'large',
            width,
            text: 'continue_with',
            locale: 'es',
          })
        }
      })
      .catch(() => setError('No se pudo cargar el botón de Google. Revisa tu conexión o desactiva el bloqueador de anuncios en este sitio; también puedes usar tu correo y contraseña.'))

    return () => { cancelled = true }
  }, [isDark])

  if (!GOOGLE_CLIENT_ID) return null

  const lineColor = isDark ? 'rgba(26,63,150,0.3)' : 'rgba(26,63,150,0.2)'
  const labelColor = isDark ? '#7290DC' : '#3A5FBB'

  return (
    <div>
      <div className="flex items-center gap-3 my-6">
        <div className="flex-1 h-px" style={{ background: lineColor }} />
        <span className="font-mono text-[0.625rem] tracking-[0.18em] uppercase" style={{ color: labelColor }}>
          o continúa con
        </span>
        <div className="flex-1 h-px" style={{ background: lineColor }} />
      </div>

      <div className="flex flex-col gap-3">
        <div ref={googleButtonRef} className="flex justify-center" />
      </div>

      <p className="text-[0.75rem] mt-3 text-center leading-relaxed" style={{ color: labelColor }}>
        Al continuar con Google, aceptas nuestra{' '}
        <Link to="/privacy-policy" target="_blank" className="font-semibold hover:underline" style={{ color: labelColor }}>
          Política de Privacidad
        </Link>{' '}
        y nuestros{' '}
        <Link to="/terms-of-use" target="_blank" className="font-semibold hover:underline" style={{ color: labelColor }}>
          Términos de Uso
        </Link>. Si eres nuevo, te preguntaremos tu edad (RutSeg es para personas de 14 años o más).
      </p>

      {error && (
        <p className="text-[0.8125rem] mt-2 text-center" style={{ color: '#ef4444' }}>{error}</p>
      )}
    </div>
  )
}
