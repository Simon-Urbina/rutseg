// Markdown sencillo de las lecciones y actividades (sin dependencias).

/**
 * Parte el markdown en bloques separados por líneas en blanco, pero sin cortar
 * nunca un bloque de código (```…```) aunque tenga líneas en blanco dentro.
 * Un bloque de código y una regla (---) siempre quedan como bloques propios.
 */
export function splitBlocks(md: string): string[] {
  const out: string[] = []
  let buf: string[] = []
  let inFence = false
  const flush = () => { if (buf.length) { out.push(buf.join('\n')); buf = [] } }
  for (const line of md.replace(/\r\n/g, '\n').split('\n')) {
    const isFence = line.trim().startsWith('```')
    if (isFence && !inFence && line.trim().length > 6 && line.trim().endsWith('```')) { flush(); out.push(line.trim()); continue }
    if (isFence && !inFence) { flush(); inFence = true; buf.push(line); continue }
    if (isFence && inFence) { buf.push(line); inFence = false; flush(); continue }
    if (inFence) { buf.push(line); continue }
    if (line.trim() === '') { flush(); continue }
    if (/^\s*-{3,}\s*$/.test(line)) { flush(); out.push('---'); continue }
    // Un título siempre es su propio bloque, aunque no tenga línea en blanco después
    if (/^#{1,3} /.test(line)) { flush(); out.push(line); continue }
    buf.push(line)
  }
  flush()
  return out
}


function esc(s: string) {
  return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
}

function inline(s: string) {
  return esc(s)
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*\n]+)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code class="md-inline">$1</code>')
}

function tableToHtml(block: string): string {
  const rows = block.split('\n').filter(l => l.trim().startsWith('|'))
  if (rows.length < 2) return ''
  // Los \| dentro de una celda son barras literales (p. ej. `a \|\| b`), no separadores
  const cells = (row: string) => row.replace(/\\\|/g, '\u0001').split('|').slice(1, -1).map(c => c.trim().replace(/\u0001/g, '|'))
  const head = cells(rows[0])
  const body = rows.slice(2)
  const th = head.map(h => `<th>${inline(h)}</th>`).join('')
  const trs = body.map(r => `<tr>${cells(r).map(c => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')
  return `<div class="md-table-wrap"><table class="md-table"><thead><tr>${th}</tr></thead><tbody>${trs}</tbody></table></div>`
}

export function markdownToHtml(md: string): string {
  const blocks = splitBlocks(md)
  return blocks.map(block => {
    const b = block.trim()
    if (!b) return ''
    if (b.startsWith('```')) {
      const code = b.replace(/^```\w*\n?/, '').replace(/\n?```$/, '').trim()
      return `<pre class="md-pre"><code>${esc(code)}</code></pre>`
    }
    if (/^-{3,}$/.test(b)) return '<hr class="md-hr" />'
    if (b.includes('|') && b.includes('\n')) return tableToHtml(b)
    if (b.startsWith('# ')) return `<h2 class="md-h2">${inline(b.slice(2))}</h2>`
    if (b.startsWith('## ')) return `<h2 class="md-h2">${inline(b.slice(3))}</h2>`
    if (b.startsWith('### ')) return `<h3 class="md-h3">${inline(b.slice(4))}</h3>`
    if (b.startsWith('> ')) {
      const text = b.split('\n').map(l => l.replace(/^>\s?/, '')).join(' ')
      return `<blockquote class="md-quote">${inline(text)}</blockquote>`
    }
    if (b.startsWith('- ') || b.startsWith('* ')) {
      const items = b.split('\n').map(l => `<li>${inline(l.replace(/^[-*]\s+/, ''))}</li>`).join('')
      return `<ul class="md-list">${items}</ul>`
    }
    if (/^\d+\.\s/.test(b)) {
      const start = b.match(/^(\d+)\./)?.[1] ?? '1'
      const items = b.split('\n').map(l => `<li>${inline(l.replace(/^\d+\.\s+/, ''))}</li>`).join('')
      return `<ol class="md-list md-list-ordered" start="${start}">${items}</ol>`
    }
    return `<p class="md-p">${inline(b.replace(/\n/g, ' '))}</p>`
  }).join('')
}

export function mdToTerminalLines(md: string) {
  type L = { type: 'heading' | 'text' | 'code' | 'blank'; text: string }
  const lines: L[] = []
  for (const block of splitBlocks(md)) {
    const b = block.trim()
    if (!b) { lines.push({ type: 'blank', text: '' }); continue }
    if (b.startsWith('```')) {
      const code = b.replace(/^```\w*\n?/, '').replace(/\n?```$/, '').trim()
      lines.push({ type: 'blank', text: '' })
      for (const l of code.split('\n')) lines.push({ type: 'code', text: l })
      lines.push({ type: 'blank', text: '' })
    } else if (b.startsWith('#')) {
      lines.push({ type: 'heading', text: b.replace(/^#+\s+/, '') })
    } else {
      const plain = b.replace(/\*\*(.*?)\*\*/g, '$1').replace(/\*([^*\n]+)\*/g, '$1').replace(/`([^`]+)`/g, '$1')
      for (const l of plain.split('\n')) if (l.trim()) lines.push({ type: 'text', text: l.trim().replace(/^>\s?/, '').replace(/^\d+\.\s+/, '') })
    }
  }
  return lines
}

export function extractCommand(md: string): string {
  const m = md.match(/```[^\n]*\n([\s\S]*?)```/)
  if (!m) return ''
  return m[1].trim().split('\n').filter(l => l.trim()).pop()?.trim() ?? ''
}

// ─── SimpleMarkdown ───────────────────────────────────────────────────────────

export function SimpleMarkdown({ content, isDark }: { content: string; isDark: boolean }) {
  return (
    <div
      className="lab-prose"
      dangerouslySetInnerHTML={{ __html: markdownToHtml(content) }}
      data-dark={isDark}
    />
  )
}

