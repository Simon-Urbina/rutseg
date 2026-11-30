import { useEffect, useId, useState } from 'react'
import { Link } from 'react-router-dom'
import { adminApi, type AdminUserListResponse, type UserFilter } from '../../lib/adminApi'
import AdminShell from './AdminShell'
import { StateTag } from './moderation/ui'
import { isStale, lastSeen, usersTitle } from './users/text'

const PAGE_SIZE = 20
const FILTERS: { value: UserFilter; label: string }[] = [
  { value: 'todas', label: 'Todas' },
  { value: 'inactivas', label: 'Sin practicar hace 7 días o más' },
  { value: 'admins', label: 'Administradores' },
]
const date = (iso: string) => new Date(iso).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'America/Bogota' })
const pts = (n: number) => n.toLocaleString('es-CO')

/** Usuarios (§6, paso 3): quién está en RutSeg, quién sigue practicando y acceso a la ficha de cada persona. */
export default function AdminUsersPage() {
  const [page, setPage] = useState(1)
  const [draft, setDraft] = useState('')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<UserFilter>('todas')
  const [result, setResult] = useState<{ key: string; data: AdminUserListResponse } | null>(null)
  const [error, setError] = useState('')
  const [now] = useState(() => new Date())
  const searchId = useId()
  const key = `${page}|${search}|${filter}`

  useEffect(() => {
    let alive = true
    adminApi.listUsers({ page, limit: PAGE_SIZE, search: search || undefined, filter })
      .then(data => { if (alive) { setResult({ key, data }); setError('') } })
      .catch(e => { if (alive) setError((e as Error).message) })
    return () => { alive = false }
  }, [key, page, search, filter])

  const data = result?.data ?? null
  const loading = result?.key !== key && !error
  const summary = data?.summary

  return (
    <AdminShell crumbs={[{ label: 'Panel', to: '/admin' }, { label: 'Usuarios' }]}>
      <h1 className="adm-display text-[clamp(2rem,4vw,2.8rem)] font-extrabold leading-[1.08] mt-4 mb-2" style={{ color: 'var(--adm-text)' }}>
        {summary ? usersTitle(summary.total) : 'Usuarios'}
      </h1>
      {summary && (
        <p className="m-0" style={{ color: 'var(--adm-muted)' }}>
          {summary.admins === 1 ? '1 administrador' : `${summary.admins} administradores`} · {summary.activeThisWeek === 1 ? '1 practicó esta semana' : `${summary.activeThisWeek} practicaron esta semana`}
        </p>
      )}

      <form role="search" className="flex flex-wrap gap-2.5 mt-6" onSubmit={e => { e.preventDefault(); setPage(1); setSearch(draft.trim()) }}>
        <label htmlFor={searchId} className="sr-only">Buscar por usuario o correo</label>
        <input id={searchId} type="search" value={draft} onChange={e => setDraft(e.target.value)} placeholder="Buscar por usuario o correo…"
          className="adm-input flex-1 min-w-[14rem] !mt-0" />
        <button type="submit" className="adm-button">Buscar</button>
      </form>
      <div role="group" aria-label="Filtrar" className="flex flex-wrap gap-2 mt-3">
        {FILTERS.map(f => (
          <button key={f.value} type="button" className="adm-chip" aria-pressed={filter === f.value} onClick={() => { setPage(1); setFilter(f.value) }}>{f.label}</button>
        ))}
      </div>

      {error && <p role="alert" className="mt-6" style={{ color: 'var(--adm-bad)' }}>{error}</p>}
      {!data && !error && <p className="mt-6" style={{ color: 'var(--adm-muted)' }}>Cargando…</p>}

      {data && data.data.length === 0 && (
        <p className="mt-6" style={{ color: 'var(--adm-muted)' }}>
          {search ? `Nadie coincide con "${search}"` : filter === 'inactivas' ? 'Todas las personas practicaron en los últimos 7 días' : 'No hay personas en este filtro'}.
        </p>
      )}

      {data && data.data.length > 0 && (
        <div className="adm-card relative overflow-x-auto adm-scroll mt-6" tabIndex={0} role="region" aria-label="Lista de personas" aria-busy={loading}
          style={{ opacity: loading ? 0.6 : 1 }}>
          <table className="adm-users w-full border-collapse text-[0.95rem]" style={{ color: 'var(--adm-text)' }}>
            <thead>
              <tr style={{ color: 'var(--adm-muted)' }}>
                <th scope="col">Persona</th>
                <th scope="col">Rol</th>
                <th scope="col" className="text-right">Puntos</th>
                <th scope="col">Última vez</th>
                <th scope="col">Se registró</th>
              </tr>
            </thead>
            <tbody>
              {data.data.map(u => (
                <tr key={u.id}>
                  <td className="[overflow-wrap:anywhere]">
                    <Link to={`/admin/users/${u.id}`} className="adm-nav-link font-semibold"><span className="adm-nav-title">{u.username}</span></Link>
                    <span className="block text-[0.88rem] break-all" style={{ color: 'var(--adm-muted)' }}>{u.email}</span>
                  </td>
                  <td data-label="Rol">{u.role === 'admin' ? <StateTag tone="info">Administrador</StateTag> : 'Estudiante'}</td>
                  <td data-label="Puntos" className="text-right tabular-nums">{pts(u.points)}</td>
                  <td data-label="Última vez">
                    <span className="whitespace-nowrap">{lastSeen(u.lastActiveAt, now)}</span>
                    {isStale(u.lastActiveAt, now) && <> <StateTag tone="watch">Sin volver</StateTag></>}
                  </td>
                  <td data-label="Se registró" className="whitespace-nowrap">{date(u.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data && data.totalPages > 1 && (
        <nav aria-label="Páginas" className="flex flex-wrap items-center justify-center gap-3 mt-6">
          <button type="button" className="adm-btn-line" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Anterior</button>
          <span style={{ color: 'var(--adm-muted)' }}>Página {page} de {data.totalPages} · {data.total} personas</span>
          <button type="button" className="adm-btn-line" disabled={page >= data.totalPages} onClick={() => setPage(p => p + 1)}>Siguiente</button>
        </nav>
      )}
    </AdminShell>
  )
}
