import { useEffect, useState, lazy, Suspense } from 'react'
import { useTheme } from '../../context/ThemeContext'
import { api } from '../../lib/api'
import { reasonLabel } from '../../lib/forum'
import { ErrorBanner } from './AdminFormControls'
import { PageShell, Breadcrumb } from './AdminCourseDetailPage'

const ForumMarkdown = lazy(() => import('../../components/ForumMarkdown'))

interface Reported {
  commentId: string
  content: string
  parentId: string | null
  createdAt: string
  deletedAt: string | null
  hiddenAt: string | null
  hiddenReason: string | null
  authorId: string | null
  authorUsername: string | null
  reports: { reason: string; detail: string | null; reporter: string | null; createdAt: string }[]
}

interface Ban {
  id: string
  userId: string
  username: string | null
  reason: string
  createdAt: string
  endsAt: string | null
  liftedAt: string | null
  bannedBy: string | null
}

const DURATIONS: { days: number | null; label: string }[] = [
  { days: 1, label: '1 día' }, { days: 7, label: '7 días' }, { days: 30, label: '30 días' }, { days: null, label: 'Permanente' },
]

const fmt = (iso: string) => new Date(iso).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' })
const isActive = (b: Ban) => !b.liftedAt && (!b.endsAt || new Date(b.endsAt) > new Date())

