import type { ReactNode } from 'react'
import { StudentShell } from './ui'

export interface LegalSection { id: string; label: string; title: string; content: ReactNode }

/**
 * Páginas legales (términos y privacidad) con el estilo nuevo: título, datos de la versión,
 * índice para saltar a cada parte y las secciones seguidas, para leer de corrido y buscar con Ctrl+F.
 */
export function LegalPage({ kicker, title, lead, meta, summary, sections, closing }: {
  kicker: string
  title: string
  lead: ReactNode
  meta: { label: string; value: string }[]
  summary?: ReactNode
  sections: LegalSection[]
  closing?: ReactNode
}) {
  return (
    <StudentShell>
      <header>
        <p className="st-kicker">{kicker}</p>
        <h1 className="st-h1">{title}</h1>
        <p className="st-lead">{lead}</p>
        <ul className="st-facts">
          {meta.map(m => <li key={m.label}>{m.label}: <b>{m.value}</b></li>)}
        </ul>
      </header>

      {summary && <div className="st-note st-section" style={{ marginTop: '2rem', maxWidth: '46rem' }}>{summary}</div>}

      <nav className="st-section" aria-labelledby="indice-h" style={{ marginTop: '2.5rem' }}>
        <h2 id="indice-h" className="st-h2" style={{ fontSize: '1.15rem' }}>En esta página</h2>
        <ol className="lg-toc">
          {sections.map(s => <li key={s.id}><a href={`#${s.id}`}><span>{s.label}</span>{s.title}</a></li>)}
        </ol>
      </nav>

      <div className="st-prose">
        {sections.map(s => (
          <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`} className="lg-legal-sec">
            <h2 id={`${s.id}-h`}><span className="lg-legal-num" aria-hidden="true">{s.label}</span> {s.title}</h2>
            <div className="lg-legal-body">{s.content}</div>
          </section>
        ))}
      </div>

      {closing && <div className="st-note st-section" style={{ maxWidth: '46rem' }}>{closing}</div>}
    </StudentShell>
  )
}
