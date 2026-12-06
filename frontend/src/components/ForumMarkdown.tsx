/**
 * Markdown del foro: lo que escriben los usuarios, así que nunca se inserta HTML.
 * react-markdown arma elementos de React y rehype-sanitize deja solo lo de la lista
 * (sin imágenes, sin HTML crudo, enlaces solo http/https/mailto). Bloques de código con
 * resaltado (pocos lenguajes, para que pese poco) y spoilers con ||texto||.
 */
import { useState, type ReactNode } from 'react'
import ReactMarkdown, { type Components } from 'react-markdown'
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize'
import rehypeHighlight from 'rehype-highlight'
import bash from 'highlight.js/lib/languages/bash'
import python from 'highlight.js/lib/languages/python'
import javascript from 'highlight.js/lib/languages/javascript'
import typescript from 'highlight.js/lib/languages/typescript'
import sql from 'highlight.js/lib/languages/sql'
import json from 'highlight.js/lib/languages/json'
import xml from 'highlight.js/lib/languages/xml'
import http from 'highlight.js/lib/languages/http'
import php from 'highlight.js/lib/languages/php'
import powershell from 'highlight.js/lib/languages/powershell'
import c from 'highlight.js/lib/languages/c'

const LANGUAGES = { bash, python, javascript, typescript, sql, json, xml, http, php, powershell, c }
const ALIASES = { bash: ['sh', 'shell', 'zsh'], javascript: ['js'], typescript: ['ts'], xml: ['html'], python: ['py'] }

// ── Spoilers: ||texto|| se vuelve <span class="spoiler"> en el árbol de Markdown ──
interface MdNode { type: string; value?: string; children?: MdNode[]; data?: Record<string, unknown> }
const SPOILER = /\|\|(.+?)\|\|/g

function splitSpoilers(node: MdNode) {
  if (!node.children) return
  const out: MdNode[] = []
  for (const child of node.children) {
    if (child.type === 'text' && child.value && SPOILER.test(child.value)) {
      SPOILER.lastIndex = 0
      let last = 0
      for (const m of child.value.matchAll(SPOILER)) {
        if (m.index! > last) out.push({ type: 'text', value: child.value.slice(last, m.index) })
        out.push({
          type: 'spoiler',
          children: [{ type: 'text', value: m[1] }],
          data: { hName: 'span', hProperties: { className: ['spoiler'] } },
        })
        last = m.index! + m[0].length
      }
      if (last < child.value.length) out.push({ type: 'text', value: child.value.slice(last) })
    } else {
      if (child.type !== 'code' && child.type !== 'inlineCode') splitSpoilers(child)
      out.push(child)
    }
  }
  node.children = out
}
const remarkSpoilers = () => (tree: MdNode) => splitSpoilers(tree)

const schema = {
  ...defaultSchema,
  tagNames: ['p', 'br', 'strong', 'em', 'del', 'code', 'pre', 'a', 'ul', 'ol', 'li', 'blockquote', 'hr', 'span',
    'h1', 'h2', 'h3', 'h4', 'h5', 'h6'],
  attributes: {
    ...defaultSchema.attributes,
    span: [['className', 'spoiler']],
  },
}

function Spoiler({ children }: { children: ReactNode }) {
  const [shown, setShown] = useState(false)
  return (
    <button
      type="button"
      onClick={() => setShown(true)}
      aria-label={shown ? undefined : 'Spoiler oculto: clic para verlo'}
      className={`forum-spoiler ${shown ? 'is-shown' : ''}`}
      disabled={shown}
    >
      {children}
    </button>
  )
}

const heading = ({ children }: { children?: ReactNode }) => <p className="font-semibold mt-3 mb-1">{children}</p>

const components: Components = {
  // Las menciones (/u/usuario) son enlaces internos; los demás abren en otra pestaña
  a: ({ href, children }) => (href?.startsWith('/u/')
    ? <a href={href} className="forum-mention">{children}</a>
    : <a href={href} target="_blank" rel="noopener noreferrer nofollow ugc">{children}</a>),
  span: ({ className, children }) => (className === 'spoiler' ? <Spoiler>{children}</Spoiler> : <span className={className}>{children}</span>),
  h1: heading, h2: heading, h3: heading, h4: heading, h5: heading, h6: heading,
  // Un bloque de código largo se desplaza de lado: con tabIndex se puede hacer con el teclado (WCAG 2.1.1)
  pre: ({ children }) => <pre tabIndex={0} role="region" aria-label="Bloque de código">{children}</pre>,
}

/** @usuario → enlace a su perfil, sin tocar los bloques ni los incisos de código. */
export function linkMentions(md: string): string {
  return md.split(/(```[\s\S]*?```|`[^`\n]*`)/g)
    .map((part, i) => (i % 2 === 1 ? part : part.replace(/(^|[^\w@/\[])@([A-Za-z0-9_][A-Za-z0-9_.-]{1,48}[A-Za-z0-9_])/g, '$1[@$2](/u/$2)')))
    .join('')
}

export default function ForumMarkdown({ content, isDark }: { content: string; isDark: boolean }) {
  return (
    <div className={`forum-md ${isDark ? 'forum-md-dark' : 'forum-md-light'}`}>
      <ReactMarkdown
        remarkPlugins={[remarkSpoilers]}
        rehypePlugins={[[rehypeSanitize, schema], [rehypeHighlight, { languages: LANGUAGES, aliases: ALIASES, detect: false }]]}
        components={components}
      >
        {linkMentions(content)}
      </ReactMarkdown>
    </div>
  )
}
