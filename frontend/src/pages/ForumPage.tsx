import { useEffect, useState, useRef, lazy, Suspense, useCallback } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { api } from '../lib/api'
import { StudentShell } from './student/ui'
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

// ── Piezas ───────────────────────────────────────────────────────────────────

function CommentBody({ content, isDeleted, isDark }: { content: string; isDeleted: boolean; isDark: boolean }) {
  if (isDeleted) return <p className="fo-body is-deleted">{content}</p>
  return (
    <div className="fo-body">
      <Suspense fallback={<p className="whitespace-pre-wrap">{content}</p>}>
        <ForumMarkdown content={content} isDark={isDark} />
      </Suspense>
    </div>
  )
}

function Avatar({ author, small }: { author: Author | null; small?: boolean }) {
  const [imgError, setImgError] = useState(false)
  const initial = author?.username?.[0]?.toUpperCase() ?? '?'
  const src = author?.profileImage ? `data:image/jpeg;base64,${author.profileImage}` : null
  return (
    <span className={`fo-avatar${small ? ' is-small' : ''}`} aria-hidden="true">
      {src && !imgError ? <img src={src} alt="" onError={() => setImgError(true)} /> : initial}
    </span>
  )
}

function CommentImages({ images }: { images: Comment['images'] }) {
  if (images.length === 0) return null
  return (
    <div className="fo-images">
      {images.map(img => (
        <a key={img.id} href={img.url} target="_blank" rel="noopener noreferrer"
          aria-label={`Ver imagen completa: ${img.alt}`}>
          <img src={img.url} alt={img.alt} width={img.width} height={img.height} loading="lazy"
            style={{ aspectRatio: `${img.width} / ${img.height}` }} />
        </a>
      ))}
    </div>
  )
}

/** Botón "útil": un voto por persona, que se puede quitar. */
function VoteButton({ comment, canVote }: { comment: Comment; canVote: boolean }) {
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
      ? <span className="fo-vote is-static"><span aria-hidden="true">▲ </span>{votes} útil<span className="sr-only">: {label}</span></span>
      : null
  }
  return (
    <>
      {/* El nombre accesible empieza por lo que se ve ("3 útil"), para el control por voz (WCAG 2.5.3);
          aria-pressed dice si ya lo marcaste */}
      <button type="button" onClick={toggle} disabled={busy} aria-pressed={voted} className="fo-vote">
        <span aria-hidden="true">▲ </span>{votes} útil<span className="sr-only">: {label}</span>
      </button>
      {error && <span className="st-error" role="alert">{error}</span>}
    </>
  )
}

/** Adjuntar imágenes con su texto alternativo (obligatorio, para lectores de pantalla). */
function ImagePicker({ drafts, setDrafts, max, maxMb, idPrefix }: {
  drafts: Draft[]; setDrafts: (d: Draft[]) => void; max: number; maxMb: number; idPrefix: string
}) {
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
    <div className="grid gap-2">
      {drafts.map((d, i) => (
        <div key={d.preview} className="fo-draft">
          <img src={d.preview} alt="" />
          <label className="st-hint flex-1 min-w-0">
            Describe la imagen (para quien no la ve)
            <input value={d.alt} maxLength={200} required onChange={e => setDrafts(drafts.map((x, j) => (j === i ? { ...x, alt: e.target.value } : x)))}
              placeholder="p. ej. Salida de nmap con los puertos 22 y 80 abiertos" id={`${idPrefix}-alt-${i}`}
              className="st-input fo-input-sm mt-1" />
          </label>
          <button type="button" onClick={() => { URL.revokeObjectURL(d.preview); setDrafts(drafts.filter((_, j) => j !== i)) }}
            aria-label={`Quitar la imagen ${i + 1}`} className="fo-x">✕</button>
        </div>
      ))}
      {drafts.length < max && (
        <>
          <input ref={inputRef} id={`${idPrefix}-file`} type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple className="sr-only"
            onChange={e => add(e.target.files)} />
          <label htmlFor={`${idPrefix}-file`} className="fo-chip-btn"
            tabIndex={0} role="button" onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inputRef.current?.click() } }}>
            ＋ Imagen <span className="st-muted">({drafts.length}/{max}, hasta {maxMb} MB)</span>
          </label>
        </>
      )}
      {error && <p className="st-error m-0" role="alert">{error}</p>}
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

