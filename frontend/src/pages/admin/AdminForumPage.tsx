import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { useTheme } from '../../context/ThemeContext'
import { api } from '../../lib/api'
import { reasonLabel } from '../../lib/forum'
import AdminShell from './AdminShell'
import { ago } from './home/summary'
import { banDone, banLabel, banState, forumTitle } from './moderation/text'
import { StateTag, StatusMessage } from './moderation/ui'
import { useStatusMessage } from './moderation/useStatusMessage'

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
const date = (iso: string) => new Date(iso).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'America/Bogota' })
const STATE = { vigente: { tone: 'bad', label: 'Vigente' }, levantado: { tone: 'info', label: 'Levantado' }, termino: { tone: 'info', label: 'Terminó' } } as const

/** Moderación del foro: comentarios reportados (restaurar, borrar con confirmación, banear al autor) y baneos. */
export default function AdminForumPage() {
  const { theme } = useTheme()
  const isDark = theme === 'dark'
  const [reports, setReports] = useState<Reported[] | null>(null)
  const [bans, setBans] = useState<Ban[] | null>(null)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const [confirmFor, setConfirmFor] = useState<string | null>(null)
  const [banFor, setBanFor] = useState<{ commentId: string; userId: string; username: string; reason: string } | null>(null)
  const [banDays, setBanDays] = useState<number | null>(7)
  const [status, showStatus] = useStatusMessage()
  const [now] = useState(() => new Date())
  const firstInPanel = useRef<HTMLButtonElement>(null)

  const load = useCallback(() => {
    api.get<Reported[]>('/api/admin/forum/reports').then(r => { setReports(r); setLoadError('') }).catch(e => setLoadError(e.message))
    api.get<Ban[]>('/api/admin/forum/bans').then(setBans).catch(e => setLoadError(e.message))
  }, [])
  useEffect(load, [load])

  // Al abrir la confirmación o el formulario de baneo, el foco entra en él
  useEffect(() => { if (confirmFor || banFor) firstInPanel.current?.focus() }, [confirmFor, banFor])

  async function act(key: string, fn: () => Promise<unknown>, done: string) {
    setBusy(key); setActionError('')
    try {
      await fn()
      setConfirmFor(null); setBanFor(null)
      showStatus(done)
      load()
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'No se pudo completar la acción.')
    } finally {
      setBusy(null)
    }
  }

  const closePanel = (triggerId: string) => {
    setConfirmFor(null); setBanFor(null)
    requestAnimationFrame(() => document.getElementById(triggerId)?.focus())
  }

  const pending = reports?.length ?? 0

  return (
    <AdminShell crumbs={[{ label: 'Panel', to: '/admin' }, { label: 'Foro' }]}>
      <h1 className="adm-display text-[clamp(2rem,4vw,2.8rem)] font-extrabold leading-[1.08] mt-4 mb-2 max-w-[24ch]" style={{ color: 'var(--adm-text)' }}>
        {reports ? forumTitle(pending) : 'Revisando el foro…'}
      </h1>
      <p className="m-0 max-w-[68ch]" style={{ color: 'var(--adm-muted)' }}>
        Con 3 reportes de personas distintas, un comentario se oculta solo hasta que lo revises. Los baneos son solo del foro: la persona sigue estudiando.
      </p>

      {loadError && <p role="alert" className="mt-4" style={{ color: 'var(--adm-bad)' }}>{loadError}</p>}
      {actionError && <p role="alert" className="mt-4 font-semibold" style={{ color: 'var(--adm-bad)' }}>{actionError}</p>}
      {reports && pending === 0 && (
        <p className="flex items-center gap-3 mt-4 mb-0" style={{ color: 'var(--adm-muted)' }}>
          <StateTag tone="good">No hay reportes pendientes</StateTag>
        </p>
      )}

      {pending > 0 && (
        <section aria-labelledby="reportes-titulo" className="mt-10">
          <h2 id="reportes-titulo" className="sr-only">Comentarios reportados</h2>
          {reports!.map(r => {
            const author = r.authorUsername ?? 'Usuario eliminado'
            const restoreLabel = r.hiddenAt ? 'Restaurar, no pasa nada' : 'Descartar reportes'
            return (
              <article key={r.commentId} className="py-7 border-t border-[var(--adm-line)]" aria-labelledby={`autor-${r.commentId}`}>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[0.9rem]" style={{ color: 'var(--adm-muted)' }}>
                  <h3 id={`autor-${r.commentId}`} className="m-0 font-mono font-semibold text-[0.95rem]" style={{ color: 'var(--adm-text)' }}>
                    <span className="sr-only">Comentario de </span>{author}
                  </h3>
                  <span>{r.parentId ? 'respuesta' : 'hilo'} · {ago(r.createdAt, now)}</span>
                  {r.deletedAt ? <StateTag tone="bad">Borrado</StateTag> : r.hiddenAt && <StateTag tone="watch">Oculto hasta que lo revises</StateTag>}
                </div>

                <div className="adm-card px-5 py-4 my-4 break-words" style={{ color: 'var(--adm-text)' }}>
                  <Suspense fallback={<p className="whitespace-pre-wrap m-0">{r.content}</p>}>
                    <ForumMarkdown content={r.content} isDark={isDark} />
                  </Suspense>
                </div>

                <p className="m-0 mb-1 adm-display font-semibold" style={{ color: 'var(--adm-text)' }}>
                  {r.reports.length} {r.reports.length === 1 ? 'reporte' : 'reportes'}
                </p>
                <ul className="list-none p-0 m-0 mb-4 text-[0.92rem]">
                  {r.reports.map((rep, i) => (
                    <li key={i} className="py-0.5" style={{ color: 'var(--adm-text)' }}>
                      <strong>{reasonLabel(rep.reason)}</strong>
                      {rep.detail && <span style={{ color: 'var(--adm-muted)' }}> — “{rep.detail}”</span>}
                      <span style={{ color: 'var(--adm-muted)' }}> · {rep.reporter ?? 'cuenta borrada'} · {ago(rep.createdAt, now)}</span>
                    </li>
                  ))}
                </ul>

                <div className="flex flex-wrap gap-2.5 items-center">
                  <button type="button" className="adm-btn-line" disabled={!!busy}
                    onClick={() => act(r.commentId, () => api.post(`/api/admin/forum/comments/${r.commentId}/restore`, {}), r.hiddenAt ? 'Comentario restaurado.' : 'Reportes descartados.')}>
                    {busy === r.commentId ? 'Guardando…' : restoreLabel}
                  </button>
                  {!r.deletedAt && (
                    <button type="button" id={`borrar-${r.commentId}`} className="adm-btn-bad" disabled={!!busy}
                      aria-expanded={confirmFor === r.commentId} onClick={() => { setBanFor(null); setConfirmFor(r.commentId) }}>
                      Borrar comentario
                    </button>
                  )}
                  {r.authorId && r.authorUsername && (
                    <button type="button" id={`banear-${r.commentId}`} className="adm-btn-line" disabled={!!busy}
                      aria-expanded={banFor?.commentId === r.commentId}
                      onClick={() => {
                        setConfirmFor(null); setBanDays(7)
                        setBanFor({ commentId: r.commentId, userId: r.authorId!, username: r.authorUsername!, reason: reasonLabel(r.reports[0]?.reason ?? 'otro') })
                      }}>
                      Banear a {r.authorUsername}…
                    </button>
                  )}
                </div>

                {confirmFor === r.commentId && (
                  <div className="mt-4 py-3.5 px-4 border-l-[3px] border-[var(--adm-bad)]">
                    <p className="m-0 mb-3" style={{ color: 'var(--adm-text)' }}>
                      <strong>¿Borrar este comentario?</strong> Desaparece del foro para todos y no se puede deshacer.
                    </p>
                    <div className="flex flex-wrap gap-4 items-center">
                      <button ref={firstInPanel} type="button" className="adm-btn-bad-solid" disabled={!!busy}
                        onClick={() => act(r.commentId, () => api.post(`/api/admin/forum/comments/${r.commentId}/remove`, {}), 'Comentario borrado.')}>
                        {busy === r.commentId ? 'Borrando…' : 'Sí, borrar'}
                      </button>
                      <button type="button" className="adm-text-btn" onClick={() => closePanel(`borrar-${r.commentId}`)}>Cancelar</button>
                    </div>
                  </div>
                )}

                {banFor?.commentId === r.commentId && (
                  <form className="mt-4 py-4 px-5 border-l-[3px] border-[var(--adm-watch)]" aria-labelledby={`ban-${r.commentId}`}
                    onSubmit={e => {
                      e.preventDefault()
                      const b = banFor
                      act('ban', () => api.post('/api/admin/forum/bans', { userId: b.userId, reason: b.reason, days: banDays }), banDone(b.username, banDays))
                    }}>
                    <h4 id={`ban-${r.commentId}`} className="adm-display text-[1.05rem] font-semibold m-0 mb-3" style={{ color: 'var(--adm-text)' }}>
                      Banear a {banFor.username} del foro
                    </h4>
                    <fieldset className="border-0 p-0 m-0 mb-3">
                      <legend className="font-semibold mb-2" style={{ color: 'var(--adm-text)' }}>Por cuánto tiempo</legend>
                      <div className="flex flex-wrap gap-2">
                        {DURATIONS.map((d, i) => (
                          <button key={d.label} ref={i === 0 ? firstInPanel : undefined} type="button" className="adm-chip" aria-pressed={banDays === d.days} onClick={() => setBanDays(d.days)}>
                            {d.label}
                          </button>
                        ))}
                      </div>
                    </fieldset>
                    <label className="block font-semibold" style={{ color: 'var(--adm-text)' }}>
                      Motivo <span className="font-normal" style={{ color: 'var(--adm-muted)' }}>(lo verá la persona al intentar publicar)</span>
                      <input className="adm-input" value={banFor.reason} maxLength={300} required minLength={3}
                        onChange={e => setBanFor({ ...banFor, reason: e.target.value })} />
                    </label>
                    <div className="flex flex-wrap gap-4 items-center mt-4">
                      <button type="submit" className="adm-btn-bad-solid" disabled={busy === 'ban'}>{busy === 'ban' ? 'Baneando…' : banLabel(banDays)}</button>
                      <button type="button" className="adm-text-btn" onClick={() => closePanel(`banear-${r.commentId}`)}>Cancelar</button>
                    </div>
                  </form>
                )}
              </article>
            )
          })}
        </section>
      )}

      <section aria-labelledby="baneos-titulo" className="mt-14">
        <h2 id="baneos-titulo" className="adm-display text-[1.4rem] font-extrabold m-0" style={{ color: 'var(--adm-text)' }}>Baneos</h2>
        <p className="mt-1 mb-4" style={{ color: 'var(--adm-muted)' }}>Los vigentes y los de los últimos 90 días.</p>
        {!bans ? <p style={{ color: 'var(--adm-muted)' }}>Cargando…</p> : bans.length === 0 ? (
          <p style={{ color: 'var(--adm-muted)' }}>Nadie ha sido baneado.</p>
        ) : (
          <div className="adm-card relative overflow-x-auto adm-scroll" tabIndex={0} role="region" aria-labelledby="baneos-titulo">
            <table className="w-full border-collapse text-[0.92rem]" style={{ color: 'var(--adm-text)' }}>
              <thead>
                <tr style={{ color: 'var(--adm-muted)' }}>
                  {['Persona', 'Motivo', 'Desde', 'Hasta', 'Estado'].map(h => <th key={h} scope="col" className="text-left font-semibold px-4 py-3 border-b border-[var(--adm-line)]">{h}</th>)}
                  <th scope="col" className="px-4 py-3 border-b border-[var(--adm-line)]"><span className="sr-only">Acción</span></th>
                </tr>
              </thead>
              <tbody>
                {bans.map((b, i) => {
                  const state = STATE[banState(b, now)]
                  const cell = `px-4 py-3 align-top ${i < bans.length - 1 ? 'border-b border-[var(--adm-line)]' : ''}`
                  return (
                    <tr key={b.id}>
                      <td className={`${cell} font-mono`}>{b.username ?? '—'}</td>
                      <td className={cell}>{b.reason}</td>
                      <td className={`${cell} whitespace-nowrap`}>{date(b.createdAt)}</td>
                      <td className={`${cell} whitespace-nowrap`}>{b.endsAt ? date(b.endsAt) : 'Permanente'}</td>
                      <td className={cell}><StateTag tone={state.tone}>{state.label}</StateTag></td>
                      <td className={cell}>
                        {state.label === 'Vigente' && (
                          <button type="button" className="adm-btn-line" disabled={!!busy} aria-label={`Levantar el baneo de ${b.username ?? 'esta persona'}`}
                            onClick={() => act(b.id, () => api.post(`/api/admin/forum/bans/${b.id}/lift`, {}), 'Baneo levantado.')}>
                            Levantar
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <StatusMessage message={status} />
    </AdminShell>
  )
}
