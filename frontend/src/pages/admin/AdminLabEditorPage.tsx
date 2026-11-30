import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { adminApi, slugify, type AdminCourse, type AdminModule, type AdminLabSummary, type AdminLabDetail, type AdminQuestion } from '../../lib/adminApi'
import AdminShell from './AdminShell'
import { AdminInput, AdminTextarea, ErrorBanner } from './AdminFormControls'
import ConfirmDeleteModal from './ConfirmDeleteModal'
import QuestionEditor from './QuestionEditor'
import { DangerZone, Loading, PageTitle, PublishTag, SectionTitle } from './content/ui'
import { StateTag, StatusMessage } from './moderation/ui'
import { useStatusMessage } from './moderation/useStatusMessage'

// Debe coincidir con Laboratory.MIN_QUIZ_QUESTIONS / MAX_QUIZ_QUESTIONS del backend.
const MIN_QUIZ_QUESTIONS = 5
const MAX_QUIZ_QUESTIONS = 20

/** Casillas a mostrar: todas las preguntas existentes, los huecos hasta llegar a 5,
 * y una casilla vacía extra para agregar la siguiente (hasta 20). */
function quizSlots(questions: { questionOrder: number }[]): number[] {
  const highest = questions.reduce((max, q) => Math.max(max, q.questionOrder), 0)
  const total = Math.min(MAX_QUIZ_QUESTIONS, Math.max(MIN_QUIZ_QUESTIONS, highest + 1))
  return Array.from({ length: total }, (_, i) => i + 1)
}