function TagChip({ tag }: { tag: Tag }) {
  return (
    <span className="fo-tag">
      <Link to={`/forum?curso=${tag.courseSlug}`}>{tag.courseTitle}</Link>
      {tag.labSlug && tag.labTitle && (
        <>
          <span aria-hidden="true">›</span>
          <Link to={`/forum?curso=${tag.courseSlug}&lab=${tag.labSlug}`}>{tag.labTitle}</Link>
        </>
      )}
    </span>
  )
}

/** Botón "reportar" con su formulario: motivo y, si quiere, un detalle. */
function ReportControl({ comment, onReported }: { comment: Comment; onReported: () => void }) {
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [detail, setDetail] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(comment.reportedByMe)

  if (done) return <span className="fo-act is-static">Reportado</span>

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
      <button type="button" onClick={() => setOpen(o => !o)} aria-expanded={open} className="fo-act">Reportar</button>
      {open && (
        <form onSubmit={send} className="fo-report">
          <fieldset>
            <legend className="st-label mb-2">¿Por qué lo reportas?</legend>
            <div className="grid gap-1.5">
              {REPORT_REASONS.map(r => (
                <label key={r.id} className="flex items-center gap-2 cursor-pointer text-[0.92rem]">
                  <input type="radio" name={`motivo-${comment.id}`} value={r.id} checked={reason === r.id} onChange={() => setReason(r.id)} />
                  {r.label}
                </label>
              ))}
            </div>
          </fieldset>
          <input value={detail} onChange={e => setDetail(e.target.value)} maxLength={300} placeholder="Detalle (opcional)"
            aria-label="Detalle del reporte (opcional)"
            className="st-input fo-input-sm" />
          <div className="flex items-center gap-4">
            <button type="submit" disabled={!reason || sending} className="btn-neon st-btn-sm disabled:opacity-40">
              {sending ? 'Enviando…' : 'Enviar reporte'}
            </button>
            <button type="button" onClick={() => setOpen(false)} className="st-text-btn">Cancelar</button>
          </div>
          <p className="st-hint m-0">
            Lo revisa un administrador. Si 3 personas lo reportan, se oculta mientras tanto.
          </p>
          {error && <p className="st-error m-0" role="alert">{error}</p>}
        </form>
      )}
    </>
  )
}

