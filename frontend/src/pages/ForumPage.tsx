import { useEffect, useState, useRef, lazy, Suspense, useCallback } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { api } from '../lib/api'
import Header from '../components/Header'
import Footer from '../components/Footer'
import { REPORT_REASONS } from '../lib/forum'

// El Markdown del foro (con resaltado de código) se carga aparte, solo al abrir el foro
const ForumMarkdown = lazy(() => import('../components/ForumMarkdown'))

// ── Tipos ──────────────────────────────────────────────────────────────────────

interface Author { username: string; profileImage: string | null }
interface Tag { courseSlug: string; courseTitle: string; labSlug: string | null; labTitle: string | null; labPath: string | null }

interface Comment {
  id: string
  content: string
  author: Author | null
  authorId: string | null
  parentId: string | null
  replyCount: number
  createdAt: string
  isDeleted: boolean
  isHidden: boolean
  tag: Tag | null
  reportedByMe: boolean
  votes: number
  votedByMe: boolean
  acceptedReplyId: string | null
  images: { id: string; url: string; alt: string; width: number; height: number }[]
}

interface ForumResponse { comments: Comment[]; total: number; page: number; totalPages: number }
interface TagCourse { slug: string; title: string; labs: { slug: string; title: string }[] }
interface MyStatus {
  ban: { reason: string; endsAt: string | null } | null
  limits: { perMinute: number; perDay: number; usedToday: number; isNewAccount: boolean } | null
  images: { perComment: number; maxMb: number } | null
}

/** Lo que el formulario de publicar necesita saber de la persona. */
interface PostCtx { canPost: boolean; blockedReason: string | null; images: MyStatus['images'] }

interface Draft { file: File; alt: string; preview: string }


// ── Utilidades ────────────────────────────────────────────────────────────────

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'ahora mismo'
  if (mins < 60) return `hace ${mins} min`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `hace ${hrs} h`
  const days = Math.floor(hrs / 24)
  return `hace ${days} d`
}

function banText(ban: NonNullable<MyStatus['ban']>) {
  const until = ban.endsAt
    ? `hasta el ${new Date(ban.endsAt).toLocaleString('es-CO', { dateStyle: 'long', timeStyle: 'short' })}`
    : 'de forma permanente'
  return `No puedes publicar en el foro ${until} — motivo: ${ban.reason}`
}

function usePalette(isDark: boolean) {
  return {
    text: isDark ? '#C8D5EE' : '#0A1545',
    body: isDark ? '#8BAAD8' : '#1E2A4A',
    muted: isDark ? '#7290DC' : '#3A5FBB',
    secondary: isDark ? '#8AA6EA' : '#2451C8',
    accent: isDark ? '#2596be' : '#1A3F96',
    error: isDark ? '#f87171' : '#B23B3B',
    border: isDark ? 'rgba(26,63,150,0.14)' : 'rgba(26,63,150,0.10)',
    field: isDark ? 'rgba(6,13,31,0.6)' : '#fff',
    chipBg: isDark ? 'rgba(37,150,190,0.10)' : 'rgba(26,63,150,0.06)',
    chipBorder: isDark ? 'rgba(37,150,190,0.30)' : 'rgba(26,63,150,0.20)',
    warnBg: isDark ? 'rgba(245,197,0,0.07)' : 'rgba(245,197,0,0.12)',
    warnBorder: isDark ? 'rgba(245,197,0,0.35)' : 'rgba(153,128,0,0.40)',
  }
}

// ── Piezas ───────────────────────────────────────────────────────────────────

function CommentBody({ content, isDeleted, isDark, small }: { content: string; isDeleted: boolean; isDark: boolean; small?: boolean }) {
  const pal = usePalette(isDark)
  const style = { color: isDeleted ? pal.muted : pal.body, fontStyle: isDeleted ? 'italic' : 'normal' } as const
  const cls = `${small ? 'text-[0.8125rem]' : 'text-[0.875rem]'} leading-relaxed break-words`
  if (isDeleted) return <p className={cls} style={style}>{content}</p>
  return (
    <div className={cls} style={style}>
      <Suspense fallback={<p className="whitespace-pre-wrap">{content}</p>}>
        <ForumMarkdown content={content} isDark={isDark} />
      </Suspense>
    </div>
  )
}