/** Crear o editar un laboratorio: contenido, tiempo, puntos, preguntas del quiz y actividades. */
export default function AdminLabEditorPage() {
  const { courseSlug, moduleSlug, labSlug } = useParams<{ courseSlug: string; moduleSlug: string; labSlug: string }>()
  const navigate = useNavigate()
  const isNew = labSlug === 'new'
  const [course, setCourse] = useState<AdminCourse | null>(null)
  const [module, setModule] = useState<AdminModule | null>(null)
  const [labs, setLabs] = useState<AdminLabSummary[]>([])
  const [lab, setLab] = useState<AdminLabDetail | null>(null)
  const [error, setError] = useState('')
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [status, showStatus] = useStatusMessage()

  useEffect(() => {
    if (!courseSlug || !moduleSlug || !labSlug) return
    let alive = true
    Promise.all([adminApi.getCourse(courseSlug), adminApi.listModules(courseSlug), adminApi.listLabs(courseSlug, moduleSlug)])
      .then(async ([c, modules, labList]) => {
        const foundModule = modules.find(m => m.slug === moduleSlug)
        if (!foundModule) throw new Error('Módulo no encontrado.')
        let detail: AdminLabDetail | null = null
        if (!isNew) {
          const summary = labList.find(l => l.slug === labSlug)
          if (!summary) throw new Error('Laboratorio no encontrado.')
          detail = await adminApi.getLabDetail(summary.id)
        }
        if (!alive) return
        setCourse(c); setLabs(labList); setModule(foundModule); setLab(detail)
      })
      .catch(e => { if (alive) setError((e as Error).message) })
    return () => { alive = false }
  }, [courseSlug, moduleSlug, labSlug, isNew])

  const moduleUrl = `/admin/courses/${courseSlug}/${moduleSlug}`
  const crumbs = [
    { label: 'Panel', to: '/admin' }, { label: 'Cursos', to: '/admin/courses' },
    ...(course ? [{ label: course.title, to: `/admin/courses/${courseSlug}` }] : []),
    ...(module ? [{ label: module.title, to: moduleUrl }] : []),
    ...(isNew ? [{ label: 'Nuevo laboratorio' }] : lab ? [{ label: lab.title }] : []),
  ]
  if (error) return <AdminShell crumbs={crumbs}><div className="mt-6"><ErrorBanner message={error} /></div></AdminShell>
  if (!course || !module || (!isNew && !lab)) return <AdminShell crumbs={crumbs}><Loading /></AdminShell>

  if (isNew) {
    return (
      <AdminShell crumbs={crumbs}>
        <PageTitle title="Nuevo laboratorio" meta={<>En el módulo <Link to={moduleUrl} className="adm-link">{module.title}</Link></>} />
        <div className="max-w-2xl mt-8">
          <NewLabForm moduleId={module.id} nextPosition={labs.length + 1}
            onCreated={created => navigate(`${moduleUrl}/${created.slug}`, { replace: true })} />
        </div>
      </AdminShell>
    )
  }

  const current = lab!
  const count = current.questions.length
  const missing = Math.max(0, MIN_QUIZ_QUESTIONS - count)

  return (
    <AdminShell crumbs={crumbs}>
      <PageTitle
        title={current.title}
        tag={<PublishTag published={current.isPublished} />}
        meta={<>Lab {current.position} de <Link to={moduleUrl} className="adm-link">{module.title}</Link> · {current.estimatedMinutes} min · {current.points} puntos · <span className="font-mono">/{current.slug}</span></>}
      />

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] gap-12 mt-10 items-start">
        {/* En pantallas anchas los datos del lab quedan a la vista mientras se recorren las preguntas */}
        <div className="xl:sticky xl:top-28">
          <EditLabForm lab={current} onUpdated={(patch, msg) => { setLab(prev => prev ? { ...prev, ...patch } : prev); showStatus(msg) }} />
        </div>

        <section aria-labelledby="preguntas">
          <SectionTitle id="preguntas" action={missing > 0
            ? <StateTag tone="watch">{missing === 1 ? 'Falta 1 para publicar' : `Faltan ${missing} para publicar`}</StateTag>
            : <StateTag tone="good">Mínimo cumplido</StateTag>}>
            Preguntas del quiz
          </SectionTitle>
          <p className="mt-1 mb-4" style={{ color: 'var(--adm-muted)' }}>
            {count === 1 ? '1 pregunta' : `${count} preguntas`} · mínimo {MIN_QUIZ_QUESTIONS}, máximo {MAX_QUIZ_QUESTIONS}. Cada una puede ser de opción múltiple o una actividad práctica.
          </p>
          <ol className="list-none p-0 m-0 space-y-3">
            {quizSlots(current.questions).map(order => {
              const question = current.questions.find(q => q.questionOrder === order) ?? null
              return (
                <li key={order}>
                  <QuestionEditor
                    order={order}
                    labId={current.id}
                    question={question}
                    onSaved={(q: AdminQuestion) => setLab(prev => prev ? { ...prev, questions: [...prev.questions.filter(x => x.questionOrder !== order), q] } : prev)}
                    onDeleted={() => { setLab(prev => prev ? { ...prev, questions: prev.questions.filter(x => x.questionOrder !== order) } : prev); showStatus(`Pregunta ${order} borrada.`) }}
                    onStatus={showStatus}
                  />
                </li>
              )
            })}
          </ol>
        </section>
      </div>

      <DangerZone id="borrar-lab" title="Borrar el laboratorio" action={<button type="button" className="adm-btn-bad" onClick={() => setDeleteOpen(true)}>Borrar laboratorio…</button>}>
        Borra sus preguntas, sus actividades y el progreso de quienes lo hicieron.
      </DangerZone>

      <ConfirmDeleteModal
        open={deleteOpen}
        title={`el laboratorio "${current.title}"`}
        warningDetail="Esto borrará sus preguntas y el progreso de los estudiantes en este laboratorio."
        requireTypedSlug={current.slug}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={async () => { await adminApi.deleteLab(current.id); navigate(moduleUrl) }}
      />
      <StatusMessage message={status} />
    </AdminShell>
  )
}

const CONTENT_HINT = 'Admite Markdown: encabezados, bloques de código con ```bash, listas y negrita.'

function NewLabForm({ moduleId, nextPosition, onCreated }: { moduleId: string; nextPosition: number; onCreated: (lab: { slug: string }) => void }) {
  const [title, setTitle] = useState('')
  const [slug, setSlug] = useState('')
  const [slugTouched, setSlugTouched] = useState(false)
  const [contentMarkdown, setContentMarkdown] = useState('')
  const [position, setPosition] = useState(String(nextPosition))
  const [estimatedMinutes, setEstimatedMinutes] = useState('10')
  const [points, setPoints] = useState('0')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(''); setLoading(true)
    try {
      const created = await adminApi.createLab(moduleId, {
        slug, title, contentMarkdown, position: Number(position), estimatedMinutes: Number(estimatedMinutes), points: Number(points),
      })
      onCreated(created)
    } catch (err) { setError((err as Error).message) } finally { setLoading(false) }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <AdminInput label="Título" value={title} onChange={v => { setTitle(v); if (!slugTouched) setSlug(slugify(v)) }} placeholder="Escaneo de puertos con Nmap" />
      <AdminInput label="Slug" value={slug} onChange={v => { setSlug(v); setSlugTouched(true) }} />
      <AdminTextarea label="Contenido" hint={CONTENT_HINT} value={contentMarkdown} onChange={setContentMarkdown} rows={12} mono />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <AdminInput label="Posición" type="number" value={position} onChange={setPosition} />
        <AdminInput label="Minutos" type="number" value={estimatedMinutes} onChange={setEstimatedMinutes} />
        <AdminInput label="Puntos" type="number" value={points} onChange={setPoints} />
      </div>
      {error && <ErrorBanner message={error} />}
      <p className="m-0" style={{ color: 'var(--adm-muted)' }}>Se crea como borrador. Después le agregas las preguntas (mínimo 5) y lo publicas.</p>
      <button type="submit" disabled={loading || !title.trim() || !slug.trim()} className="adm-button">{loading ? 'Creando…' : 'Crear laboratorio'}</button>
    </form>
  )
}