/** Moderación del foro: reportes pendientes (restaurar, borrar, banear al autor) y baneos. */
export default function AdminForumPage() {
  const { theme } = useTheme()
  const isDark = theme === 'dark'
  const text = isDark ? '#C8D5EE' : '#0A1545'
  const muted = isDark ? '#8AA6EA' : '#3A5FBB'
  const border = isDark ? 'rgba(123,159,232,0.20)' : 'rgba(26,63,150,0.15)'
  const panel = { background: isDark ? 'rgba(13,27,70,0.70)' : '#f8faff', '--hud-border': border, '--hud-border-hover': border } as React.CSSProperties
  const field = { background: isDark ? 'rgba(6,13,31,0.6)' : '#fff', color: text }

  const [reports, setReports] = useState<Reported[] | null>(null)
  const [bans, setBans] = useState<Ban[] | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const [banFor, setBanFor] = useState<{ userId: string; username: string; reason: string } | null>(null)
  const [banDays, setBanDays] = useState<number | null>(7)

  const load = () => {
    setError('')
    api.get<Reported[]>('/api/admin/forum/reports').then(setReports).catch(e => setError(e.message))
    api.get<Ban[]>('/api/admin/forum/bans').then(setBans).catch(e => setError(e.message))
  }
  useEffect(load, [])

  async function act(key: string, fn: () => Promise<unknown>) {
    setBusy(key); setError('')
    try { await fn(); load() } catch (e: unknown) { setError(e instanceof Error ? e.message : 'No se pudo completar.') }
    setBusy(null)
  }

  async function submitBan(e: React.FormEvent) {
    e.preventDefault()
    if (!banFor) return
    await act('ban', () => api.post('/api/admin/forum/bans', { userId: banFor.userId, reason: banFor.reason, days: banDays }))
    setBanFor(null)
  }

  const btn = 'px-3 py-1.5 rounded-lg text-[0.75rem] font-semibold border disabled:opacity-40'

  return (
    <PageShell isDark={isDark}>
      <Breadcrumb isDark={isDark} items={[{ label: 'Panel', to: '/admin' }, { label: 'Foro' }]} />
      <h1 className="font-display mt-6 mb-2" style={{ fontSize: 'clamp(1.8rem, 3vw, 2.4rem)', color: text }}>Moderación del foro</h1>
      <p className="text-[0.875rem] mb-8" style={{ color: muted }}>
        Con 3 reportes de personas distintas, un comentario se oculta solo hasta que lo revises. Los baneos son solo del foro: la persona sigue estudiando.
      </p>
      {error && <div className="mb-6"><ErrorBanner message={error} isDark={isDark} /></div>}

      {/* Formulario de baneo */}
      {banFor && (
        <form onSubmit={submitBan} className="hud-panel hud-static p-5 mb-8 space-y-3" style={panel} aria-labelledby="ban-titulo">
          <h2 id="ban-titulo" className="text-[1rem] font-semibold" style={{ color: text }}>Banear a {banFor.username} del foro</h2>
          <fieldset>
            <legend className="text-[0.8125rem] mb-1.5" style={{ color: muted }}>Duración</legend>
            <div className="flex flex-wrap gap-2">
              {DURATIONS.map(d => (
                <button key={d.label} type="button" aria-pressed={banDays === d.days} onClick={() => setBanDays(d.days)}
                  className={btn} style={{ borderColor: banDays === d.days ? '#2596be' : border, background: banDays === d.days ? '#1A3F96' : 'transparent', color: banDays === d.days ? '#fff' : text }}>
                  {d.label}
                </button>
              ))}
            </div>
          </fieldset>
          <label className="block text-[0.8125rem]" style={{ color: muted }}>
            Motivo (lo verá la persona al intentar publicar)
            <input value={banFor.reason} onChange={e => setBanFor({ ...banFor, reason: e.target.value })} maxLength={300} required minLength={3}
              className="tech-input mt-1 px-3 py-2 text-[0.875rem]" style={field} />
          </label>
          <div className="flex gap-3">
            <button type="submit" disabled={busy === 'ban'} className={btn} style={{ background: '#B23B3B', borderColor: '#B23B3B', color: '#fff' }}>
              {busy === 'ban' ? 'Baneando…' : 'Banear'}
            </button>
            <button type="button" onClick={() => setBanFor(null)} className="text-[0.8125rem] underline" style={{ color: muted }}>Cancelar</button>
          </div>
        </form>
      )}

      {/* Reportes */}
      <section aria-labelledby="reportes" className="mb-12">
        <h2 id="reportes" className="text-[1.125rem] font-semibold mb-4" style={{ color: text }}>
          Reportes pendientes {reports && <span style={{ color: muted }}>({reports.length})</span>}
        </h2>
        {!reports ? <p style={{ color: muted }}>Cargando…</p> : reports.length === 0 ? (
          <p className="text-[0.875rem]" style={{ color: muted }}>No hay reportes por revisar.</p>
        ) : (
          <ul className="space-y-4">
            {reports.map(r => (
              <li key={r.commentId} className="hud-panel hud-static p-5" style={panel}>
                <div className="flex flex-wrap items-center gap-2 mb-2 text-[0.8125rem]">
                  <span className="font-mono font-semibold" style={{ color: text }}>{r.authorUsername ?? 'Usuario eliminado'}</span>
                  <span style={{ color: muted }}>· {r.parentId ? 'respuesta' : 'hilo'} · {fmt(r.createdAt)}</span>
                  {r.hiddenAt && <span className="px-2 py-0.5 rounded font-mono text-[0.6875rem]" style={{ background: 'rgba(245,197,0,0.15)', color: isDark ? '#F5C500' : '#7A6500' }}>OCULTO</span>}
                  {r.deletedAt && <span className="px-2 py-0.5 rounded font-mono text-[0.6875rem] text-error">BORRADO</span>}
                </div>
                <div className="text-[0.875rem] rounded-lg p-3 mb-3" style={{ border: `1px solid ${border}`, color: text }}>
                  <Suspense fallback={<p className="whitespace-pre-wrap">{r.content}</p>}>
                    <ForumMarkdown content={r.content} isDark={isDark} />
                  </Suspense>
                </div>
                <p className="text-[0.75rem] font-semibold mb-1" style={{ color: muted }}>
                  {r.reports.length} {r.reports.length === 1 ? 'reporte' : 'reportes'}
                </p>
                <ul className="space-y-1 mb-4">
                  {r.reports.map((rep, i) => (
                    <li key={i} className="text-[0.8125rem]" style={{ color: text }}>
                      <strong>{reasonLabel(rep.reason)}</strong>
                      {rep.detail && <span style={{ color: muted }}> — “{rep.detail}”</span>}
                      <span style={{ color: muted }}> · {rep.reporter ?? 'cuenta borrada'} · {fmt(rep.createdAt)}</span>
                    </li>
                  ))}
                </ul>
                <div className="flex flex-wrap gap-2">
                  <button type="button" disabled={!!busy} onClick={() => act(r.commentId, () => api.post(`/api/admin/forum/comments/${r.commentId}/restore`, {}))}
                    className={btn} style={{ borderColor: border, color: text }}>
                    {r.hiddenAt ? 'Restaurar (no pasa nada)' : 'Descartar reportes'}
                  </button>
                  {!r.deletedAt && (
                    <button type="button" disabled={!!busy} onClick={() => act(r.commentId, () => api.post(`/api/admin/forum/comments/${r.commentId}/remove`, {}))}
                      className={btn} style={{ borderColor: '#B23B3B', color: isDark ? '#f87171' : '#B23B3B' }}>
                      Borrar comentario
                    </button>
                  )}
                  {r.authorId && r.authorUsername && (
                    <button type="button" disabled={!!busy}
                      onClick={() => { setBanDays(7); setBanFor({ userId: r.authorId!, username: r.authorUsername!, reason: reasonLabel(r.reports[0]?.reason ?? 'otro') }); window.scrollTo({ top: 0, behavior: 'smooth' }) }}
                      className={btn} style={{ borderColor: border, color: text }}>
                      Banear a {r.authorUsername}…
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Baneos */}
      <section aria-labelledby="baneos">
        <h2 id="baneos" className="text-[1.125rem] font-semibold mb-4" style={{ color: text }}>Baneos (vigentes y de los últimos 90 días)</h2>
        {!bans ? <p style={{ color: muted }}>Cargando…</p> : bans.length === 0 ? (
          <p className="text-[0.875rem]" style={{ color: muted }}>Nadie ha sido baneado.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[0.8125rem]" style={{ color: text }}>
              <thead>
                <tr style={{ color: muted }}>
                  {['Persona', 'Motivo', 'Desde', 'Hasta', 'Estado', ''].map(h => <th key={h} className="text-left font-semibold py-2 pr-3">{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {bans.map(b => (
                  <tr key={b.id} style={{ borderTop: `1px solid ${border}` }}>
                    <td className="py-2 pr-3 font-mono">{b.username ?? '—'}</td>
                    <td className="py-2 pr-3">{b.reason}</td>
                    <td className="py-2 pr-3 whitespace-nowrap">{fmt(b.createdAt)}</td>
                    <td className="py-2 pr-3 whitespace-nowrap">{b.endsAt ? fmt(b.endsAt) : 'Permanente'}</td>
                    <td className="py-2 pr-3">{isActive(b) ? 'Vigente' : b.liftedAt ? 'Levantado' : 'Terminó'}</td>
                    <td className="py-2">
                      {isActive(b) && (
                        <button type="button" disabled={!!busy} onClick={() => act(b.id, () => api.post(`/api/admin/forum/bans/${b.id}/lift`, {}))}
                          className={btn} style={{ borderColor: border, color: text }}>
                          Levantar
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </PageShell>
  )
}
