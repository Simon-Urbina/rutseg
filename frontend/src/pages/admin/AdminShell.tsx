import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import '@fontsource/bricolage-grotesque/600.css'
import '@fontsource/bricolage-grotesque/800.css'
import '../../styles/admin.css'
import Header from '../../components/Header'

export interface Crumb { label: string; to?: string }

/** Migas de pan del panel. */
export function Crumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Migas de pan" className="text-[0.875rem]">
      <ol className="list-none p-0 m-0 flex flex-wrap gap-x-2" style={{ color: 'var(--adm-muted)' }}>
        {items.map((c, i) => (
          <li key={`${i}-${c.label}`} className="flex gap-2 min-w-0 [overflow-wrap:anywhere]">
            {i > 0 && <span aria-hidden="true">/</span>}
            {c.to ? <Link to={c.to} className="adm-link inline-block py-1">{c.label}</Link> : <span aria-current="page" className="inline-block py-1">{c.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  )
}

/** Base de las páginas del panel con el estilo nuevo (§6): fondo, encabezado, contenedor y migas. */
export default function AdminShell({ crumbs, children }: { crumbs?: Crumb[]; children: ReactNode }) {
  return (
    <div className="adm-page">
      <Header />
      <main id="contenido" tabIndex={-1} className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-14">
        {crumbs && crumbs.length > 0 && <Crumbs items={crumbs} />}
        {children}
      </main>
    </div>
  )
}
