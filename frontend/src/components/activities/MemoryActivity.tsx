import { useMemo, useState } from 'react'
import type { ActivityBodyProps } from './types'

interface Region {
  id: string
  label: string
  size: number
  /** Valor original en hexadecimal, como se lee (p. ej. "08049196"); en memoria va al revés (little-endian). */
  original?: string
  target?: boolean
}

const REGION_TINT = ['rgba(96,165,250,0.16)', 'rgba(250,204,21,0.18)', 'rgba(248,113,113,0.20)', 'rgba(167,139,250,0.16)', 'rgba(74,222,128,0.14)']

function originalBytes(r: Region): number[] {
  const hex = (r.original ?? '').replace(/^0x/i, '').padStart(r.size * 2, '0').slice(-r.size * 2)
  const big: number[] = []
  for (let i = 0; i < hex.length; i += 2) big.push(parseInt(hex.slice(i, i + 2), 16) || 0)
  return big.reverse() // little-endian: el byte menos significativo queda primero en memoria
}

const hex2 = (n: number) => n.toString(16).padStart(2, '0')
const asValue = (bytes: number[]) => '0x' + [...bytes].reverse().map(hex2).join('')
const printable = (n: number) => (n >= 0x20 && n < 0x7f ? String.fromCharCode(n) : '.')

/**
 * Visualizador de memoria para un desbordamiento de pila: el deslizador elige
 * cuántos bytes de relleno se envían antes del marcador y la pila muestra qué
 * se pisa (buffer, EBP guardado, dirección de retorno).
 */
