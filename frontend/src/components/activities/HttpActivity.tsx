import { useState } from 'react'
import type { ActivityBodyProps } from './types'

const DEFAULT_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS']

interface Sent { method: string; path: string; status: number }

/** Editor de peticiones HTTP (un "Repeater" sencillo) contra un servidor simulado. */
export default function HttpActivity({ config, pal, busy, done, submit, last }: ActivityBodyProps) {
  const req = config.request ?? {}
  const methods: string[] = config.methods ?? DEFAULT_METHODS
  const [method, setMethod] = useState<string>(String(req.method ?? 'GET').toUpperCase())
  const [path, setPath] = useState<string>(req.path ?? '/')
  const [headers, setHeaders] = useState<{ k: string; v: string }[]>(
    Object.entries((req.headers ?? {}) as Record<string, string>).map(([k, v]) => ({ k, v: String(v) })),
  )
  const [body, setBody] = useState<string>(req.body ?? '')
  const [history, setHistory] = useState<Sent[]>([])
  const response = last?.details?.response as { status: number; headers: Record<string, string>; body: string } | undefined

  const send = async () => {
    const h: Record<string, string> = {}
    for (const { k, v } of headers) if (k.trim()) h[k.trim()] = v
    const res = await submit({ method, path, headers: h, body: method === 'GET' || method === 'HEAD' ? '' : body })
    const status = (res?.details?.response as { status?: number } | undefined)?.status
    if (status) setHistory(hs => [{ method, path, status }, ...hs].slice(0, 6))
  }

  const statusColor = (s: number) => (s < 300 ? pal.ok : s < 400 ? pal.accent : pal.bad)
  const field = { background: pal.code, border: `1px solid ${pal.border}`, color: pal.text }

  return (
    <div className="space-y-4">
      <div className="rounded-lg p-3 space-y-3" style={{ background: pal.surface, border: `1px solid ${pal.border}` }}>
        <p className="font-mono text-[0.625rem] tracking-[0.18em] uppercase" style={{ color: pal.faint }}>Petición</p>
        <div className="flex gap-2">
          <select aria-label="Método HTTP" value={method} disabled={done} onChange={e => setMethod(e.target.value)}
            className="font-mono text-[0.8125rem] rounded-lg px-2 py-2" style={field}>
            {methods.map(m => <option key={m} value={m}>{m}</option>)}
          </select>
          <div className="flex-1 flex items-center rounded-lg overflow-hidden" style={field}>
            <span className="font-mono text-[0.75rem] pl-3 shrink-0" style={{ color: pal.faint }}>{config.host ?? 'https://campus.rutseg.lab'}</span>
            <input aria-label="Ruta" value={path} disabled={done} onChange={e => setPath(e.target.value)}
              className="flex-1 bg-transparent font-mono text-[0.8125rem] px-1 py-2 outline-none" style={{ color: pal.text }} spellCheck={false} />
          </div>
        </div>

        <div className="space-y-1.5">
          <p className="text-[0.75rem] font-semibold" style={{ color: pal.muted }}>Cabeceras</p>
          {headers.map((h, i) => (
            <div key={i} className="flex gap-2">
              <input aria-label="Nombre de la cabecera" value={h.k} disabled={done} placeholder="Nombre"
                onChange={e => setHeaders(hs => hs.map((x, j) => (j === i ? { ...x, k: e.target.value } : x)))}
                className="w-2/5 font-mono text-[0.75rem] rounded px-2 py-1.5" style={field} spellCheck={false} />
              <input aria-label="Valor de la cabecera" value={h.v} disabled={done} placeholder="Valor"
                onChange={e => setHeaders(hs => hs.map((x, j) => (j === i ? { ...x, v: e.target.value } : x)))}
                className="flex-1 font-mono text-[0.75rem] rounded px-2 py-1.5" style={field} spellCheck={false} />
              {!done && (
                <button type="button" aria-label="Quitar cabecera" onClick={() => setHeaders(hs => hs.filter((_, j) => j !== i))}
                  className="px-2 rounded text-[0.75rem]" style={{ color: pal.bad, border: `1px solid ${pal.border}` }}>✕</button>
              )}
            </div>
          ))}
          {!done && (
            <button type="button" onClick={() => setHeaders(hs => [...hs, { k: '', v: '' }])}
              className="text-[0.75rem] underline" style={{ color: pal.muted }}>+ Agregar cabecera</button>
          )}
        </div>

        {method !== 'GET' && method !== 'HEAD' && (
          <div>
            <p className="text-[0.75rem] font-semibold mb-1.5" style={{ color: pal.muted }}>Cuerpo</p>
            <textarea aria-label="Cuerpo de la petición" value={body} disabled={done} onChange={e => setBody(e.target.value)} rows={4}
              className="w-full font-mono text-[0.75rem] rounded p-2" style={field} spellCheck={false} />
          </div>
        )}

        {!done && (
          <button type="button" onClick={send} disabled={busy || !path.startsWith('/')}
            className="btn-neon px-5 py-2.5 rounded-xl text-[0.8125rem] font-semibold disabled:opacity-50">
            {busy ? 'Enviando…' : 'Enviar petición'}
          </button>
        )}
      </div>

      {response && (
        <div className="rounded-lg overflow-hidden" style={{ border: `1px solid ${pal.border}` }} aria-live="polite">
          <div className="flex items-center gap-3 px-3 py-2" style={{ background: pal.surface, borderBottom: `1px solid ${pal.border}` }}>
            <p className="font-mono text-[0.625rem] tracking-[0.18em] uppercase" style={{ color: pal.faint }}>Respuesta</p>
            <span className="font-mono text-[0.8125rem] font-bold" style={{ color: statusColor(response.status) }}>{response.status}</span>
          </div>
          <pre className="font-mono text-[0.75rem] p-3 overflow-x-auto whitespace-pre-wrap" style={{ background: pal.code, color: pal.text, margin: 0 }}>
            {Object.entries(response.headers ?? {}).map(([k, v]) => `${k}: ${v}\n`).join('')}
            {Object.keys(response.headers ?? {}).length ? '\n' : ''}
            {response.body}
          </pre>
        </div>
      )}

      {history.length > 1 && (
        <div>
          <p className="text-[0.75rem] font-semibold mb-1" style={{ color: pal.muted }}>Historial</p>
          <ul className="font-mono text-[0.75rem] space-y-0.5">
            {history.map((h, i) => (
              <li key={i} style={{ color: pal.text }}>
                <span style={{ color: statusColor(h.status) }}>{h.status}</span> {h.method} {h.path}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
