import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { StudentShell } from './student/ui'

export default function NotFoundPage() {
  const { token } = useAuth()
  return (
    <StudentShell>
      <div className="st-narrow">
        <p className="st-kicker">Error · ruta no encontrada</p>
        <p className="st-big-num" aria-hidden="true">404</p>
        <h1 className="st-h1">Página no encontrada</h1>
        <p className="st-lead">La ruta que buscas no existe o cambió de lugar. Revisa la dirección o vuelve al inicio.</p>
        <div className="st-actions">
          <Link to="/" className="btn-neon st-btn-sm">Volver al inicio</Link>
          {token && <Link to="/dashboard" className="btn-ghost-light st-btn-sm">Ir a mi panel</Link>}
          <Link to="/cursos" className="st-link">Ver los cursos</Link>
        </div>
      </div>
    </StudentShell>
  )
}
