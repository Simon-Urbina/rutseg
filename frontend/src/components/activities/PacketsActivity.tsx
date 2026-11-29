import { useMemo, useState } from 'react'
import type { ActivityBodyProps } from './types'

interface Packet {
  no: number
  time?: string
  src: string
  dst: string
  proto: string
  len?: number
  info?: string
  sport?: number
  dport?: number
  ethSrc?: string
  ethDst?: string
  stack?: string[]
  layers?: { title: string; fields: [string, string][] }[]
  payload?: string
}

// Protocolos de aplicación y la capa de transporte que usan (para que "tcp" también muestre HTTP).
const OVER_TCP = ['http', 'ftp', 'telnet', 'tls', 'ssh', 'smtp', 'pop', 'imap', 'smb', 'kerberos', 'ldap', 'mysql']
const OVER_UDP = ['dns', 'dhcp', 'ntp', 'snmp']

function stackOf(p: Packet): string[] {
  if (p.stack?.length) return p.stack.map(s => s.toLowerCase())
  const proto = p.proto.toLowerCase()
  if (proto === 'arp') return ['eth', 'arp']
  const s = ['eth', 'ip']
  if (OVER_TCP.includes(proto)) s.push('tcp')
  else if (OVER_UDP.includes(proto)) s.push('udp')
  s.push(proto)
  return s
}

function textOf(p: Packet): string {
  const fields = (p.layers ?? []).flatMap(l => l.fields.map(([k, v]) => `${k} ${v}`))
  return [p.info ?? '', p.payload ?? '', ...fields].join('\n').toLowerCase()
}

type Test = (p: Packet) => boolean

/** Un subconjunto de los filtros de Wireshark: lo suficiente para practicar los labs. */
function compileTerm(raw: string): Test | null {
  const t = raw.trim()
  if (!t) return null
  const neg = t.startsWith('!')
  const body = neg ? t.slice(1).trim() : t
  let fn: Test | null = null
  let m: RegExpMatchArray | null
  if (/^[a-z][a-z0-9]*$/i.test(body)) {
    const name = body.toLowerCase()
    fn = p => stackOf(p).includes(name)
  } else if ((m = body.match(/^ip\.(addr|src|dst)\s*==\s*([\d.]+)$/i))) {
    const [, field, ip] = m
    fn = p => (field === 'src' ? p.src === ip : field === 'dst' ? p.dst === ip : p.src === ip || p.dst === ip)
  } else if ((m = body.match(/^(tcp|udp)\.(port|srcport|dstport)\s*==\s*(\d+)$/i))) {
    const [, proto, field, port] = m
    const n = Number(port)
    fn = p => stackOf(p).includes(proto.toLowerCase()) &&
      (field === 'srcport' ? p.sport === n : field === 'dstport' ? p.dport === n : p.sport === n || p.dport === n)
  } else if ((m = body.match(/^eth\.(addr|src|dst)\s*==\s*([0-9a-f:]+)$/i))) {
    const [, field, mac] = m
    const x = mac.toLowerCase()
    fn = p => (field === 'src' ? p.ethSrc?.toLowerCase() === x : field === 'dst' ? p.ethDst?.toLowerCase() === x
      : p.ethSrc?.toLowerCase() === x || p.ethDst?.toLowerCase() === x)
  } else if ((m = body.match(/^(?:[a-z.]+\s+)?contains\s+"([^"]+)"$/i))) {
    const needle = m[1].toLowerCase()
    fn = p => textOf(p).includes(needle)
  }
  if (!fn) return null
  const f = fn
  return neg ? p => !f(p) : f
}

function compile(expr: string): { ok: boolean; test: Test } {
  const e = expr.trim()
  if (!e) return { ok: true, test: () => true }
  const ors = e.split(/\s*(?:\|\||\bor\b)\s*/i)
  const groups: Test[][] = []
  for (const part of ors) {
    const ands = part.split(/\s*(?:&&|\band\b)\s*/i).map(compileTerm)
    if (ands.some(a => a === null)) return { ok: false, test: () => true }
    groups.push(ands as Test[])
  }
  return { ok: true, test: p => groups.some(g => g.every(t => t(p))) }
}

const PROTO_TINT: Record<string, string> = {
  http: 'rgba(74,222,128,0.10)', ftp: 'rgba(74,222,128,0.10)', telnet: 'rgba(74,222,128,0.10)',
  arp: 'rgba(250,204,21,0.12)', dns: 'rgba(96,165,250,0.12)', tls: 'rgba(167,139,250,0.12)',
  tcp: 'transparent', icmp: 'rgba(244,114,182,0.10)', kerberos: 'rgba(251,146,60,0.12)',
}

