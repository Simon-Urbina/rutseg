// El lab se parte en la sección "Pruébalo tú" para poner ahí las actividades.

export interface LabParts {
  /** Todo lo que va antes de "Pruébalo tú". */
  before: string
  /** La sección "Pruébalo tú" (título y su texto), o null si el lab no la tiene. */
  practice: string | null
  /** Lo que sigue (normalmente "Idea clave"). */
  after: string
}

const PRACTICE = /^##\s+(?:\S+\s+)?pru[eé]balo\s+t[uú](?!\p{L})/iu
const FENCE = /^\s*(```|~~~)/

/** Parte el Markdown del lab en antes / "Pruébalo tú" / después, sin cortar dentro de un bloque de código. */
export function splitAtPractice(markdown: string): LabParts {
  const lines = markdown.split(/(?<=\n)/)
  let inFence = false
  let start = -1
  let end = lines.length
  lines.forEach((line, i) => {
    if (FENCE.test(line)) { inFence = !inFence; return }
    if (inFence) return
    if (start < 0 && PRACTICE.test(line)) start = i
    else if (start >= 0 && end === lines.length && i > start && /^##\s/.test(line)) end = i
  })
  if (start < 0) return { before: markdown, practice: null, after: '' }
  return {
    before: lines.slice(0, start).join(''),
    practice: lines.slice(start, end).join(''),
    after: lines.slice(end).join(''),
  }
}