export default function MemoryActivity({ config, pal, busy, done, submit }: ActivityBodyProps) {
  const regions: Region[] = config.regions ?? []
  const max: number = config.max ?? 96
  const fill: string = (config.fill ?? 'A').slice(0, 1) || 'A'
  const marker: string = config.marker ?? 'BBBB'
  const base = parseInt(String(config.baseAddress ?? 'bffff680').replace(/^0x/i, ''), 16)
  const [padding, setPadding] = useState<number>(Math.min(config.start ?? 16, max))

  const { bytes, owner } = useMemo(() => {
    const b: number[] = []
    const o: number[] = []
    regions.forEach((r, ri) => {
      const orig = r.original ? originalBytes(r) : Array(r.size).fill(0)
      for (let i = 0; i < r.size; i++) { b.push(orig[i] ?? 0); o.push(ri) }
    })
    const input = fill.repeat(padding) + marker
    for (let i = 0; i < input.length && i < b.length; i++) b[i] = input.charCodeAt(i)
    return { bytes: b, owner: o }
  }, [regions, padding, fill, marker])

  const written = padding + marker.length
  const markerSet = new Set(Array.from({ length: marker.length }, (_, i) => padding + i))

  let start = 0
  const spans = regions.map(r => { const s = { r, start, end: start + r.size }; start += r.size; return s })
  const target = spans.find(s => s.r.target) ?? spans[spans.length - 1]
  const targetBytes = target ? bytes.slice(target.start, target.end) : []
  const targetOrig = target?.r.original ? originalBytes(target.r) : []
  const markerBytes = Array.from(marker).map(c => c.charCodeAt(0))
  const untouched = targetBytes.every((b, i) => b === targetOrig[i])
  const controlled = targetBytes.length === markerBytes.length && targetBytes.every((b, i) => b === markerBytes[i])
  const overflowed = written > (spans[0]?.end ?? 0)

  const status = controlled
    ? { color: pal.ok, text: `La función volverá a ${asValue(targetBytes)}: controlas la dirección de retorno.` }
    : untouched
      ? (overflowed
        ? { color: pal.muted, text: `Ya te saliste del buffer, pero la dirección de retorno sigue intacta (${asValue(targetBytes)}).` }
        : { color: pal.muted, text: `Todo cabe en el buffer. Al terminar, la función vuelve normal a ${asValue(targetBytes)}.` })
      : { color: pal.bad, text: `La dirección de retorno quedó en ${asValue(targetBytes)}: el programa saltaría ahí y fallaría (segmentation fault).` }

  const rows: number[] = []
  for (let i = 0; i < bytes.length; i += 4) rows.push(i)
  const regionOfRow = (i: number) => spans.find(s => i >= s.start && i < s.end)

  return (
    <div className="space-y-4">
      <div className="rounded-lg p-3 space-y-2" style={{ border: `1px solid ${pal.border}`, background: pal.surface }}>
        <label className="block">
          <span className="flex justify-between text-[0.75rem] font-semibold mb-1" style={{ color: pal.text }}>
            <span>Bytes de relleno ({fill})</span>
            <span className="font-mono" style={{ color: pal.accent }}>{padding}</span>
          </span>
          <input type="range" min={0} max={max} value={padding} disabled={done}
            onChange={e => setPadding(Number(e.target.value))} className="w-full" aria-valuetext={`${padding} bytes de relleno`} />
        </label>
        <div className="flex items-center gap-2">
          <button type="button" disabled={done || padding <= 0} onClick={() => setPadding(p => Math.max(0, p - 1))}
            className="px-2.5 py-1 rounded-md font-mono text-[0.8125rem]" style={{ border: `1px solid ${pal.border}`, color: pal.text }} aria-label="Un byte menos">−1</button>
          <button type="button" disabled={done || padding >= max} onClick={() => setPadding(p => Math.min(max, p + 1))}
            className="px-2.5 py-1 rounded-md font-mono text-[0.8125rem]" style={{ border: `1px solid ${pal.border}`, color: pal.text }} aria-label="Un byte más">+1</button>
          <code className="ml-2 text-[0.75rem] font-mono truncate" style={{ color: pal.muted }}>
            entrada = "{fill}" × {padding} + "{marker}"  ({written} bytes)
          </code>
        </div>
      </div>

      <div className="rounded-lg overflow-auto max-h-80" style={{ border: `1px solid ${pal.border}`, background: pal.code }}>
        <table className="w-full font-mono text-[0.75rem]" style={{ color: pal.text }}>
          <thead className="sticky top-0" style={{ background: pal.surface, color: pal.muted }}>
            <tr><th className="text-left px-2 py-1.5">Dirección</th><th className="text-left px-2 py-1.5">Bytes</th><th className="text-left px-2 py-1.5">ASCII</th><th className="text-left px-2 py-1.5">Región</th></tr>
          </thead>
          <tbody>
            {rows.map(i => {
              const reg = regionOfRow(i)
              const ri = reg ? regions.indexOf(reg.r) : 0
              const isFirst = reg && reg.start === i
              return (
                <tr key={i} style={{ background: REGION_TINT[ri % REGION_TINT.length], borderTop: isFirst ? `1px solid ${pal.border}` : undefined }}>
                  <td className="px-2 py-0.5" style={{ color: pal.faint }}>0x{(base + i).toString(16)}</td>
                  <td className="px-2 py-0.5 whitespace-nowrap">
                    {bytes.slice(i, i + 4).map((b, j) => {
                      const k = i + j
                      const mine = k < written
                      return (
                        <span key={j} className="inline-block w-[2.2ch] mr-1 text-center rounded"
                          style={{ color: markerSet.has(k) ? pal.ok : mine ? pal.accent : pal.text, fontWeight: mine ? 700 : 400 }}>{hex2(b)}</span>
                      )
                    })}
                  </td>
                  <td className="px-2 py-0.5" style={{ color: pal.muted }}>{bytes.slice(i, i + 4).map(printable).join('')}</td>
                  <td className="px-2 py-0.5 whitespace-nowrap" style={{ color: pal.muted }}>{isFirst ? reg!.r.label : ''}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        {spans.filter(s => owner.length && s.r.original).map(s => {
          const cur = bytes.slice(s.start, s.end)
          return (
            <div key={s.r.id} className="rounded-lg px-3 py-2" style={{ border: `1px solid ${pal.border}` }}>
              <p className="text-[0.6875rem]" style={{ color: pal.muted }}>{s.r.label}</p>
              <p className="font-mono text-[0.875rem]" style={{ color: pal.text }}>{asValue(cur)}</p>
            </div>
          )
        })}
      </div>

      <p className="text-[0.8125rem] font-semibold" style={{ color: status.color }} aria-live="polite">{status.text}</p>

      {!done && (
        <button type="button" disabled={busy} onClick={() => submit({ padding })}
          className="btn-neon px-5 py-2.5 rounded-xl text-[0.8125rem] font-semibold disabled:opacity-50">
          {busy ? 'Revisando…' : `Comprobar con ${padding} bytes de relleno`}
        </button>
      )}
    </div>
  )
}