/** Visor de paquetes: filtrar la captura como en Wireshark, abrir un paquete y responder. */
export default function PacketsActivity({ config, pal, busy, done, submit }: ActivityBodyProps) {
  const packets: Packet[] = config.packets ?? []
  const [filter, setFilter] = useState('')
  const [selected, setSelected] = useState<number | null>(null)
  const [answer, setAnswer] = useState('')

  const compiled = useMemo(() => compile(filter), [filter])
  const visible = useMemo(() => packets.filter(compiled.test), [packets, compiled])
  const current = packets.find(p => p.no === selected) ?? null

  const field = { background: pal.code, border: `1px solid ${pal.border}`, color: pal.text }
  const filterBorder = !filter.trim() ? pal.border : compiled.ok ? pal.ok : pal.bad

  return (
    <div className="space-y-3">
      <label className="block">
        <span className="block text-[0.75rem] font-semibold mb-1" style={{ color: pal.muted }}>Filtro de visualización</span>
        <input value={filter} onChange={e => setFilter(e.target.value)} placeholder='p. ej.  http   ·   arp   ·   ip.addr == 10.10.10.5   ·   frame contains "pass"'
          aria-invalid={!compiled.ok} spellCheck={false}
          className="w-full font-mono text-[0.7812rem] rounded-lg px-3 py-2"
          style={{ ...field, border: `1.5px solid ${filterBorder}` }} />
      </label>
      <p className="font-mono text-[0.6875rem]" style={{ color: compiled.ok ? pal.faint : pal.bad }} aria-live="polite">
        {compiled.ok
          ? `${visible.length} de ${packets.length} paquetes`
          : 'Filtro no reconocido. Prueba con un protocolo (http, arp, dns), ip.addr == …, tcp.port == …, eth.src == … o frame contains "texto". Se pueden unir con && y ||.'}
      </p>

      <div className="rounded-lg overflow-auto max-h-64" style={{ border: `1px solid ${pal.border}`, background: pal.code }}>
        <table className="w-full text-[0.75rem] font-mono" style={{ color: pal.text }}>
          <thead className="sticky top-0" style={{ background: pal.surface }}>
            <tr style={{ color: pal.muted }}>
              {['No.', 'Tiempo', 'Origen', 'Destino', 'Protocolo', 'Long.', 'Info'].map(h => (
                <th key={h} className="text-left px-2 py-1.5 font-semibold whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map(p => {
              const on = p.no === selected
              return (
                <tr key={p.no} onClick={() => setSelected(p.no)} tabIndex={0} aria-current={on ? 'true' : undefined}
                  aria-label={`Paquete ${p.no}: ${p.proto} de ${p.src} a ${p.dst}${p.info ? `, ${p.info}` : ''}. Enter para ver sus capas`}
                  onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelected(p.no) } }}
                  className="cursor-pointer"
                  style={{ borderTop: `1px solid ${pal.border}`, background: on ? pal.selected : PROTO_TINT[p.proto.toLowerCase()] ?? 'transparent', outline: on ? `1px solid ${pal.accent}` : undefined }}>
                  <td className="px-2 py-1">{p.no}</td>
                  <td className="px-2 py-1 whitespace-nowrap">{p.time ?? ''}</td>
                  <td className="px-2 py-1 whitespace-nowrap">{p.src}</td>
                  <td className="px-2 py-1 whitespace-nowrap">{p.dst}</td>
                  <td className="px-2 py-1">{p.proto}</td>
                  <td className="px-2 py-1 text-right">{p.len ?? ''}</td>
                  <td className="px-2 py-1 whitespace-nowrap">{p.info ?? ''}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <div className="rounded-lg p-3 min-h-[84px]" style={{ border: `1px solid ${pal.border}`, background: pal.surface }} aria-live="polite">
        {current ? (
          <div className="space-y-2">
            <p className="font-mono text-[0.6875rem] tracking-[0.12em] uppercase" style={{ color: pal.accent }}>Paquete {current.no} · {current.proto}</p>
            {(current.layers ?? []).map((l, i) => (
              <details key={i} open={i === (current.layers?.length ?? 0) - 1}>
                <summary className="cursor-pointer text-[0.7812rem] font-semibold" style={{ color: pal.text }}>{l.title}</summary>
                <dl className="mt-1 ml-4 grid gap-x-3 gap-y-0.5 font-mono text-[0.75rem]" style={{ gridTemplateColumns: 'max-content 1fr', color: pal.text }}>
                  {l.fields.map(([k, v], j) => (
                    <div key={j} className="contents"><dt style={{ color: pal.muted }}>{k}</dt><dd className="break-all">{v}</dd></div>
                  ))}
                </dl>
              </details>
            ))}
            {current.payload && (
              <pre className="font-mono text-[0.75rem] whitespace-pre-wrap break-all rounded-md p-2" style={{ background: pal.code, color: pal.text, border: `1px solid ${pal.border}` }}>{current.payload}</pre>
            )}
          </div>
        ) : (
          <p className="text-[0.7812rem]" style={{ color: pal.faint }}>Haz clic en un paquete para ver sus capas y su contenido.</p>
        )}
      </div>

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
