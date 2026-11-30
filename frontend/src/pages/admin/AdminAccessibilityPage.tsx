import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../lib/api'
import AdminShell from './AdminShell'
import { ago } from './home/summary'
import { a11yTitle } from './moderation/text'
import { StateTag, StatusMessage } from './moderation/ui'
import { useStatusMessage } from './moderation/useStatusMessage'

interface Report {
  id: string
  username: string | null
  page: string | null
  category: string
  description: string
  assistive: string | null
  email: string | null
  createdAt: string
  resolvedAt: string | null
  adminNote: string | null
}

const CATEGORY: Record<string, string> = {
  lector: 'Lector de pantalla', teclado: 'Solo teclado', contraste: 'Colores o contraste', tamano: 'Tamaño o zoom',
  daltonismo: 'Daltonismo', movil: 'Celular o táctil', video: 'Sonido, video o animaciones', otro: 'Otra cosa',
}
const day = (iso: string) => new Date(iso).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', timeZone: 'America/Bogota' })

/** §11: reportes de barreras de accesibilidad enviados desde /accesibilidad. */
export default function AdminAccessibilityPage() {
  const [all, setAll] = useState(false)
  const [result, setResult] = useState<{ all: boolean; reports: Report[] } | null>(null)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const [notes, setNotes] = useState<Record<string, string>>({})
  const [status, showStatus] = useStatusMessage()
  const [now] = useState(() => new Date())

  const load = useCallback((wantAll: boolean) => {
    api.get<Report[]>(`/api/admin/accessibility/reports${wantAll ? '?estado=todos' : ''}`)
      .then(reports => { setResult({ all: wantAll, reports }); setLoadError('') })
      .catch(e => setLoadError(e.message))
  }, [])
  useEffect(() => { load(all) }, [all, load])

  async function act(id: string, path: string, body: unknown, done: string) {
    setBusy(id); setActionError('')
    try { await api.post(path, body); showStatus(done); load(all) }
    catch (e) { setActionError(e instanceof Error ? e.message : 'No se pudo completar la acción.') }
    finally { setBusy(null) }
  }

  const reports = result?.reports ?? null
  const open = reports?.filter(r => !r.resolvedAt).length ?? 0

  return (
    <AdminShell crumbs={[{ label: 'Panel', to: '/admin' }, { label: 'Accesibilidad' }]}>
      <h1 className="adm-display text-[clamp(2rem,4vw,2.8rem)] font-extrabold leading-[1.08] mt-4 mb-2 max-w-[24ch]" style={{ color: 'var(--adm-text)' }}>
        {reports ? a11yTitle(open) : 'Revisando los reportes…'}
      </h1>
      <p className="m-0 max-w-[68ch]" style={{ color: 'var(--adm-muted)' }}>
        Barreras que la gente reporta desde <Link to="/accesibilidad" className="adm-link">/accesibilidad</Link>. Si dejaron correo, respóndeles cuando quede resuelto.
      </p>
      <div role="group" aria-label="Qué reportes ver" className="flex flex-wrap gap-2 mt-6">
        {[{ v: false, l: 'Sin resolver' }, { v: true, l: 'Todos (últimos 180 días)' }].map(o => (
          <button key={o.l} type="button" className="adm-chip" aria-pressed={all === o.v} onClick={() => setAll(o.v)}>{o.l}</button>
        ))}
      </div>

      {loadError && <p role="alert" className="mt-4" style={{ color: 'var(--adm-bad)' }}>{loadError}</p>}
      {actionError && <p role="alert" className="mt-4 font-semibold" style={{ color: 'var(--adm-bad)' }}>{actionError}</p>}
      {reports && reports.length === 0 && (
        <p className="mt-5 mb-0"><StateTag tone="good">{all ? 'No hay reportes en los últimos 180 días' : 'No hay reportes por resolver'}</StateTag></p>
      )}

      {reports && reports.length > 0 && (
        <section aria-label={all ? 'Todos los reportes' : 'Reportes sin resolver'} className="mt-8" aria-busy={result?.all !== all}>
          {reports.map(r => {
            const noteId = `nota-${r.id}`
            return (
              <article key={r.id} className="py-7 border-t border-[var(--adm-line)]" aria-labelledby={`cat-${r.id}`}>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <h2 id={`cat-${r.id}`} className="adm-display text-[1.25rem] font-extrabold m-0" style={{ color: 'var(--adm-text)' }}>{CATEGORY[r.category] ?? r.category}</h2>
                  {r.resolvedAt && <StateTag tone="good">Resuelto el {day(r.resolvedAt)}</StateTag>}
                </div>
                <p className="mt-1 mb-0 text-[0.9rem]" style={{ color: 'var(--adm-muted)' }}>{r.username ?? 'Sin sesión'} · {ago(r.createdAt, now)}</p>
                <div className="adm-card px-5 py-4 my-4 whitespace-pre-wrap break-words" style={{ color: 'var(--adm-text)' }}>{r.description}</div>
                <dl className="grid gap-x-6 gap-y-1 m-0 mb-4 text-[0.92rem] sm:grid-cols-[repeat(3,auto)] sm:justify-start">
                  <div><dt className="inline" style={{ color: 'var(--adm-muted)' }}>Página: </dt><dd className="inline m-0 font-mono break-all" style={{ color: 'var(--adm-text)' }}>{r.page ?? '—'}</dd></div>
                  <div><dt className="inline" style={{ color: 'var(--adm-muted)' }}>Usa: </dt><dd className="inline m-0" style={{ color: 'var(--adm-text)' }}>{r.assistive ?? '—'}</dd></div>
                  <div><dt className="inline" style={{ color: 'var(--adm-muted)' }}>Correo: </dt><dd className="inline m-0 break-all" style={{ color: 'var(--adm-text)' }}>
                    {r.email ? <a href={`mailto:${r.email}?subject=${encodeURIComponent('Tu reporte de accesibilidad en RutSeg')}`} className="adm-link">{r.email}</a> : '—'}
                  </dd></div>
                </dl>
                {r.resolvedAt ? (
                  <div className="flex flex-wrap items-start gap-3">
                    {r.adminNote && <p className="m-0" style={{ color: 'var(--adm-text)' }}><strong>Nota:</strong> {r.adminNote}</p>}
                    <button type="button" className="adm-btn-line" disabled={!!busy}
                      onClick={() => act(r.id, `/api/admin/accessibility/reports/${r.id}/reopen`, {}, 'Reporte abierto de nuevo.')}>
                      Volver a abrir
                    </button>
                  </div>
                ) : (
                  <form className="flex flex-wrap items-end gap-3"
                    onSubmit={e => { e.preventDefault(); act(r.id, `/api/admin/accessibility/reports/${r.id}/resolve`, { note: notes[r.id]?.trim() || null }, 'Reporte marcado como resuelto.') }}>
                    <label htmlFor={noteId} className="flex-1 min-w-[14rem] font-semibold" style={{ color: 'var(--adm-text)' }}>
                      Nota <span className="font-normal" style={{ color: 'var(--adm-muted)' }}>(qué se arregló; opcional)</span>
                      <input id={noteId} className="adm-input" value={notes[r.id] ?? ''} maxLength={1000}
                        onChange={e => setNotes({ ...notes, [r.id]: e.target.value })} />
                    </label>
                    <button type="submit" className="adm-button" disabled={!!busy}>{busy === r.id ? 'Guardando…' : 'Marcar como resuelto'}</button>
                  </form>
                )}
              </article>
            )
          })}
        </section>
      )}

      <StatusMessage message={status} />
    </AdminShell>
  )
}