function Avatar({ author, size = 36, isDark }: { author: Author | null; size?: number; isDark: boolean }) {
  const [imgError, setImgError] = useState(false)
  const initial = author?.username?.[0]?.toUpperCase() ?? '?'
  const src = author?.profileImage ? `data:image/jpeg;base64,${author.profileImage}` : null
  return (
    <div
      aria-hidden="true"
      style={{
        width: size, height: size, borderRadius: '50%', flexShrink: 0,
        background: isDark ? 'rgba(26,63,150,0.20)' : 'rgba(26,63,150,0.10)',
        border: `1px solid ${isDark ? 'rgba(26,63,150,0.35)' : 'rgba(26,63,150,0.20)'}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
      }}
    >
      {src && !imgError ? (
        <img src={src} alt="" onError={() => setImgError(true)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      ) : (
        <span className="font-mono font-bold" style={{ fontSize: size * 0.38, color: isDark ? '#7B9FE8' : '#1A3F96' }}>{initial}</span>
      )}
    </div>
  )
}

function CommentImages({ images }: { images: Comment['images'] }) {
  if (images.length === 0) return null
  return (
    <div className="flex flex-wrap gap-2 mt-3">
      {images.map(img => (
        <a key={img.id} href={img.url} target="_blank" rel="noopener noreferrer" className="block rounded-lg overflow-hidden"
          aria-label={`Ver imagen completa: ${img.alt}`}>
          <img src={img.url} alt={img.alt} width={img.width} height={img.height} loading="lazy"
            className="block max-h-72 w-auto max-w-full object-contain" style={{ aspectRatio: `${img.width} / ${img.height}` }} />
        </a>
      ))}
    </div>
  )
}

/** Botón "útil": un voto por persona, que se puede quitar. */
function VoteButton({ comment, isDark, canVote }: { comment: Comment; isDark: boolean; canVote: boolean }) {
  const pal = usePalette(isDark)
  const [votes, setVotes] = useState(comment.votes ?? 0)
  const [voted, setVoted] = useState(comment.votedByMe ?? false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function toggle() {
    setBusy(true); setError('')
    try {
      const r = await api.post<{ voted: boolean; votes: number }>(`/api/forum/${comment.id}/vote`, {})
      setVoted(r.voted); setVotes(r.votes)
    } catch (e: unknown) { setError(e instanceof Error ? e.message : 'No se pudo votar.') }
    setBusy(false)
  }
  const label = `${votes} ${votes === 1 ? 'persona lo encontró útil' : 'personas lo encontraron útil'}`
  if (!canVote) {
    return votes > 0
      ? <span className="font-mono text-[0.6875rem]" style={{ color: pal.muted }}><span aria-hidden="true">▲ </span>{votes} útil<span className="sr-only">: {label}</span></span>
      : null
  }
  return (
    <>
      {/* El nombre accesible empieza por lo que se ve ("3 útil"), para el control por voz (WCAG 2.5.3);
          aria-pressed dice si ya lo marcaste */}
      <button type="button" onClick={toggle} disabled={busy} aria-pressed={voted}
        className="font-mono text-[0.6875rem] px-2 py-0.5 rounded-md border transition-colors"
        style={{ color: voted ? '#fff' : pal.secondary, background: voted ? '#1A3F96' : 'transparent', borderColor: voted ? '#1A3F96' : pal.chipBorder }}>
        <span aria-hidden="true">▲ </span>{votes} útil<span className="sr-only">: {label}</span>
      </button>
      {error && <span className="font-mono text-[0.6875rem]" role="alert" style={{ color: pal.error }}>{error}</span>}
    </>
  )
}

/** Adjuntar imágenes con su texto alternativo (obligatorio, para lectores de pantalla). */
function ImagePicker({ drafts, setDrafts, max, maxMb, isDark, idPrefix }: {
  drafts: Draft[]; setDrafts: (d: Draft[]) => void; max: number; maxMb: number; isDark: boolean; idPrefix: string
}) {
  const pal = usePalette(isDark)
  const inputRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')
  function add(files: FileList | null) {
    setError('')
    if (!files) return
    const next = [...drafts]
    for (const f of Array.from(files)) {
      if (next.length >= max) { setError(`Máximo ${max} imágenes por comentario.`); break }
      if (!/^image\/(png|jpeg|webp|gif)$/.test(f.type)) { setError('Solo PNG, JPG, WebP o GIF.'); continue }
      if (f.size > maxMb * 1048576) { setError(`Cada imagen puede pesar hasta ${maxMb} MB.`); continue }
      next.push({ file: f, alt: '', preview: URL.createObjectURL(f) })
    }
    setDrafts(next)
    if (inputRef.current) inputRef.current.value = ''
  }
  return (
    <div className="space-y-2">
      {drafts.map((d, i) => (
        <div key={d.preview} className="flex items-start gap-3 rounded-lg p-2" style={{ border: `1px solid ${pal.border}` }}>
          <img src={d.preview} alt="" className="w-16 h-16 object-cover rounded" />
          <label className="flex-1 text-[0.75rem]" style={{ color: pal.muted }}>
            Describe la imagen (para quien no la ve)
            <input value={d.alt} maxLength={200} required onChange={e => setDrafts(drafts.map((x, j) => (j === i ? { ...x, alt: e.target.value } : x)))}
              placeholder="p. ej. Salida de nmap con los puertos 22 y 80 abiertos" id={`${idPrefix}-alt-${i}`}
              className="tech-input mt-1 px-3 py-1.5 text-[0.8125rem]" style={{ background: pal.field, color: pal.text }} />
          </label>
          <button type="button" onClick={() => { URL.revokeObjectURL(d.preview); setDrafts(drafts.filter((_, j) => j !== i)) }}
            aria-label={`Quitar la imagen ${i + 1}`} className="w-8 h-8 rounded-lg shrink-0" style={{ color: pal.error, border: `1px solid ${pal.border}` }}>✕</button>
        </div>
      ))}
      {drafts.length < max && (
        <>
          <input ref={inputRef} id={`${idPrefix}-file`} type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple className="sr-only"
            onChange={e => add(e.target.files)} />
          <label htmlFor={`${idPrefix}-file`} className="inline-flex items-center gap-1.5 cursor-pointer font-mono text-[0.75rem] px-3 py-1.5 rounded-lg border"
            style={{ color: pal.secondary, borderColor: pal.chipBorder }}
            tabIndex={0} role="button" onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inputRef.current?.click() } }}>
            ＋ Imagen <span style={{ color: pal.muted }}>({drafts.length}/{max}, hasta {maxMb} MB)</span>
          </label>
        </>
      )}
      {error && <p className="text-[0.75rem]" role="alert" style={{ color: pal.error }}>{error}</p>}
    </div>
  )
}

/** Envía un comentario o una respuesta: JSON, o formulario si lleva imágenes. */
async function sendPost<T>(path: string, fields: Record<string, string | null>, drafts: Draft[]): Promise<T> {
  if (drafts.length === 0) return api.post<T>(path, fields)
  if (drafts.some(d => !d.alt.trim())) throw new Error('Escribe la descripción de cada imagen.')
  const form = new FormData()
  for (const [k, v] of Object.entries(fields)) if (v) form.append(k, v)
  for (const d of drafts) { form.append('images', d.file); form.append('alts', d.alt.trim()) }
  return api.postForm<T>(path, form)
}

function TagChip({ tag, isDark }: { tag: Tag; isDark: boolean }) {
  const pal = usePalette(isDark)
  return (
    <span className="inline-flex flex-wrap items-center gap-1 rounded-lg px-2 py-0.5 text-[0.75rem]"
      style={{ background: pal.chipBg, border: `1px solid ${pal.chipBorder}`, color: pal.secondary }}>
      <Link to={`/forum?curso=${tag.courseSlug}`} className="hover:underline">{tag.courseTitle}</Link>
      {tag.labSlug && tag.labTitle && (
        <>
          <span aria-hidden="true">›</span>
          <Link to={`/forum?curso=${tag.courseSlug}&lab=${tag.labSlug}`} className="hover:underline">{tag.labTitle}</Link>
        </>
      )}
    </span>
  )
}

/** Botón "reportar" con su formulario: motivo y, si quiere, un detalle. */
function ReportControl({ comment, isDark, onReported }: { comment: Comment; isDark: boolean; onReported: () => void }) {
  const pal = usePalette(isDark)
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [detail, setDetail] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(comment.reportedByMe)

  if (done) return <span className="font-mono text-[0.6875rem]" style={{ color: pal.muted }}>reportado</span>

  async function send(e: React.FormEvent) {
    e.preventDefault()
    if (!reason) return
    setSending(true); setError('')
    try {
      await api.post(`/api/forum/${comment.id}/report`, { reason, detail: detail.trim() || undefined })
      setDone(true); setOpen(false); onReported()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo enviar el reporte.')
    } finally {
      setSending(false)
    }
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(o => !o)} aria-expanded={open}
        className="font-mono text-[0.6875rem] transition-colors hover:underline" style={{ color: pal.muted }}>
        reportar
      </button>
      {open && (
        <form onSubmit={send} className="basis-full mt-2 rounded-xl p-3 space-y-2"
          style={{ border: `1px solid ${pal.border}`, background: isDark ? 'rgba(6,13,31,0.5)' : '#fff' }}>
          <fieldset>
            <legend className="text-[0.8125rem] font-semibold mb-1.5" style={{ color: pal.text }}>¿Por qué lo reportas?</legend>
            <div className="space-y-1">
              {REPORT_REASONS.map(r => (
                <label key={r.id} className="flex items-center gap-2 text-[0.8125rem] cursor-pointer" style={{ color: pal.secondary }}>
                  <input type="radio" name={`motivo-${comment.id}`} value={r.id} checked={reason === r.id} onChange={() => setReason(r.id)} />
                  {r.label}
                </label>
              ))}
            </div>
          </fieldset>
          <input value={detail} onChange={e => setDetail(e.target.value)} maxLength={300} placeholder="Detalle (opcional)"
            aria-label="Detalle del reporte (opcional)"
            className="tech-input w-full px-3 py-2 text-[0.8125rem]" style={{ background: pal.field, color: pal.text }} />
          <div className="flex items-center gap-3">
            <button type="submit" disabled={!reason || sending} className="px-4 py-1.5 rounded-lg text-[0.75rem] font-semibold disabled:opacity-40"
              style={{ background: '#1A3F96', color: '#fff' }}>
              {sending ? 'Enviando…' : 'Enviar reporte'}
            </button>
            <button type="button" onClick={() => setOpen(false)} className="text-[0.75rem] hover:underline" style={{ color: pal.muted }}>Cancelar</button>
          </div>
          <p className="text-[0.6875rem]" style={{ color: pal.muted }}>
            Lo revisa un administrador. Si 3 personas lo reportan, se oculta mientras tanto.
          </p>
          {error && <p className="text-[0.75rem]" style={{ color: pal.error }}>{error}</p>}
        </form>
      )}
    </>
  )
}

function HiddenNotice({ comment, isDark }: { comment: Comment; isDark: boolean }) {
  const pal = usePalette(isDark)
  const visibleToMe = comment.content !== ''
  return (
    <p className="text-[0.8125rem] rounded-lg px-3 py-2 mb-2" role="note"
      style={{ background: pal.warnBg, border: `1px solid ${pal.warnBorder}`, color: pal.text }}>
      {visibleToMe
        ? 'Oculto para los demás mientras un administrador lo revisa (varias personas lo reportaron).'
        : 'Comentario oculto mientras un administrador lo revisa.'}
    </p>
  )
}

/** Un comentario o una respuesta: autor, fecha, acciones, etiqueta y contenido. */
function CommentItem({
  comment, isDark, small, currentUserId, currentUserRole, onDelete, accepted, acceptControl, highlight,
}: {
  comment: Comment; isDark: boolean; small?: boolean
  currentUserId: string | null; currentUserRole: string | null
  onDelete: (id: string) => void
  accepted?: boolean; acceptControl?: React.ReactNode; highlight?: boolean
}) {
  const pal = usePalette(isDark)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const mine = currentUserId !== null && comment.authorId === currentUserId
  const canDelete = !comment.isDeleted && (currentUserRole === 'admin' || mine)
  const canReport = !!currentUserId && !comment.isDeleted && !mine && !(comment.isHidden && comment.content === '')
  const canVote = !!currentUserId && !mine && !comment.isDeleted && !comment.isHidden

  async function handleDelete() {
    if (!confirm(small ? '¿Eliminar esta respuesta?' : '¿Eliminar este comentario?')) return
    setDeleting(true); setError(null)
    try {
      await api.delete(`/api/forum/${comment.id}`)
      onDelete(comment.id)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al eliminar.')
      setDeleting(false)
    }
  }

  return (
    <div id={`c-${comment.id}`} className={`flex items-start gap-3 ${highlight ? 'rounded-xl p-2 -m-2' : ''}`}
      style={highlight ? { outline: `2px solid ${pal.accent}`, outlineOffset: 2 } : undefined}>
      <Avatar author={comment.author} size={small ? 28 : 36} isDark={isDark} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-x-3 gap-y-1 mb-1.5 flex-wrap">
          <span className={`font-mono ${small ? 'text-[0.75rem]' : 'text-[0.8125rem]'} font-semibold`} style={{ color: pal.text }}>
            {comment.author?.username ?? (comment.isHidden ? 'Oculto' : 'Usuario eliminado')}
          </span>
          <div className="flex items-center gap-3 flex-wrap">
            <span className="font-mono text-[0.6875rem]" style={{ color: pal.muted }}>{timeAgo(comment.createdAt)}</span>
            {canReport && <ReportControl comment={comment} isDark={isDark} onReported={() => {}} />}
            {canDelete && (
              <button onClick={handleDelete} disabled={deleting} className="font-mono text-[0.6875rem] hover:underline"
                style={{ color: pal.error, opacity: deleting ? 0.5 : 1 }}>
                {deleting ? 'eliminando…' : 'eliminar'}
              </button>
            )}
          </div>
        </div>
        {accepted && (
          <p className="inline-flex items-center gap-1 mb-2 px-2 py-0.5 rounded-md text-[0.75rem] font-semibold"
            style={{ background: isDark ? 'rgba(74,222,128,0.12)' : 'rgba(26,107,53,0.10)', color: isDark ? '#4ade80' : '#1A6B35', border: `1px solid ${isDark ? 'rgba(74,222,128,0.35)' : 'rgba(26,107,53,0.35)'}` }}>
            ✓ Respuesta aceptada
          </p>
        )}
        {comment.tag && !small && <div className="mb-2"><TagChip tag={comment.tag} isDark={isDark} /></div>}
        {comment.isHidden && <HiddenNotice comment={comment} isDark={isDark} />}
        {(!comment.isHidden || comment.content !== '') && (
          <>
            <CommentBody content={comment.content} isDeleted={comment.isDeleted} isDark={isDark} small={small} />
            {!comment.isDeleted && <CommentImages images={comment.images ?? []} />}
          </>
        )}
        {!comment.isDeleted && (
          <div className="flex flex-wrap items-center gap-3 mt-2">
            <VoteButton comment={comment} isDark={isDark} canVote={canVote} />
            {acceptControl}
          </div>
        )}
        {error && <p className="font-mono text-[0.6875rem] mt-1" style={{ color: pal.error }}>{error}</p>}
      </div>
    </div>
  )
}

function CommentCard({
  comment, isDark, currentUserId, currentUserRole, post, onDeleted, startExpanded, highlightId,
}: {
  comment: Comment; isDark: boolean
  currentUserId: string | null; currentUserRole: string | null
  post: PostCtx
  onDeleted: (id: string) => void
  startExpanded?: boolean; highlightId?: string | null
}) {
  const pal = usePalette(isDark)
  const [expanded, setExpanded] = useState(false)
  const [replies, setReplies] = useState<Comment[]>([])
  const [loadingReplies, setLoadingReplies] = useState(false)
  const [replyText, setReplyText] = useState('')
  const [drafts, setDrafts] = useState<Draft[]>([])
  const [submittingReply, setSubmittingReply] = useState(false)
  const [replyError, setReplyError] = useState<string | null>(null)
  const [acceptedId, setAcceptedId] = useState<string | null>(comment.acceptedReplyId ?? null)
  const [acceptError, setAcceptError] = useState('')
  const canPost = post.canPost
  const blockedReason = post.blockedReason
  const isThreadOwner = currentUserId !== null && comment.authorId === currentUserId
  const canAccept = !comment.isDeleted && (isThreadOwner || currentUserRole === 'admin')

  async function loadReplies() {
    setLoadingReplies(true)
    try { setReplies(await api.get<Comment[]>(`/api/forum/${comment.id}/replies`)) } catch { /* sin respuestas */ }
    setLoadingReplies(false)
  }

  async function toggleReplies() {
    if (!expanded) await loadReplies()
    setExpanded(e => !e)
  }

  // Abierto desde un aviso: respuestas visibles y la señalada a la vista
  useEffect(() => {
    if (!startExpanded) return
    loadReplies().then(() => {
      setExpanded(true)
      if (highlightId) requestAnimationFrame(() => document.getElementById(`c-${highlightId}`)?.scrollIntoView({ block: 'center' }))
    })
  }, [startExpanded]) // eslint-disable-line react-hooks/exhaustive-deps

  async function setAccepted(replyId: string | null) {
    setAcceptError('')
    try {
      await api.post(`/api/forum/${comment.id}/accept`, { replyId })
      setAcceptedId(replyId)
      // La aceptada pasa arriba
      setReplies(rs => [...rs].sort((a, b) => (a.id === replyId ? -1 : b.id === replyId ? 1 : new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())))
    } catch (e: unknown) { setAcceptError(e instanceof Error ? e.message : 'No se pudo marcar.') }
  }

  async function submitReply(e: React.FormEvent) {
    e.preventDefault()
    if (!replyText.trim()) return
    setSubmittingReply(true); setReplyError(null)
    try {
      const newReply = await sendPost<Comment>(`/api/forum/${comment.id}/replies`, { content: replyText.trim() }, drafts)
      setReplies(r => [...r, newReply])
      setReplyText('')
      drafts.forEach(d => URL.revokeObjectURL(d.preview)); setDrafts([])
    } catch (err: unknown) {
      setReplyError(err instanceof Error ? err.message : 'Error al enviar la respuesta.')
    } finally {
      setSubmittingReply(false)
    }
  }

  const markDeleted = (id: string) =>
    setReplies(rs => rs.map(r => (r.id === id ? { ...r, isDeleted: true, content: '[comentario eliminado]', author: null, authorId: null } : r)))

  const cardBg = isDark ? 'rgba(13,27,70,0.70)' : '#f8faff'

  return (
    <article className="hud-panel hud-static" aria-label={`Comentario de ${comment.author?.username ?? 'usuario'}`}
      style={{ background: cardBg, '--hud-border': pal.border, '--hud-border-hover': pal.border } as React.CSSProperties}>
      <div className="p-5">
        <CommentItem comment={comment} isDark={isDark} currentUserId={currentUserId} currentUserRole={currentUserRole} onDelete={onDeleted}
          highlight={highlightId === comment.id} />
        {!comment.isDeleted && (
          <button onClick={toggleReplies} aria-expanded={expanded}
            className="mt-3 ml-[48px] font-mono text-[0.75rem] hover:underline" style={{ color: isDark ? '#7290DC' : '#1A3F96' }}>
            {loadingReplies ? 'Cargando…' : expanded ? '▲ ocultar respuestas' : `▼ ${comment.replyCount} respuesta${comment.replyCount !== 1 ? 's' : ''}`}
          </button>
        )}
      </div>

      {expanded && (
        <div className="border-t px-5 pt-4 pb-5 space-y-4"
          style={{ borderColor: pal.border, background: isDark ? 'rgba(6,13,31,0.4)' : 'rgba(26,63,150,0.03)' }}>
          {acceptError && <p className="text-[0.75rem]" role="alert" style={{ color: pal.error }}>{acceptError}</p>}
          {replies.map(reply => {
            const isAccepted = reply.id === acceptedId
            const canMark = canAccept && !reply.isDeleted && reply.authorId !== comment.authorId
            return (
              <CommentItem key={reply.id} comment={reply} isDark={isDark} small accepted={isAccepted} highlight={reply.id === highlightId}
                currentUserId={currentUserId} currentUserRole={currentUserRole} onDelete={markDeleted}
                acceptControl={canMark ? (
                  <button type="button" onClick={() => setAccepted(isAccepted ? null : reply.id)}
                    className="font-mono text-[0.6875rem] hover:underline" style={{ color: isDark ? '#4ade80' : '#1A6B35' }}>
                    {isAccepted ? 'quitar aceptada' : '✓ marcar como respuesta aceptada'}
                  </button>
                ) : null} />
            )
          })}

          {!currentUserId ? (
            <p className="text-[0.8125rem] mt-2" style={{ color: pal.muted }}>
              <Link to="/login" style={{ color: pal.accent }}>Inicia sesión</Link> para responder.
            </p>
          ) : !canPost ? (
            <p className="text-[0.8125rem] mt-2" style={{ color: pal.muted }}>{blockedReason}</p>
          ) : (
            <form onSubmit={submitReply} className="space-y-2 mt-2">
              <div className="flex gap-2">
                <input value={replyText} onChange={e => setReplyText(e.target.value)} placeholder="Escribe una respuesta… (menciona con @usuario)" maxLength={2000}
                  aria-label="Tu respuesta" className="tech-input flex-1 min-w-0 px-4 py-2 text-[0.8125rem]" style={{ background: pal.field, color: pal.text }} />
                <button type="submit" disabled={submittingReply || !replyText.trim()}
                  className="px-4 py-2 rounded-xl font-mono text-[0.75rem] font-medium transition-all disabled:opacity-40"
                  style={{ background: '#1A3F96', color: '#fff' }}>
                  {submittingReply ? '…' : 'Responder'}
                </button>
              </div>
              {post.images && (
                <ImagePicker drafts={drafts} setDrafts={setDrafts} max={post.images.perComment} maxMb={post.images.maxMb} isDark={isDark} idPrefix={`r-${comment.id}`} />
              )}
            </form>
          )}
          {replyError && <p className="text-[0.75rem] mt-1" role="alert" style={{ color: pal.error }}>{replyError}</p>}
        </div>
      )}
    </article>
  )
}

// ── Página ───────────────────────────────────────────────────────────────────

export default function ForumPage() {
  const { user } = useAuth()
  const { theme } = useTheme()
  const isDark = theme === 'dark'
  const pal = usePalette(isDark)
  const [params, setParams] = useSearchParams()
  const curso = params.get('curso') ?? ''
  const lab = params.get('lab') ?? ''
  const q = params.get('q') ?? ''
  const orden = params.get('orden') === 'utiles' ? 'utiles' : ''
  const hilo = params.get('hilo') ?? ''
  const marca = params.get('c') ?? ''

  const [tags, setTags] = useState<TagCourse[]>([])
  const [status, setStatus] = useState<MyStatus | null>(null)
  const [data, setData] = useState<ForumResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState(q)

  const [thread, setThread] = useState<Comment | null>(null)
  const [drafts, setDrafts] = useState<Draft[]>([])
  const [newComment, setNewComment] = useState('')
  const [postCourse, setPostCourse] = useState(curso)
  const [postLab, setPostLab] = useState(lab)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => { api.get<TagCourse[]>('/api/forum/tags').then(setTags).catch(() => {}) }, [])
  const loadStatus = useCallback(() => {
    if (user) api.get<MyStatus>('/api/forum/me').then(setStatus).catch(() => {})
  }, [user])
  useEffect(loadStatus, [loadStatus])

  const query = (page: number) => {
    const p = new URLSearchParams({ page: String(page) })
    if (curso) p.set('curso', curso)
    if (lab) p.set('lab', lab)
    if (q) p.set('q', q)
    if (orden) p.set('orden', orden)
    return `/api/forum?${p.toString()}`
  }

  useEffect(() => {
    setLoading(true); setError(null)
    if (hilo) {
      // Un hilo suelto (desde un aviso o un enlace)
      api.get<Comment>(`/api/forum/${hilo}`)
        .then(t => { setThread(t); setData(null) })
        .catch(err => setError(err instanceof Error ? err.message : 'No se pudo abrir el hilo.'))
        .finally(() => setLoading(false))
      return
    }
    setThread(null)
    api.get<ForumResponse>(query(1))
      .then(setData)
      .catch(err => setError(err instanceof Error ? err.message : 'Error al cargar el foro.'))
      .finally(() => setLoading(false))
    // Al llegar desde un lab, el nuevo hilo queda etiquetado con ese lab
    setPostCourse(curso); setPostLab(lab); setSearch(q)
  }, [curso, lab, q, orden, hilo]) // eslint-disable-line react-hooks/exhaustive-deps

  function setFilter(next: { curso?: string; lab?: string; q?: string; orden?: string }) {
    const p = new URLSearchParams(params)
    p.delete('hilo'); p.delete('c')
    for (const [k, v] of Object.entries(next)) { if (v) p.set(k, v); else p.delete(k) }
    if (next.curso !== undefined && next.curso !== curso) p.delete('lab')
    setParams(p, { replace: true })
  }

  async function loadMore() {
    if (!data || data.page >= data.totalPages) return
    setLoadingMore(true)
    try {
      const next = await api.get<ForumResponse>(query(data.page + 1))
      setData(prev => prev ? { ...next, comments: [...prev.comments, ...next.comments] } : next)
    } catch { /* se puede reintentar */ }
    setLoadingMore(false)
  }

  async function submitComment(e: React.FormEvent) {
    e.preventDefault()
    if (!newComment.trim()) return
    setSubmitting(true); setSubmitError(null)
    try {
      const created = await sendPost<Comment>('/api/forum', {
        content: newComment.trim(), courseSlug: postCourse || null, labSlug: postCourse && postLab ? postLab : null,
      }, drafts)
      setData(prev => prev ? { ...prev, comments: [created, ...prev.comments], total: prev.total + 1 } : null)
      setNewComment('')
      drafts.forEach(d => URL.revokeObjectURL(d.preview)); setDrafts([])
      loadStatus()
    } catch (err: unknown) {
      setSubmitError(err instanceof Error ? err.message : 'Error al publicar.')
      loadStatus()
    } finally {
      setSubmitting(false)
    }
  }

  function handleDeleted(id: string) {
    setData(prev => prev && {
      ...prev,
      comments: prev.comments.map(c => (c.id === id ? { ...c, isDeleted: true, content: '[comentario eliminado]', author: null, authorId: null } : c)),
    })
  }

  const filterCourse = tags.find(t => t.slug === curso)
  const postCourseTags = tags.find(t => t.slug === postCourse)
  const ban = status?.ban ?? null
  const limits = status?.limits ?? null
  const reachedDay = !!limits && limits.usedToday >= limits.perDay
  const canPost = !!user && !ban && !reachedDay
  const blockedReason = ban ? banText(ban) : reachedDay ? `Llegaste al límite de ${limits!.perDay} publicaciones en 24 horas. Vuelve más tarde.` : null
  const post: PostCtx = { canPost, blockedReason, images: status?.images ?? null }

  const bg = isDark ? '#060D1F' : '#EEF3FC'
  const heroBg = isDark ? 'linear-gradient(160deg, #0D1630 0%, #060D1F 100%)' : 'linear-gradient(160deg, #E8EEFA 0%, #EEF3FC 100%)'
  const panel = { background: isDark ? 'rgba(13,27,70,0.70)' : '#f8faff', '--hud-border': pal.border, '--hud-border-hover': pal.border } as React.CSSProperties
  const selectStyle = { background: pal.field, color: pal.text }

  return (
    <div style={{ background: bg }}>
      <Header />
      <main id="contenido" tabIndex={-1}>

        {/* Hero */}
        <div className="relative border-b overflow-hidden" style={{ borderColor: pal.border, background: heroBg }}>
          <div className="relative max-w-4xl mx-auto px-6 lg:px-10 py-14">
            <p className="font-mono text-[0.625rem] tracking-[0.22em] uppercase mb-4" style={{ color: isDark ? '#7290DC' : '#1A3F96' }}>// comunidad</p>
            <h1 className="font-display mb-3" style={{ fontSize: 'clamp(2rem,4vw,3rem)', lineHeight: 1.1, color: pal.text }}>
              Foro de la <span style={{ color: isDark ? '#5585E6' : '#1A3F96' }}>Comunidad</span>
            </h1>
            <p style={{ color: pal.secondary, maxWidth: '520px', lineHeight: 1.65 }}>
              Comparte dudas, recursos y experiencias con otros estudiantes de ciberseguridad. Etiqueta tu pregunta con el curso o el lab para que la encuentre quien sabe.
            </p>
          </div>
        </div>

        <div className="max-w-4xl mx-auto px-6 lg:px-10 py-12 space-y-8">

          {/* Nuevo comentario */}
          <section className="hud-panel hud-static p-6" style={panel} aria-labelledby="nuevo-comentario">
            <h2 id="nuevo-comentario" className="font-mono text-[0.625rem] tracking-[0.22em] uppercase mb-4" style={{ color: isDark ? '#7290DC' : '#1A3F96' }}>
              // nuevo comentario
            </h2>
            {!user ? (
              <p className="text-[0.875rem]" style={{ color: pal.secondary }}>
                <Link to="/login" style={{ color: pal.accent, fontWeight: 500 }}>Inicia sesión</Link>
                {' '}para participar en el foro. ¿No tienes cuenta?{' '}
                <Link to="/register" style={{ color: pal.accent, fontWeight: 500 }}>Regístrate gratis.</Link>
              </p>
            ) : !canPost ? (
              <p className="text-[0.875rem] rounded-lg px-4 py-3" role="status"
                style={{ background: pal.warnBg, border: `1px solid ${pal.warnBorder}`, color: pal.text }}>
                {blockedReason}
              </p>
            ) : (
              <form onSubmit={submitComment} className="space-y-3">
                <textarea ref={textareaRef} value={newComment} onChange={e => setNewComment(e.target.value)}
                  placeholder="Escribe tu comentario aquí… (menciona a alguien con @usuario)" rows={4} maxLength={2000} aria-label="Tu comentario"
                  className="tech-input w-full px-4 py-3 text-[0.875rem] resize-none" style={{ background: pal.field, color: pal.text }} />
                {post.images && (
                  <ImagePicker drafts={drafts} setDrafts={setDrafts} max={post.images.perComment} maxMb={post.images.maxMb} isDark={isDark} idPrefix="nuevo" />
                )}
                <div className="grid sm:grid-cols-2 gap-2">
                  <label className="text-[0.75rem]" style={{ color: pal.muted }}>
                    Curso (opcional)
                    <select value={postCourse} onChange={e => { setPostCourse(e.target.value); setPostLab('') }}
                      className="tech-input mt-1 px-3 py-2 text-[0.8125rem]" style={selectStyle}>
                      <option value="">Sin curso: tema general</option>
                      {tags.map(t => <option key={t.slug} value={t.slug}>{t.title}</option>)}
                    </select>
                  </label>
                  <label className="text-[0.75rem]" style={{ color: pal.muted }}>
                    Laboratorio (opcional)
                    <select value={postLab} onChange={e => setPostLab(e.target.value)} disabled={!postCourseTags}
                      className="tech-input mt-1 px-3 py-2 text-[0.8125rem] disabled:opacity-50" style={selectStyle}>
                      <option value="">{postCourseTags ? 'Todo el curso' : 'Elige primero un curso'}</option>
                      {postCourseTags?.labs.map(l => <option key={l.slug} value={l.slug}>{l.title}</option>)}
                    </select>
                  </label>
                </div>
                <div className="flex items-center justify-between gap-4 flex-wrap">
                  <span className="font-mono text-[0.6875rem]" style={{ color: pal.muted }}>
                    {newComment.length}/2000 · Markdown: **negrita**, `código`, bloques con ``` y ||spoiler|| para no regalar respuestas
                    {limits && ` · ${Math.max(0, limits.perDay - limits.usedToday)} publicaciones más hoy`}
                  </span>
                  <button type="submit" disabled={submitting || !newComment.trim()}
                    className="px-6 py-2.5 rounded-xl font-mono text-[0.8125rem] font-medium transition-all disabled:opacity-40"
                    style={{ background: '#1A3F96', color: '#fff' }}>
                    {submitting ? 'Publicando…' : 'Publicar'}
                  </button>
                </div>
                {submitError && <p className="text-[0.8125rem]" role="alert" style={{ color: pal.error }}>{submitError}</p>}
              </form>
            )}
          </section>

          {/* Filtros */}
          <section aria-label="Filtrar el foro" className="flex flex-col sm:flex-row gap-2 sm:items-end">
            <label className="text-[0.75rem] sm:w-56" style={{ color: pal.muted }}>
              Curso
              <select value={curso} onChange={e => setFilter({ curso: e.target.value })}
                className="tech-input mt-1 px-3 py-2 text-[0.8125rem]" style={selectStyle}>
                <option value="">Todos</option>
                {tags.map(t => <option key={t.slug} value={t.slug}>{t.title}</option>)}
              </select>
            </label>
            <label className="text-[0.75rem] sm:w-56" style={{ color: pal.muted }}>
              Laboratorio
              <select value={lab} onChange={e => setFilter({ lab: e.target.value })} disabled={!filterCourse}
                className="tech-input mt-1 px-3 py-2 text-[0.8125rem] disabled:opacity-50" style={selectStyle}>
                <option value="">Todos</option>
                {filterCourse?.labs.map(l => <option key={l.slug} value={l.slug}>{l.title}</option>)}
              </select>
            </label>
            <label className="text-[0.75rem] sm:w-40" style={{ color: pal.muted }}>
              Orden
              <select value={orden} onChange={e => setFilter({ orden: e.target.value })}
                className="tech-input mt-1 px-3 py-2 text-[0.8125rem]" style={selectStyle}>
                <option value="">Más recientes</option>
                <option value="utiles">Más útiles</option>
              </select>
            </label>
            <form role="search" className="flex-1 flex gap-2" onSubmit={e => { e.preventDefault(); setFilter({ q: search.trim() }) }}>
              <label className="flex-1 text-[0.75rem]" style={{ color: pal.muted }}>
                Buscar
                <input type="search" value={search} onChange={e => setSearch(e.target.value)} maxLength={80} placeholder="p. ej. sqlmap, JWT, nmap"
                  className="tech-input mt-1 px-3 py-2 text-[0.8125rem]" style={selectStyle} />
              </label>
              <button type="submit" className="self-end px-4 py-2 rounded-xl text-[0.8125rem] font-semibold" style={{ background: '#1A3F96', color: '#fff' }}>
                Buscar
              </button>
            </form>
          </section>
          {(curso || lab || q) && (
            <p className="text-[0.8125rem] -mt-4" style={{ color: pal.secondary }} role="status">
              {data ? `${data.total} ${data.total === 1 ? 'hilo' : 'hilos'}` : 'Buscando…'}
              {curso && ` en ${filterCourse?.title ?? curso}`}{lab && ` › ${filterCourse?.labs.find(l => l.slug === lab)?.title ?? lab}`}
              {q && ` con "${q}"`}
              {' · '}
              <button type="button" className="underline underline-offset-2" style={{ color: pal.accent }}
                onClick={() => { setSearch(''); setParams(new URLSearchParams(), { replace: true }) }}>
                Quitar filtros
              </button>
            </p>
          )}

          {/* Lista */}
          {loading && (
            <div className="space-y-4" aria-hidden="true">
              {[1, 2, 3].map(i => (
                <div key={i} className="rounded-2xl animate-pulse" style={{ height: '120px', background: isDark ? 'rgba(13,27,70,0.4)' : '#f0f4ff', border: `1px solid ${pal.border}` }} />
              ))}
            </div>
          )}

          {error && <p className="text-sm text-error" role="alert">{error}</p>}

          {!loading && !error && thread && (
            <div className="space-y-4">
              <p className="text-[0.8125rem]" style={{ color: pal.secondary }}>
                Estás viendo un hilo ·{' '}
                <Link to="/forum" className="underline underline-offset-2" style={{ color: pal.accent }}>Ver todo el foro</Link>
              </p>
              <CommentCard key={thread.id} comment={thread} isDark={isDark} currentUserId={user?.id ?? null} currentUserRole={user?.role ?? null}
                post={post} onDeleted={() => setThread(t => t && { ...t, isDeleted: true, content: '[comentario eliminado]', author: null, authorId: null })}
                startExpanded highlightId={marca || null} />
            </div>
          )}

          {!loading && !error && data && (
            <div className="space-y-4">
              {data.comments.length === 0 ? (
                <div className="hud-panel hud-static px-6 py-12 text-center" style={panel}>
                  <p className="font-display mb-2" style={{ fontSize: '1.25rem', color: pal.text }}>
                    {curso || lab || q ? 'No hay hilos con ese filtro' : 'Sin comentarios aún'}
                  </p>
                  <p className="text-[0.875rem]" style={{ color: pal.secondary }}>
                    {curso || lab ? 'Abre el primero: tu pregunta queda etiquetada con este curso.' : 'Sé el primero en iniciar una conversación.'}
                  </p>
                </div>
              ) : (
                data.comments.map(comment => (
                  <CommentCard key={comment.id} comment={comment} isDark={isDark}
                    currentUserId={user?.id ?? null} currentUserRole={user?.role ?? null}
                    post={post} onDeleted={handleDeleted} />
                ))
              )}

              {data.page < data.totalPages && (
                <button onClick={loadMore} disabled={loadingMore}
                  className="w-full py-3 rounded-2xl font-mono text-[0.8125rem] transition-all disabled:opacity-40"
                  style={{ color: isDark ? '#7B9FE8' : '#1A3F96', background: isDark ? 'rgba(26,63,150,0.08)' : 'rgba(26,63,150,0.06)', border: `1px solid ${isDark ? 'rgba(26,63,150,0.20)' : 'rgba(26,63,150,0.18)'}` }}>
                  {loadingMore ? 'Cargando…' : 'Cargar más comentarios'}
                </button>
              )}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  )
}
