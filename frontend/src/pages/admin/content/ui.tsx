import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { StateTag } from '../moderation/ui'

/** Publicado / Borrador, con ícono y texto. */
export function PublishTag({ published }: { published: boolean }) {
  return published ? <StateTag tone="good">Publicado</StateTag> : <StateTag tone="watch">Borrador</StateTag>
}

/** Título de la página con su estado y una línea de contexto. */
export function PageTitle({ title, tag, meta, action }: { title: string; tag?: ReactNode; meta?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 mt-4">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="adm-display text-[clamp(2rem,4vw,2.8rem)] font-extrabold leading-[1.08] m-0 [overflow-wrap:anywhere]" style={{ color: 'var(--adm-text)' }}>{title}</h1>
          {tag}
        </div>
        {meta && <p className="mt-2 mb-0 [overflow-wrap:anywhere]" style={{ color: 'var(--adm-muted)' }}>{meta}</p>}
      </div>
      {action}
    </div>
  )
}

export function SectionTitle({ id, children, action }: { id: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 id={id} className="adm-display text-[1.4rem] font-extrabold m-0" style={{ color: 'var(--adm-text)' }}>{children}</h2>
      {action}
    </div>
  )
}

/** Lista de cursos, módulos o labs: filas con línea entre ellas, sin tarjetas. */
export function RowList({ label, children }: { label: string; children: ReactNode }) {
  return <ul aria-label={label} className="list-none p-0 m-0 mt-4 border-b border-[var(--adm-line)]">{children}</ul>
}

export function RowLink({ to, title, tag, meta }: { to: string; title: string; tag?: ReactNode; meta?: ReactNode }) {
  return (
    <li className="border-t border-[var(--adm-line)]">
      <Link to={to} className="adm-nav-link flex items-center justify-between gap-4 py-4 no-underline">
        <span className="min-w-0">
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="adm-nav-title adm-display text-[1.05rem] font-semibold [overflow-wrap:anywhere]" style={{ color: 'var(--adm-text)' }}>{title}</span>
            {tag}
          </span>
          {meta && <span className="block text-[0.88rem] mt-0.5 [overflow-wrap:anywhere]" style={{ color: 'var(--adm-muted)' }}>{meta}</span>}
        </span>
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" style={{ color: 'var(--adm-cyan)' }}>
          <polyline points="9 18 15 12 9 6" />
        </svg>
      </Link>
    </li>
  )
}

/** Formulario que se abre en el sitio (nuevo curso, nuevo módulo…): borde a la izquierda, sin tarjeta. */
export function InsetForm({ label, onSubmit, children }: { label: string; onSubmit: (e: React.FormEvent) => void; children: ReactNode }) {
  return (
    <form aria-label={label} onSubmit={onSubmit} className="mt-6 py-5 px-5 border-l-[3px] border-[var(--adm-cyan)] space-y-4">
      {children}
    </form>
  )
}

/** Borrar algo grande: al final de la página, con su advertencia. */
export function DangerZone({ id, title, children, action }: { id: string; title: string; children: ReactNode; action: ReactNode }) {
  return (
    <section aria-labelledby={id} className="mt-14 py-4 px-5 border-l-[3px] border-[var(--adm-bad)] [overflow-wrap:anywhere]">
      <h2 id={id} className="adm-display text-[1.15rem] font-extrabold m-0" style={{ color: 'var(--adm-text)' }}>{title}</h2>
      <p className="mt-1 mb-3" style={{ color: 'var(--adm-text)' }}>{children}</p>
      {action}
    </section>
  )
}

export function Pager({ page, totalPages, total, noun, onPage }: { page: number; totalPages: number; total: number; noun: string; onPage: (p: number) => void }) {
  if (totalPages <= 1) return null
  return (
    <nav aria-label="Páginas" className="flex flex-wrap items-center justify-center gap-3 mt-6">
      <button type="button" className="adm-btn-line" disabled={page <= 1} onClick={() => onPage(page - 1)}>Anterior</button>
      <span style={{ color: 'var(--adm-muted)' }}>Página {page} de {totalPages} · {total} {noun}</span>
      <button type="button" className="adm-btn-line" disabled={page >= totalPages} onClick={() => onPage(page + 1)}>Siguiente</button>
    </nav>
  )
}

export function Loading() {
  return <p className="mt-6" style={{ color: 'var(--adm-muted)' }}>Cargando…</p>
}
