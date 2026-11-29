import { useMemo, useState } from 'react'
import type { ActivityBodyProps } from './types'

/** Analizador de logs: filtrar, agrupar y responder con lo que encontraste. */
export default function LogActivity({ config, pal, busy, done, submit }: ActivityBodyProps) {
  const columns: string[] = config.columns ?? []
  const rows: string[][] = config.rows ?? []
  const [filter, setFilter] = useState('')
  const [groupBy, setGroupBy] = useState<number>(-1)
  const [answer, setAnswer] = useState('')

  const visible = useMemo(() => {
    const f = filter.trim().toLowerCase()
    return f ? rows.filter(r => r.some(c => String(c).toLowerCase().includes(f))) : rows
  }, [rows, filter])

  const groups = useMemo(() => {
    if (groupBy < 0) return []
    const m = new Map<string, number>()
    for (const r of visible) m.set(String(r[groupBy]), (m.get(String(r[groupBy])) ?? 0) + 1)
    return [...m.entries()].sort((a, b) => b[1] - a[1])
  }, [visible, groupBy])

  const field = { background: pal.code, border: `1px solid ${pal.border}`, color: pal.text }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 items-end">
        <label className="flex-1 min-w-[180px]">
          <span className="block text-[0.75rem] font-semibold mb-1" style={{ color: pal.muted }}>Filtrar (contiene)</span>
          <input value={filter} onChange={e => setFilter(e.target.value)} placeholder="p. ej. LOGIN_FAILED"
            className="w-full font-mono text-[0.7812rem] rounded-lg px-3 py-2" style={field} spellCheck={false} />
        </label>
        <label>
          <span className="block text-[0.75rem] font-semibold mb-1" style={{ color: pal.muted }}>Agrupar por</span>
          <select value={groupBy} onChange={e => setGroupBy(Number(e.target.value))} className="text-[0.7812rem] rounded-lg px-2 py-2" style={field}>
            <option value={-1}>Sin agrupar</option>
            {columns.map((c, i) => <option key={c} value={i}>{c}</option>)}
          </select>
        </label>
      </div>

      <p className="font-mono text-[0.6875rem]" style={{ color: pal.faint }} aria-live="polite">
        {visible.length} de {rows.length} líneas
      </p>

      {groupBy >= 0 ? (
        <table className="w-full text-[0.7812rem] font-mono" style={{ color: pal.text }}>
          <thead><tr style={{ color: pal.muted }}><th className="text-left py-1">{columns[groupBy]}</th><th className="text-right py-1">Líneas</th></tr></thead>
          <tbody>
            {groups.map(([k, n]) => (
              <tr key={k} style={{ borderTop: `1px solid ${pal.border}` }}><td className="py-1">{k}</td><td className="py-1 text-right">{n}</td></tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="rounded-lg overflow-auto max-h-72" style={{ border: `1px solid ${pal.border}`, background: pal.code }}>
          <table className="w-full text-[0.75rem] font-mono" style={{ color: pal.text }}>
            <thead className="sticky top-0" style={{ background: pal.surface }}>
              <tr>{columns.map(c => <th key={c} className="text-left px-2 py-1.5 font-semibold" style={{ color: pal.muted }}>{c}</th>)}</tr>
            </thead>
            <tbody>
              {visible.map((r, i) => (
                <tr key={i} style={{ borderTop: `1px solid ${pal.border}` }}>
                  {r.map((c, j) => <td key={j} className="px-2 py-1 whitespace-nowrap">{c}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!done && (
        <form className="flex gap-2 items-end" onSubmit={e => { e.preventDefault(); if (answer.trim()) submit({ answer }) }}>
          <label className="flex-1">
            <span className="block text-[0.75rem] font-semibold mb-1" style={{ color: pal.text }}>{config.answerLabel ?? 'Tu respuesta'}</span>
            <input value={answer} onChange={e => setAnswer(e.target.value)} className="w-full font-mono text-[0.8125rem] rounded-lg px-3 py-2" style={field} spellCheck={false} />
          </label>
          <button type="submit" disabled={busy || !answer.trim()} className="btn-neon px-5 py-2.5 rounded-xl text-[0.8125rem] font-semibold disabled:opacity-50">
            {busy ? 'Revisando…' : 'Comprobar'}
          </button>
        </form>
      )}
    </div>
  )
}
