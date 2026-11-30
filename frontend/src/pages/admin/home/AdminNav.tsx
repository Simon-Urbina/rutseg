import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

export interface PlatformStats { courseCount: number; labCount: number; userCount: number }

const svg = (children: ReactNode) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
)
const ICONS = {
  cursos: svg(<><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" /></>),
  usuarios: svg(<><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></>),
  estadisticas: svg(<><path d="M3 3v18h18" /><path d="m7 15 4-5 3 3 5-7" /></>),
  foro: svg(<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />),
  accesibilidad: svg(<><circle cx="12" cy="4.5" r="1.8" /><path d="M5 8.5 12 10l7-1.5" /><path d="M12 10v5l-3 6" /><path d="m12 15 3 6" /></>),
}

const n = (x: number, one: string, many: string) => `${x} ${x === 1 ? one : many}`

/** "Ir a": las secciones del panel, con lo que contiene cada una y los pendientes del foro y accesibilidad. */
export default function AdminNav({ stats, forumCount, a11yCount }: { stats: PlatformStats | null; forumCount: number | null; a11yCount: number | null }) {
  const items: { to: string; title: string; sub: string; icon: ReactNode; pending?: number | null }[] = [
    { to: '/admin/courses', title: 'Cursos y contenido', icon: ICONS.cursos,
      sub: `${stats ? `${n(stats.courseCount, 'curso', 'cursos')} · ${n(stats.labCount, 'lab', 'labs')}. ` : ''}Módulos, labs, preguntas y actividades.` },
    { to: '/admin/users', title: 'Usuarios', icon: ICONS.usuarios,
      sub: `${stats ? `${n(stats.userCount, 'persona', 'personas')}. ` : ''}Cuenta, rol y contraseña.` },
    { to: '/admin/analytics', title: 'Estadísticas', icon: ICONS.estadisticas, sub: 'El parte, La Ruta de cada curso y todas las cifras.' },
    { to: '/admin/foro', title: 'Foro', icon: ICONS.foro, sub: 'Reportes, comentarios ocultos y baneos.', pending: forumCount },
    { to: '/admin/accesibilidad', title: 'Accesibilidad', icon: ICONS.accesibilidad, sub: 'Barreras que reportan las personas.', pending: a11yCount },
  ]
  return (
    <nav aria-labelledby="ir-a-titulo" className="mt-14">
      <h2 id="ir-a-titulo" className="adm-display text-[1.4rem] font-extrabold m-0" style={{ color: 'var(--adm-text)' }}>Ir a</h2>
      <ul className="list-none p-0 mt-5 mb-0 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-x-10">
        {items.map(it => (
          <li key={it.to}>
            <Link to={it.to} className="adm-nav-link grid grid-cols-[40px_minmax(0,1fr)] gap-4 py-4 border-t border-[var(--adm-line)] no-underline">
              <span className="w-10 h-10 rounded-xl grid place-items-center border border-[var(--adm-line)]" style={{ color: 'var(--adm-cyan)' }}>{it.icon}</span>
              <span className="min-w-0">
                <span className="adm-nav-title adm-display block text-[1.1rem] font-semibold" style={{ color: 'var(--adm-text)' }}>
                  {it.title}
                  {!!it.pending && (
                    <span className="adm-pill ml-2 align-[2px]">
                      {it.pending}<span className="sr-only"> pendientes</span>
                    </span>
                  )}
                </span>
                <span className="block text-[0.9rem]" style={{ color: 'var(--adm-muted)' }}>{it.sub}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
