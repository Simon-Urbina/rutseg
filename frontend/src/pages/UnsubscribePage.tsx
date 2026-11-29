import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useTheme } from '../context/ThemeContext'
import { api } from '../lib/api'
import Header from '../components/Header'
import Footer from '../components/Footer'

/** Baja de los correos de recordatorio, desde el enlace firmado del correo (§10). */
export default function UnsubscribePage() {
  const { theme } = useTheme()
  const isDark = theme === 'dark'
  const [params] = useSearchParams()
  const [state, setState] = useState<'pending' | 'ok' | 'error'>('pending')
  const [error, setError] = useState('')

  const u = params.get('u')
  const t = params.get('t')

  const confirm = async () => {
    try {
      await api.post('/api/users/unsubscribe', { u, t })
      setState('ok')
    } catch (err: any) {
      setError(err.message)
      setState('error')
    }
  }

  useEffect(() => {
    if (!u || !t) { setError('El enlace está incompleto. Ábrelo de nuevo desde el correo o, si ya iniciaste sesión, desactiva los recordatorios en tu perfil.'); setState('error') }
  }, [u, t])

  const text = isDark ? '#EEF3FC' : '#0A1545'
  const muted = isDark ? '#7B9FE8' : '#2451C8'

  return (
    <div className="min-h-screen flex flex-col" style={{ background: isDark ? '#060D1F' : '#EEF3FC' }}>
      <Header />
      <main id="contenido" tabIndex={-1} className="flex-1 w-full max-w-xl mx-auto px-4 py-16">
        <div className="hud-panel p-8 space-y-4" role="status" aria-live="polite">
          <h1 className="font-display text-[1.5rem]" style={{ color: text }}>Recordatorios por correo</h1>
          {state === 'pending' && (
            <>
              <p className="text-[0.9375rem]" style={{ color: muted }}>¿Quieres dejar de recibir los recordatorios de racha y el resumen semanal? Los correos de tu cuenta (como recuperar la contraseña) seguirán llegando.</p>
              <button type="button" className="btn-neon px-6 py-3 rounded-lg text-[0.9375rem]" onClick={confirm}>Sí, no quiero más recordatorios</button>
            </>
          )}
          {state === 'ok' && (
            <p className="text-[0.9375rem]" style={{ color: muted }}>Listo: no te enviaremos más recordatorios. Puedes volver a activarlos en tu perfil.</p>
          )}
          {state === 'error' && <p className="text-[0.9375rem]" style={{ color: '#E07A7A' }}>{error}</p>}
          <Link to="/" className="text-[0.875rem] underline" style={{ color: muted }}>Ir a RutSeg</Link>
        </div>
      </main>
      <Footer />
    </div>
  )
}