function HiddenNotice({ comment }: { comment: Comment }) {
  const visibleToMe = comment.content !== ''
  return (
    <p className="st-note mb-2 mt-0 text-[0.92rem]" data-tone="warn" role="note">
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
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const mine = currentUserId !== null && comment.authorId === currentUserId
  const canDelete = !comment.isDeleted && (currentUserRole === 'admin' || mine)
  const canReport = !!currentUserId && !comment.isDeleted && !mine && !(comment.isHidden && comment.content === '')
  const canVote = !!currentUserId && !mine && !comment.isDeleted && !comment.isHidden
  const name = comment.author?.username ?? (comment.isHidden ? 'Oculto' : 'Usuario eliminado')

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
    <div id={`c-${comment.id}`} className={`fo-item${small ? ' is-reply' : ''}${highlight ? ' is-marked' : ''}${accepted ? ' is-accepted' : ''}`}>
      <Avatar author={comment.author} small={small} />
      <div className="fo-item-main">
        <div className="fo-meta">
          {comment.author ? <Link to={`/u/${encodeURIComponent(comment.author.username)}`} className="fo-name">{name}</Link> : <span className="fo-name is-gone">{name}</span>}
          <span className="fo-time">{timeAgo(comment.createdAt)}</span>
        </div>
        {accepted && <p className="fo-accepted"><span aria-hidden="true">✓</span> Respuesta aceptada</p>}
        {comment.tag && !small && <div className="mb-2"><TagChip tag={comment.tag} /></div>}
        {comment.isHidden && <HiddenNotice comment={comment} />}
        {(!comment.isHidden || comment.content !== '') && (
          <>
            <CommentBody content={comment.content} isDeleted={comment.isDeleted} isDark={isDark} />
            {!comment.isDeleted && <CommentImages images={comment.images ?? []} />}
          </>
        )}
        {(!comment.isDeleted || canDelete) && (
          <div className="fo-actions">
            {!comment.isDeleted && <VoteButton comment={comment} canVote={canVote} />}
            {acceptControl}
            {canReport && <ReportControl comment={comment} onReported={() => {}} />}
            {canDelete && (
              <button type="button" onClick={handleDelete} disabled={deleting} className="fo-act is-danger">
                {deleting ? 'Eliminando…' : 'Eliminar'}
              </button>
            )}
          </div>
        )}
        {error && <p className="st-error mt-1 mb-0" role="alert">{error}</p>}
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
  const repliesId = `respuestas-${comment.id}`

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

  const count = Math.max(comment.replyCount, replies.length)

  return (
    <article className="fo-card" aria-label={`Comentario de ${comment.author?.username ?? 'usuario'}`}>
      <CommentItem comment={comment} isDark={isDark} currentUserId={currentUserId} currentUserRole={currentUserRole} onDelete={onDeleted}
        highlight={highlightId === comment.id} />
      {!comment.isDeleted && (
        <button type="button" onClick={toggleReplies} aria-expanded={expanded} aria-controls={expanded ? repliesId : undefined} className="fo-toggle">
          {loadingReplies ? 'Cargando…' : expanded ? 'Ocultar respuestas'
            : count === 0 ? 'Responder' : `${count} respuesta${count !== 1 ? 's' : ''}`}
        </button>
      )}

      {expanded && (
        <div id={repliesId} className="fo-replies">
          {acceptError && <p className="st-error m-0" role="alert">{acceptError}</p>}
          {replies.map(reply => {
            const isAccepted = reply.id === acceptedId
            const canMark = canAccept && !reply.isDeleted && reply.authorId !== comment.authorId
            return (
              <CommentItem key={reply.id} comment={reply} isDark={isDark} small accepted={isAccepted} highlight={reply.id === highlightId}
                currentUserId={currentUserId} currentUserRole={currentUserRole} onDelete={markDeleted}
                acceptControl={canMark ? (
                  <button type="button" onClick={() => setAccepted(isAccepted ? null : reply.id)} className="fo-act is-good">
                    {isAccepted ? 'Quitar aceptada' : '✓ Marcar como aceptada'}
                  </button>
                ) : null} />
            )
          })}

          {!currentUserId ? (
            <p className="st-muted m-0"><Link to="/login" className="au-link">Inicia sesión</Link> para responder.</p>
          ) : !canPost ? (
            <p className="st-note m-0" data-tone="warn">{blockedReason}</p>
          ) : (
            <form onSubmit={submitReply} className="grid gap-2">
              <div className="fo-reply-row">
                <input value={replyText} onChange={e => setReplyText(e.target.value)} placeholder="Escribe una respuesta… (menciona con @usuario)" maxLength={2000}
                  aria-label="Tu respuesta" className="st-input" />
                <button type="submit" disabled={submittingReply || !replyText.trim()} className="btn-neon st-btn-sm disabled:opacity-40">
                  {submittingReply ? 'Enviando…' : 'Responder'}
                </button>
              </div>
              {post.images && (
                <ImagePicker drafts={drafts} setDrafts={setDrafts} max={post.images.perComment} maxMb={post.images.maxMb} idPrefix={`r-${comment.id}`} />
              )}
            </form>
          )}
          {replyError && <p className="st-error m-0" role="alert">{replyError}</p>}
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

  return (
    <StudentShell>
      <div className="fo">
        <p className="st-kicker">Comunidad</p>
        <h1 className="st-h1">Foro</h1>
        <p className="st-lead">
          Pregunta, comparte recursos y ayuda a otros estudiantes. Etiqueta tu pregunta con el curso o el lab para que la encuentre quien ya pasó por ahí.
        </p>

        {/* Nuevo comentario */}
        <section className="st-panel fo-compose" aria-labelledby="nuevo-comentario">
          <h2 id="nuevo-comentario" className="fo-h2">Abre un hilo</h2>
          {!user ? (
            <p className="st-muted m-0">
              <Link to="/login" className="au-link">Inicia sesión</Link> para participar. ¿No tienes cuenta?{' '}
              <Link to="/register" className="au-link">Regístrate gratis</Link>.
            </p>
          ) : !canPost ? (
            <p className="st-note m-0" data-tone="warn" role="status">{blockedReason}</p>
          ) : (
            <form onSubmit={submitComment} className="grid gap-3">
              <textarea ref={textareaRef} value={newComment} onChange={e => setNewComment(e.target.value)}
                placeholder="¿En qué te quedaste? Cuenta qué intentaste… (menciona a alguien con @usuario)" rows={4} maxLength={2000} aria-label="Tu comentario"
                aria-describedby="nuevo-ayuda" className="st-input fo-textarea" />
              {post.images && (
                <ImagePicker drafts={drafts} setDrafts={setDrafts} max={post.images.perComment} maxMb={post.images.maxMb} idPrefix="nuevo" />
              )}
              <div className="fo-grid-2">
                <label className="st-field m-0">
                  <span className="st-label">Curso <span className="st-muted font-normal">(opcional)</span></span>
                  <select value={postCourse} onChange={e => { setPostCourse(e.target.value); setPostLab('') }} className="st-input">
                    <option value="">Sin curso: tema general</option>
                    {tags.map(t => <option key={t.slug} value={t.slug}>{t.title}</option>)}
                  </select>
                </label>
                <label className="st-field m-0">
                  <span className="st-label">Laboratorio <span className="st-muted font-normal">(opcional)</span></span>
                  <select value={postLab} onChange={e => setPostLab(e.target.value)} disabled={!postCourseTags} className="st-input disabled:opacity-50">
                    <option value="">{postCourseTags ? 'Todo el curso' : 'Elige primero un curso'}</option>
                    {postCourseTags?.labs.map(l => <option key={l.slug} value={l.slug}>{l.title}</option>)}
                  </select>
                </label>
              </div>
              <div className="fo-compose-foot">
                <p id="nuevo-ayuda" className="st-hint m-0">
                  {newComment.length}/2000 · Markdown: **negrita**, `código`, bloques con ``` y ||spoiler|| para no regalar respuestas
                  {limits && ` · te quedan ${Math.max(0, limits.perDay - limits.usedToday)} publicaciones hoy`}
                </p>
                <button type="submit" disabled={submitting || !newComment.trim()} className="btn-neon st-btn-sm disabled:opacity-40">
                  {submitting ? 'Publicando…' : 'Publicar'}
                </button>
              </div>
              {submitError && <p className="st-error m-0" role="alert">{submitError}</p>}
            </form>
          )}
        </section>

        {/* Filtros */}
        <section aria-label="Filtrar el foro" className="fo-filters">
          <label className="st-field m-0">
            <span className="st-label">Curso</span>
            <select value={curso} onChange={e => setFilter({ curso: e.target.value })} className="st-input">
              <option value="">Todos</option>
              {tags.map(t => <option key={t.slug} value={t.slug}>{t.title}</option>)}
            </select>
          </label>
          <label className="st-field m-0">
            <span className="st-label">Laboratorio</span>
            <select value={lab} onChange={e => setFilter({ lab: e.target.value })} disabled={!filterCourse} className="st-input disabled:opacity-50">
              <option value="">Todos</option>
              {filterCourse?.labs.map(l => <option key={l.slug} value={l.slug}>{l.title}</option>)}
            </select>
          </label>
          <label className="st-field m-0">
            <span className="st-label">Orden</span>
            <select value={orden} onChange={e => setFilter({ orden: e.target.value })} className="st-input">
              <option value="">Más recientes</option>
              <option value="utiles">Más útiles</option>
            </select>
          </label>
          <form role="search" className="fo-search" onSubmit={e => { e.preventDefault(); setFilter({ q: search.trim() }) }}>
            <label className="st-field m-0 flex-1 min-w-0">
              <span className="st-label">Buscar</span>
              <input type="search" value={search} onChange={e => setSearch(e.target.value)} maxLength={80} placeholder="p. ej. sqlmap, JWT, nmap" className="st-input" />
            </label>
            <button type="submit" className="btn-neon st-btn-sm">Buscar</button>
          </form>
        </section>
        {(curso || lab || q) && (
          <p className="fo-filter-note" role="status">
            {data ? `${data.total} ${data.total === 1 ? 'hilo' : 'hilos'}` : 'Buscando…'}
            {curso && ` en ${filterCourse?.title ?? curso}`}{lab && ` › ${filterCourse?.labs.find(l => l.slug === lab)?.title ?? lab}`}
            {q && ` con "${q}"`}
            {' · '}
            <button type="button" className="st-text-btn" onClick={() => { setSearch(''); setParams(new URLSearchParams(), { replace: true }) }}>
              Quitar filtros
            </button>
          </p>
        )}

        {/* Lista */}
        {loading && (
          <div className="fo-list" aria-hidden="true">
            {[1, 2, 3].map(i => <div key={i} className="fo-skel" />)}
          </div>
        )}

        {error && <p className="st-note" data-tone="bad" role="alert">{error}</p>}

        {!loading && !error && thread && (
          <div className="fo-list">
            <p className="st-muted m-0">Estás viendo un hilo · <Link to="/forum" className="au-link">Ver todo el foro</Link></p>
            <CommentCard key={thread.id} comment={thread} isDark={isDark} currentUserId={user?.id ?? null} currentUserRole={user?.role ?? null}
              post={post} onDeleted={() => setThread(t => t && { ...t, isDeleted: true, content: '[comentario eliminado]', author: null, authorId: null })}
              startExpanded highlightId={marca || null} />
          </div>
        )}

        {!loading && !error && data && (
          <div className="fo-list">
            {data.comments.length === 0 ? (
              <div className="st-panel text-center">
                <p className="font-semibold text-[1.1rem] m-0 mb-1">{curso || lab || q ? 'No hay hilos con ese filtro' : 'Todavía no hay hilos'}</p>
                <p className="st-muted m-0">{curso || lab ? 'Abre el primero: tu pregunta queda etiquetada con este curso.' : 'Abre el primero con tu duda o un recurso que te sirvió.'}</p>
              </div>
            ) : (
              data.comments.map(comment => (
                <CommentCard key={comment.id} comment={comment} isDark={isDark}
                  currentUserId={user?.id ?? null} currentUserRole={user?.role ?? null}
                  post={post} onDeleted={handleDeleted} />
              ))
            )}

            {data.page < data.totalPages && (
              <button type="button" onClick={loadMore} disabled={loadingMore} className="fo-more">
                {loadingMore ? 'Cargando…' : 'Cargar más hilos'}
              </button>
            )}
          </div>
        )}
      </div>
    </StudentShell>
  )
}
