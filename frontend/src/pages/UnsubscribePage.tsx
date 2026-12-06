import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../lib/api'
import { StudentShell } from './student/ui'

/** Baja de los correos de recordatorio, desde el enlace firmado del correo (§10). */
export default function UnsubscribePage() {
  const [params] = useSearchParams()
  const [state, setState] = useState<'pending' | 'ok' | 'error'>('pending')
  const [error, setError] = useState('')

  const u = params.get('u')
  const t = params.get('t')

  const linkBroken = !u || !t
  const shownState = linkBroken ? 'error' : state
  const shownError = linkBroken
    ? 'El enlace está incompleto. Ábrelo de nuevo desde el correo o, si ya iniciaste sesión, desactiva los recordatorios en tu perfil.'
    : error

  const confirm = async () => {
    try {
      await api.post('/api/users/unsubscribe', { u, t })
      setState('ok')
    } catch (err) {
      setError((err as Error).message)
      setState('error')
    }
  }


  return (
    <StudentShell>
      <div className="st-narrow">
        <p className="st-kicker">Correos</p>
        <h1 className="st-h1">Recordatorios por correo</h1>
        <div role="status" aria-live="polite">
          {shownState === 'pending' && (
            <>
              <p className="st-lead">¿Quieres dejar de recibir los recordatorios de racha y el resumen semanal? Los correos de tu cuenta (como recuperar la contraseña) seguirán llegando.</p>
              <div className="st-actions">
                <button type="button" className="btn-neon st-btn-sm" onClick={confirm}>Sí, no quiero más recordatorios</button>
              </div>
            </>
          )}
          {shownState === 'ok' && <p className="st-note">Listo: no te enviaremos más recordatorios. Puedes volver a activarlos en tu perfil.</p>}
          {shownState === 'error' && <p className="st-note" data-tone="warn">{shownError}</p>}
        </div>
        <div className="st-actions"><Link to="/" className="st-link">Ir a RutSeg</Link></div>
      </div>
    </StudentShell>
  )
}
