import { useRef, useState } from 'react'
import type { ActivityBodyProps } from './types'

/** Ordenar pasos: se arrastran o se mueven con los botones ↑ ↓ (teclado y lector de pantalla). */
export default function OrderActivity({ config, pal, busy, done, submit }: ActivityBodyProps) {
  const [steps, setSteps] = useState<{ id: string; text: string }[]>(config.steps ?? [])
  const [dragging, setDragging] = useState<number | null>(null)
  const [announce, setAnnounce] = useState('')
  const listRef = useRef<HTMLOListElement>(null)

  const move = (from: number, to: number, byKeyboard = false) => {
    if (to < 0 || to >= steps.length || from === to) return
    const item = steps[from]
    setSteps(s => {
      const next = [...s]
      const [it] = next.splice(from, 1)
      next.splice(to, 0, it)
      return next
    })
    if (byKeyboard) {
      setAnnounce(`"${item.text}" quedó en la posición ${to + 1} de ${steps.length}.`)
      // Si el botón usado queda desactivado (llegó al tope), el foco pasa al otro botón del mismo paso
      requestAnimationFrame(() => {
        const li = listRef.current?.querySelector<HTMLElement>(`[data-step="${item.id}"]`)
        const btns = li ? Array.from(li.querySelectorAll<HTMLButtonElement>('button')) : []
        if (!btns.some(b => b === document.activeElement)) btns.find(b => !b.disabled)?.focus()
      })
    }
  }

  return (
    <div className="space-y-4">
      <ol ref={listRef} className="space-y-2" aria-label="Pasos para ordenar">
        {steps.map((st, i) => (
          <li
            key={st.id}
            data-step={st.id}
            draggable={!done}
            onDragStart={() => setDragging(i)}
            onDragOver={e => { e.preventDefault(); if (dragging !== null && dragging !== i) { move(dragging, i); setDragging(i) } }}
            onDragEnd={() => setDragging(null)}
            className="flex items-center gap-3 rounded-lg p-3"
            style={{ background: dragging === i ? pal.selected : pal.surface, border: `1px solid ${dragging === i ? pal.accent : pal.border}`, cursor: done ? 'default' : 'grab' }}
          >
            <span className="font-mono text-[0.75rem] w-6 h-6 rounded-full flex items-center justify-center shrink-0" style={{ background: pal.accent, color: '#fff' }}>
              {i + 1}
            </span>
            <span className="flex-1 text-[0.8438rem]" style={{ color: pal.text }}>{st.text}</span>
            {!done && (
              <span className="flex flex-col gap-0.5">
                <button type="button" aria-label={`Subir: ${st.text}`} disabled={i === 0} onClick={() => move(i, i - 1, true)}
                  className="w-8 h-7 rounded text-[0.8125rem] disabled:opacity-30" style={{ border: `1px solid ${pal.border}`, color: pal.muted }}>↑</button>
                <button type="button" aria-label={`Bajar: ${st.text}`} disabled={i === steps.length - 1} onClick={() => move(i, i + 1, true)}
                  className="w-8 h-7 rounded text-[0.8125rem] disabled:opacity-30" style={{ border: `1px solid ${pal.border}`, color: pal.muted }}>↓</button>
              </span>
            )}
          </li>
        ))}
      </ol>
      <p className="sr-only" aria-live="polite">{announce}</p>
      {!done && (
        <button
          type="button"
          className="btn-neon px-5 py-2.5 rounded-xl text-[0.8125rem] font-semibold disabled:opacity-50"
          disabled={busy}
          onClick={() => submit({ order: steps.map(s => s.id) })}
        >
          {busy ? 'Revisando…' : 'Comprobar el orden'}
        </button>
      )}
    </div>
  )
}
