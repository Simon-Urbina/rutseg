import { useEffect, useId, useRef, useState } from 'react'
import { askAnalyst, type OverviewPeriod, type Reading } from '../../../lib/adminApi'

type Msg = { role: 'user' | 'assistant'; content: string }
const MAX_TURNS = 6

function suggestions(readings: Reading[]): string[] {
  const out = readings
    .filter(r => r.severity !== 'info')
    .slice(0, 2)
    .map(r => `¿Por qué crees que pasa esto: "${r.title}"?`)
  out.push('¿Qué debería revisar primero esta semana?')
  return out
}

/** Pregúntale a Uchi: conversación sobre las cifras del panel. Uchi solo ve cifras agregadas y las lecturas. */
export default function UchiAnalyst({ period, readings }: { period: OverviewPeriod; readings: Reading[] }) {
  const [messages, setMessages] = useState<Msg[]>([])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [announce, setAnnounce] = useState('')
  const abortRef = useRef<AbortController | null>(null)
  const inputId = useId()
  const logRef = useRef<HTMLDivElement>(null)

  useEffect(() => () => abortRef.current?.abort(), [])
  useEffect(() => { logRef.current?.scrollTo({ top: logRef.current.scrollHeight }) }, [messages])

  const ask = async (question: string) => {
    const q = question.trim()
    if (!q || busy || q.length > 500) return
    const history = messages.slice(-MAX_TURNS)
    setMessages(prev => [...prev, { role: 'user' as const, content: q }, { role: 'assistant' as const, content: '' }].slice(-(MAX_TURNS + 2)))
    setInput('')
    setBusy(true)
    setError('')
    setAnnounce('')
    abortRef.current = new AbortController()
    let full = ''
    try {
      await askAnalyst(q, history, period, chunk => {
        full += chunk
        setMessages(prev => {
          const copy = [...prev]
          copy[copy.length - 1] = { role: 'assistant', content: full }
          return copy
        })
      }, abortRef.current.signal)
      setAnnounce(full)
    } catch (e) {
      if ((e as Error).name === 'AbortError') return
      setMessages(prev => prev.slice(0, -2))
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <aside className="adm-card p-5" aria-labelledby={`${inputId}-titulo`}>
      <div className="flex items-center gap-3 mb-3">
        <span aria-hidden="true" className="w-8 h-8 rounded-full" style={{ background: 'radial-gradient(circle at 35% 35%, var(--adm-cyan), var(--adm-blue))' }} />
        <h2 id={`${inputId}-titulo`} className="adm-display text-[1.1rem] font-semibold m-0" style={{ color: 'var(--adm-text)' }}>Pregúntale a Uchi</h2>
      </div>

      <div ref={logRef} className="max-h-[22rem] overflow-y-auto space-y-2" aria-label="Conversación con Uchi">
        {messages.length === 0 && (
          <ul className="list-none p-0 m-0 space-y-2">
            {suggestions(readings).map(s => (
              <li key={s}>
                <button type="button" className="adm-chip text-left w-full" disabled={busy || !!error} onClick={() => void ask(s)}>{s}</button>
              </li>
            ))}
          </ul>
        )}
        {messages.map((m, i) => (
          <p key={i} className="m-0 rounded-xl px-3 py-2 text-[0.92rem] whitespace-pre-wrap"
            style={m.role === 'user'
              ? { background: 'var(--adm-line)', color: 'var(--adm-text)', marginLeft: '1.5rem' }
              : { border: '1px solid var(--adm-line)', color: 'var(--adm-text)' }}>
            <span className="sr-only">{m.role === 'user' ? 'Tú: ' : 'Uchi: '}</span>
            {m.content || (busy && i === messages.length - 1 ? 'Pensando…' : '')}
          </p>
        ))}
      </div>
      <div className="sr-only" aria-live="polite">{announce}</div>

      {error && (
        <div className="mt-3" role="alert">
          <p className="m-0 text-[0.9rem]" style={{ color: 'var(--adm-text)' }}>{error}</p>
          <button type="button" className="adm-link text-[0.85rem] mt-1 bg-transparent p-0" onClick={() => setError('')}>Intentar de nuevo</button>
        </div>
      )}

      <p className="text-[0.78rem] mt-3 mb-0" style={{ color: 'var(--adm-muted)' }}>Uchi solo ve cifras agregadas y parte de estas lecturas.</p>
      <form className="flex gap-2 mt-3" onSubmit={e => { e.preventDefault(); void ask(input) }}>
        <label htmlFor={inputId} className="sr-only">Tu pregunta para Uchi</label>
        <input id={inputId} value={input} onChange={e => setInput(e.target.value)} maxLength={500} disabled={busy || !!error}
          placeholder="Escribe una pregunta…" className="flex-1 min-w-0 rounded-[10px] px-3 py-2 text-[0.92rem]"
          style={{ background: 'transparent', border: '1px solid var(--adm-line)', color: 'var(--adm-text)' }} />
        <button type="submit" className="adm-button" disabled={busy || !!error || !input.trim()}>{busy ? 'Pensando…' : 'Preguntar'}</button>
      </form>
    </aside>
  )
}
