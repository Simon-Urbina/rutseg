import { useEffect, useState } from 'react'
import { useTheme } from '../../context/ThemeContext'
import { api } from '../../lib/api'
import { ErrorBanner } from './AdminFormControls'
import { PageShell, Breadcrumb } from './AdminCourseDetailPage'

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

const fmt = (iso: string) => new Date(iso).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' })

/** §11: reportes de barreras de accesibilidad enviados desde /accesibilidad. */
export default function AdminAccessibilityPage() {
  const { theme } = useTheme()
  const isDark = theme === 'dark'
  const text = isDark ? '#C8D5EE' : '#0A1545'
  const muted = isDark ? '#8AA6EA' : '#3A5FBB'
  const border = isDark ? 'rgba(123,159,232,0.20)' : 'rgba(26,63,150,0.15)'
  const panel = { background: isDark ? 'rgba(13,27,70,0.70)' : '#f8faff', '--hud-border': border, '--hud-border-hover': border } as React.CSSProperties
  const field = { background: isDark ? 'rgba(6,13,31,0.6)' : '#fff', color: text }

  const [all, setAll] = useState(false)
  const [reports, setReports] = useState<Report[] | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const [notes, setNotes] = useState<Record<string, string>>({})

  const load = () => {
    setError('')
    api.get<Report[]>(`/api/admin/accessibility/reports${all ? '?estado=todos' : ''}`).then(setReports).catch(e => setError(e.message))
  }
  useEffect(load, [all]) // eslint-disable-line react-hooks/exhaustive-deps

  async function act(id: string, path: string, body: unknown = {}) {
    setBusy(id); setError('')
    try { await api.post(path, body); load() } catch (e: unknown) { setError(e instanceof Error ? e.message : 'No se pudo completar.') }
    setBusy(null)
  }

  const btn = 'px-3 py-1.5 rounded-lg text-[0.75rem] font-semibold border disabled:opacity-40'
  const open = reports?.filter(r => !r.resolvedAt).length ?? 0

  return (
    <PageShell isDark={isDark}>
      <Breadcrumb isDark={isDark} items={[{ label: 'Panel', to: '/admin' }, { label: 'Accesibilidad' }]} />
      <h1 className="font-display mt-6 mb-2" style={{ fontSize: 'clamp(1.8rem, 3vw, 2.4rem)', color: text }}>Reportes de accesibilidad</h1>
      <p className="text-[0.875rem] mb-6" style={{ color: muted }}>
        Barreras que la gente reporta desde <a href="/accesibilidad" className="underline">/accesibilidad</a>. Si dejaron correo, respóndeles cuando quede resuelto.
      </p>
      <div className="flex flex-wrap gap-2 mb-8" role="group" aria-label="Qué reportes ver">
        {[{ v: false, l: 'Sin resolver' }, { v: true, l: 'Todos (últimos 180 días)' }].map(o => (
          <button key={o.l} type="button" aria-pressed={all === o.v} onClick={() => setAll(o.v)} className={btn}
            style={{ borderColor: all === o.v ? '#2596be' : border, background: all === o.v ? '#1A3F96' : 'transparent', color: all === o.v ? '#fff' : text }}>
            {o.l}
          </button>
        ))}
      </div>
      {error && <div className="mb-6"><ErrorBanner message={error} isDark={isDark} /></div>}

      <section aria-labelledby="lista">
        <h2 id="lista" className="text-[1.125rem] font-semibold mb-4" style={{ color: text }}>
          {all ? 'Reportes' : 'Sin resolver'} {reports && <span style={{ color: muted }}>({all ? `${reports.length}, ${open} sin resolver` : reports.length})</span>}
        </h2>
        {!reports ? <p style={{ color: muted }}>Cargando…</p> : reports.length === 0 ? (
          <p className="text-[0.875rem]" style={{ color: muted }}>{all ? 'No hay reportes.' : 'No hay reportes por resolver.'}</p>
        ) : (
          <ul className="space-y-4">
            {reports.map(r => (
              <li key={r.id} className="hud-panel hud-static p-5" style={panel}>
                <div className="flex flex-wrap items-center gap-2 mb-2 text-[0.8125rem]">
                  <span className="font-semibold" style={{ color: text }}>{CATEGORY[r.category] ?? r.category}</span>
                  <span style={{ color: muted }}>· {r.username ?? 'sin sesión'} · {fmt(r.createdAt)}</span>
                  {r.resolvedAt && (
                    <span className="px-2 py-0.5 rounded font-mono text-[0.6875rem]" style={{ background: 'rgba(46,139,87,0.15)', color: isDark ? '#7DDBA3' : '#1F6B42' }}>
                      ✓ RESUELTO {fmt(r.resolvedAt)}
                    </span>
                  )}
                </div>
                <p className="text-[0.875rem] whitespace-pre-wrap rounded-lg p-3 mb-3" style={{ border: `1px solid ${border}`, color: text }}>{r.description}</p>
                <dl className="grid sm:grid-cols-3 gap-x-4 gap-y-1 text-[0.8125rem] mb-4">
                  <div><dt className="inline font-semibold" style={{ color: muted }}>Página: </dt><dd className="inline font-mono" style={{ color: text }}>{r.page ?? '—'}</dd></div>
                  <div><dt className="inline font-semibold" style={{ color: muted }}>Usa: </dt><dd className="inline" style={{ color: text }}>{r.assistive ?? '—'}</dd></div>
                  <div><dt className="inline font-semibold" style={{ color: muted }}>Correo: </dt><dd className="inline" style={{ color: text }}>
                    {r.email ? <a href={`mailto:${r.email}?subject=${encodeURIComponent('Tu reporte de accesibilidad en RutSeg')}`} className="underline">{r.email}</a> : '—'}
                  </dd></div>
                </dl>
                {r.resolvedAt ? (
                  <div className="flex flex-wrap items-center gap-3">
                    {r.adminNote && <p className="text-[0.8125rem]" style={{ color: text }}><strong>Nota:</strong> {r.adminNote}</p>}
                    <button type="button" disabled={!!busy} onClick={() => act(r.id, `/api/admin/accessibility/reports/${r.id}/reopen`)}
                      className={btn} style={{ borderColor: border, color: text }}>Volver a abrir</button>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-end gap-3">
                    <label className="flex-1 min-w-[14rem] text-[0.8125rem]" style={{ color: muted }}>
                      Nota (qué se arregló; opcional)
                      <input value={notes[r.id] ?? ''} onChange={e => setNotes({ ...notes, [r.id]: e.target.value })} maxLength={1000}
                        className="tech-input mt-1 w-full px-3 py-2 text-[0.875rem]" style={field} />
                    </label>
                    <button type="button" disabled={!!busy}
                      onClick={() => act(r.id, `/api/admin/accessibility/reports/${r.id}/resolve`, { note: notes[r.id] ?? null })}
                      className={btn} style={{ borderColor: '#2E8B57', color: isDark ? '#7DDBA3' : '#1F6B42' }}>
                      {busy === r.id ? 'Guardando…' : 'Marcar como resuelto'}
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </PageShell>
  )
}