function EditLabForm({ lab, onUpdated }: { lab: AdminLabDetail; onUpdated: (patch: Partial<AdminLabDetail>, message: string) => void }) {
  const [title, setTitle] = useState(lab.title)
  const [slug, setSlug] = useState(lab.slug)
  const [contentMarkdown, setContentMarkdown] = useState(lab.contentMarkdown)
  const [position, setPosition] = useState(String(lab.position))
  const [estimatedMinutes, setEstimatedMinutes] = useState(String(lab.estimatedMinutes))
  const [points, setPoints] = useState(String(lab.points))
  const [estimating, setEstimating] = useState(false)
  const [saving, setSaving] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [error, setError] = useState('')

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true); setError('')
    try {
      const updated = await adminApi.updateLab(lab.id, {
        title, slug, contentMarkdown, position: Number(position), estimatedMinutes: Number(estimatedMinutes), points: Number(points),
      })
      onUpdated(updated, updated.isPublished === false && lab.isPublished ? 'Guardado. El lab quedó en borrador porque le falta algo para publicarse.' : 'Cambios guardados.')
    } catch (err) { setError((err as Error).message) } finally { setSaving(false) }
  }

  const togglePublish = async () => {
    setPublishing(true); setError('')
    try {
      const updated = await adminApi.updateLab(lab.id, { isPublished: !lab.isPublished })
      onUpdated(updated, lab.isPublished ? 'Lab despublicado.' : 'Lab publicado.')
    } catch (err) { setError((err as Error).message) } finally { setPublishing(false) }
  }

  const estimate = async () => {
    setEstimating(true); setError('')
    try {
      const { estimatedMinutes: suggested } = await adminApi.getLabEstimatedMinutes(lab.id)
      setEstimatedMinutes(String(suggested))
    } catch (err) { setError((err as Error).message) } finally { setEstimating(false) }
  }

  return (
    <section aria-labelledby="datos-lab">
      <SectionTitle id="datos-lab">Datos del laboratorio</SectionTitle>
      <form onSubmit={handleSave} className="space-y-4 mt-4">
        <AdminInput label="Título" value={title} onChange={setTitle} />
        <AdminInput label="Slug" value={slug} onChange={setSlug} />
        <AdminTextarea label="Contenido" hint={CONTENT_HINT} value={contentMarkdown} onChange={setContentMarkdown} rows={14} mono />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <AdminInput label="Posición" type="number" value={position} onChange={setPosition} />
          <AdminInput label="Minutos" type="number" value={estimatedMinutes} onChange={setEstimatedMinutes} />
          <AdminInput label="Puntos" type="number" value={points} onChange={setPoints} />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" disabled={estimating} onClick={estimate} className="adm-btn-line">{estimating ? 'Calculando…' : 'Calcular minutos'}</button>
          <p className="m-0 text-[0.85rem] flex-1 min-w-[14rem]" style={{ color: 'var(--adm-muted)' }}>
            Con el contenido guardado y las preguntas actuales: lectura + 0,75 min por pregunta + 3 min por actividad. Luego guarda.
          </p>
        </div>
        {error && <ErrorBanner message={error} />}
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button type="submit" disabled={saving} className="adm-button">{saving ? 'Guardando…' : 'Guardar cambios'}</button>
          <button type="button" disabled={publishing} onClick={togglePublish} className="adm-btn-line">
            {publishing ? 'Un momento…' : lab.isPublished ? 'Despublicar' : 'Publicar'}
          </button>
        </div>
      </form>
    </section>
  )
}
