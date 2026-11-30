import { useState } from 'react'
import type { ActivityBodyProps } from './types'

/** Revisión de código (o de un texto, como una carta o un informe): clic en la línea con el problema y elegir el arreglo. */
export default function CodeReviewActivity({ config, pal, busy, done, submit, last }: ActivityBodyProps) {
  const lines: string[] = String(config.code ?? '').split('\n')
  const fixes: { id: string; text: string }[] = config.fixes ?? []
  const [line, setLine] = useState<number | null>(null)
  const [fix, setFix] = useState<string | null>(null)
  const lineOk = last?.details?.lineOk
  // Para revisar textos: rótulos propios y líneas que se ajustan al ancho
  const lineLabel: string = config.lineLabel || 'Haz clic en la línea vulnerable'
  const fixLabel: string = config.fixLabel || 'Elige el arreglo correcto'
  const wrap = config.wrap === true

  return (
    <div className="space-y-5">
      <div>
        <p className="text-[0.8125rem] font-semibold mb-2" style={{ color: pal.text }}>1. {lineLabel}</p>
        <div className="rounded-lg overflow-x-auto font-mono text-[0.7812rem]" style={{ background: pal.code, border: `1px solid ${pal.border}` }}>
          {config.language && (
            <div className="px-3 py-1.5 text-[0.625rem] tracking-[0.18em] uppercase" style={{ color: pal.faint, borderBottom: `1px solid ${pal.border}` }}>
              {config.language}
            </div>
          )}
          <ol className="py-1" aria-label={wrap ? 'Texto para revisar' : 'Código para revisar'}>
            {lines.map((text, i) => {
              const n = i + 1
              const active = line === n
              const wrong = active && lineOk === false
              return (
                <li key={n}>
                  <button
                    type="button"
                    disabled={done}
                    onClick={() => setLine(n)}
                    aria-pressed={active}
                    className="w-full text-left flex gap-3 px-3 py-[3px] transition-colors"
                    style={{
                      background: active ? (wrong ? 'rgba(248,113,113,0.16)' : pal.selected) : 'transparent',
                      borderLeft: `3px solid ${active ? (wrong ? pal.bad : pal.accent) : 'transparent'}`,
                      color: pal.text,
                    }}
                  >
                    <span className="select-none w-6 text-right shrink-0" style={{ color: pal.faint }}>{n}</span>
                    <span className={wrap ? 'whitespace-pre-wrap break-words min-w-0' : 'whitespace-pre'}>{text || ' '}</span>
                  </button>
                </li>
              )
            })}
          </ol>
        </div>
      </div>

      <fieldset disabled={done}>
        <legend className="text-[0.8125rem] font-semibold mb-2" style={{ color: pal.text }}>2. {fixLabel}</legend>
        <div className="space-y-2">
          {fixes.map(f => (
            <label
              key={f.id}
              className="flex gap-3 items-start p-3 rounded-lg cursor-pointer text-[0.8125rem]"
              style={{ border: `1px solid ${fix === f.id ? pal.accent : pal.border}`, background: fix === f.id ? pal.selected : 'transparent', color: pal.text }}
            >
              <input type="radio" name="fix" className="mt-1" checked={fix === f.id} onChange={() => setFix(f.id)} />
              <span>{f.text}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {!done && (
        <button
          type="button"
          className="btn-neon px-5 py-2.5 rounded-xl text-[0.8125rem] font-semibold disabled:opacity-50"
          disabled={busy || line === null || fix === null}
          onClick={() => submit({ line, fix })}
        >
          {busy ? 'Revisando…' : 'Comprobar'}
        </button>
      )}
    </div>
  )
}
