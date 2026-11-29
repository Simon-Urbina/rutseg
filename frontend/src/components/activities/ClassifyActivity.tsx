import { useState } from 'react'
import type { ActivityBodyProps } from './types'

/** Clasificar: cada tarjeta se asigna a una categoría (funciona con teclado y en el celular). */
export default function ClassifyActivity({ config, pal, busy, done, submit }: ActivityBodyProps) {
  const buckets: { id: string; label: string }[] = config.buckets ?? []
  const items: { id: string; text: string }[] = config.items ?? []
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const complete = items.every(it => answers[it.id])

  return (
    <div className="space-y-4">
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${buckets.length}, minmax(0, 1fr))` }}>
        {buckets.map(b => (
          <div key={b.id} className="rounded-lg p-2.5 text-center" style={{ border: `1px dashed ${pal.border}` }}>
            <p className="text-[0.75rem] font-semibold" style={{ color: pal.text }}>{b.label}</p>
            <p className="font-mono text-[0.6875rem]" style={{ color: pal.faint }}>
              {(n => `${n} ${n === 1 ? 'tarjeta' : 'tarjetas'}`)(items.filter(it => answers[it.id] === b.id).length)}
            </p>
          </div>
        ))}
      </div>

      <ul className="space-y-2.5">
        {items.map(it => (
          <li key={it.id} className="rounded-lg p-3" style={{ background: pal.surface, border: `1px solid ${pal.border}` }}>
            <p className="text-[0.8438rem] mb-2" style={{ color: pal.text }}>{it.text}</p>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label={`Categoría de: ${it.text}`}>
              {buckets.map(b => {
                const on = answers[it.id] === b.id
                return (
                  <button
                    key={b.id}
                    type="button"
                    aria-pressed={on}
                    disabled={done}
                    onClick={() => setAnswers(a => ({ ...a, [it.id]: b.id }))}
                    className="px-3 py-1 rounded-full text-[0.75rem] transition-colors"
                    style={{ border: `1px solid ${on ? pal.accent : pal.border}`, background: on ? pal.accent : 'transparent', color: on ? '#fff' : pal.muted }}
                  >
                    {b.label}
                  </button>
                )
              })}
            </div>
          </li>
        ))}
      </ul>

      {!done && (
        <button
          type="button"
          className="btn-neon px-5 py-2.5 rounded-xl text-[0.8125rem] font-semibold disabled:opacity-50"
          disabled={busy || !complete}
          onClick={() => submit({ answers })}
        >
          {busy ? 'Revisando…' : complete ? 'Comprobar' : `Faltan ${items.filter(it => !answers[it.id]).length} tarjetas`}
        </button>
      )}
    </div>
  )
}
