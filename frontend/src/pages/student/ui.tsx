import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import Header from '../../components/Header'
import Footer from '../../components/Footer'
import type { LabState } from './outline'
import '../../styles/expedition.css'
import '../../styles/student.css'

/** Marco de las páginas de estudiante: encabezado, contenido y pie con la paleta "Expedición". */
export function StudentShell({ children, header = true }: { children: ReactNode; header?: boolean }) {
  return (
    <div className="st">
      {header && <Header />}
      <main id="contenido" tabIndex={-1} className="st-main">{children}</main>
      <Footer />
    </div>
  )
}

export interface Crumb { label: string; to?: string }

/** Migas de pan: el último paso es la página actual. */
export function Crumbs({ items }: { items: Crumb[] }) {
  return (
    <nav className="st-crumbs" aria-label="Estás en">
      <ol>
        {items.map((c, i) => (
          <li key={i}>
            {c.to && i < items.length - 1 ? <Link to={c.to}>{c.label}</Link> : <span aria-current="page">{c.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  )
}

const STATE_TEXT: Record<LabState, string> = {
  completed: 'Aprobado',
  in_progress: 'Empezado',
  available: 'Sin empezar',
  locked: 'Bloqueado: inscríbete en el curso',
}

/** Ícono del estado de un lab (o de un curso): aprobado, empezado, sin empezar o bloqueado. */
export function StateIcon({ state, label = STATE_TEXT[state] }: { state: LabState; label?: string }) {
  return (
    <svg className="st-state" viewBox="0 0 24 24" role="img" aria-label={label}>
      {state === 'completed' && (
        <>
          <circle cx="12" cy="12" r="11" fill="var(--ex-good)" />
          <path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="var(--ex-bg)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {state === 'in_progress' && (
        <>
          <circle cx="12" cy="12" r="10" fill="none" stroke="var(--ex-gold)" strokeWidth="2.5" />
          <path d="M12 2 A10 10 0 0 1 12 22 Z" fill="var(--ex-gold)" />
        </>
      )}
      {state === 'available' && <circle cx="12" cy="12" r="10" fill="none" stroke="var(--ex-muted)" strokeWidth="2" />}
      {state === 'locked' && (
        <g fill="none" stroke="var(--ex-muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="5" y="11" width="14" height="10" rx="2" />
          <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        </g>
      )}
    </svg>
  )
}

/** Barra de avance (labs aprobados de un total). */
export function ProgressBar({ done, total, label }: { done: number; total: number; label: string }) {
  return <progress className={`st-bar${total > 0 && done >= total ? ' is-done' : ''}`} value={done} max={Math.max(total, 1)} aria-label={label} />
}
