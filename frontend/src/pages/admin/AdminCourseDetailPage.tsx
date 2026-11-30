import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { adminApi, slugify, type AdminCourse, type AdminModule } from '../../lib/adminApi'
import AdminShell from './AdminShell'
import { AdminInput, AdminTextarea, AdminSelect, ErrorBanner } from './AdminFormControls'
import ConfirmDeleteModal from './ConfirmDeleteModal'
import { DangerZone, InsetForm, Loading, PageTitle, PublishTag, RowLink, RowList, SectionTitle } from './content/ui'
import { DIFFICULTIES, plural } from './content/labels'
import { StatusMessage } from './moderation/ui'
import { useStatusMessage } from './moderation/useStatusMessage'

/** Un curso: sus datos, publicarlo, sus módulos y borrarlo. */
export default function AdminCourseDetailPage() {
  const { courseSlug } = useParams<{ courseSlug: string }>()
  const navigate = useNavigate()
  const [course, setCourse] = useState<AdminCourse | null>(null)
  const [modules, setModules] = useState<AdminModule[]>([])
  const [error, setError] = useState('')
  const [showModuleForm, setShowModuleForm] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [status, showStatus] = useStatusMessage()

  useEffect(() => {
    if (!courseSlug) return
    let alive = true
    Promise.all([adminApi.getCourse(courseSlug), adminApi.listModules(courseSlug)])
      .then(([c, m]) => { if (alive) { setCourse(c); setModules(m) } })
      .catch(e => { if (alive) setError((e as Error).message) })
    return () => { alive = false }
  }, [courseSlug])

  const crumbs = [{ label: 'Panel', to: '/admin' }, { label: 'Cursos', to: '/admin/courses' }, ...(course ? [{ label: course.title }] : [])]
  if (error) return <AdminShell crumbs={crumbs}><div className="mt-6"><ErrorBanner message={error} /></div></AdminShell>
  if (!course) return <AdminShell crumbs={crumbs}><Loading /></AdminShell>

  return (
    <AdminShell crumbs={crumbs}>
      <PageTitle
        title={course.title}
        tag={<PublishTag published={course.isPublished} />}
        meta={<>{DIFFICULTIES.find(d => d.value === course.difficulty)?.label} · {plural(course.moduleCount, 'módulo', 'módulos')} · {plural(course.labCount, 'lab', 'labs')} · <span className="font-mono">/{course.slug}</span></>}
      />

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] gap-12 mt-10 items-start">
        <EditCourseForm course={course} onUpdated={(c, msg) => { setCourse(c); showStatus(msg) }} />

        <section aria-labelledby="modulos">
          <SectionTitle id="modulos" action={
            <button type="button" className="adm-btn-line" aria-expanded={showModuleForm} onClick={() => setShowModuleForm(s => !s)}>{showModuleForm ? 'Cerrar' : 'Nuevo módulo'}</button>
          }>Módulos</SectionTitle>
          {showModuleForm && (
            <NewModuleForm courseId={course.id} nextPosition={modules.length + 1}
              onCreated={m => { setModules(prev => [...prev, m].sort((a, b) => a.position - b.position)); setShowModuleForm(false); showStatus('Módulo creado.') }} />
          )}
          {modules.length === 0 && !showModuleForm && (
            <p className="mt-4" style={{ color: 'var(--adm-muted)' }}>Este curso todavía no tiene módulos.</p>
          )}
          {modules.length > 0 && (
            <RowList label="Módulos del curso">
              {modules.map(m => (
                <RowLink key={m.id} to={`/admin/courses/${courseSlug}/${m.slug}`} title={`${m.position}. ${m.title}`} meta={<span className="font-mono">/{m.slug}</span>} />
              ))}
            </RowList>
          )}
        </section>
      </div>

      <DangerZone id="borrar-curso" title="Borrar el curso" action={<button type="button" className="adm-btn-bad" onClick={() => setDeleteOpen(true)}>Borrar curso…</button>}>
        Borra {plural(course.moduleCount, 'módulo', 'módulos')} y {plural(course.labCount, 'laboratorio', 'laboratorios')}, con las inscripciones y el progreso de quienes lo estudian.
      </DangerZone>

      <ConfirmDeleteModal
        open={deleteOpen}
        title={`el curso "${course.title}"`}
        warningDetail={`Esto borrará ${plural(course.moduleCount, 'módulo', 'módulos')} y ${plural(course.labCount, 'laboratorio', 'laboratorios')}, junto con las inscripciones y el progreso de los estudiantes en este curso.`}
        requireTypedSlug={course.slug}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={async () => { await adminApi.deleteCourse(course.id); navigate('/admin/courses') }}
      />
      <StatusMessage message={status} />
    </AdminShell>
  )
}

function EditCourseForm({ course, onUpdated }: { course: AdminCourse; onUpdated: (c: AdminCourse, message: string) => void }) {
  const [title, setTitle] = useState(course.title)
  const [slug, setSlug] = useState(course.slug)
  const [description, setDescription] = useState(course.description ?? '')
  const [difficulty, setDifficulty] = useState(course.difficulty)
  const [standardReference, setStandardReference] = useState(course.standardReference ?? '')
  const [saving, setSaving] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [error, setError] = useState('')

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true); setError('')
    try {
      const updated = await adminApi.updateCourse(course.id, { title, slug, description, difficulty, standardReference })
      onUpdated({ ...course, ...updated }, 'Cambios guardados.')
    } catch (err) { setError((err as Error).message) } finally { setSaving(false) }
  }

  const togglePublish = async () => {
    setPublishing(true); setError('')
    try {
      const updated = await adminApi.updateCourse(course.id, { isPublished: !course.isPublished })
      onUpdated({ ...course, ...updated }, course.isPublished ? 'Curso despublicado: ya no se ve en la página.' : 'Curso publicado.')
    } catch (err) { setError((err as Error).message) } finally { setPublishing(false) }
  }

  return (
    <section aria-labelledby="datos-curso">
      <SectionTitle id="datos-curso">Datos del curso</SectionTitle>
      <form onSubmit={handleSave} className="space-y-4 mt-4">
        <AdminInput label="Título" value={title} onChange={setTitle} />
        <AdminInput label="Slug" hint="La dirección del curso. Si la cambias, los enlaces viejos dejan de funcionar." value={slug} onChange={setSlug} />
        <AdminTextarea label="Descripción" value={description} onChange={setDescription} rows={3} />
        <AdminSelect label="Dificultad" value={difficulty} onChange={v => setDifficulty(v as AdminCourse['difficulty'])} options={DIFFICULTIES} />
        <AdminInput label="Estándar de referencia" value={standardReference} onChange={setStandardReference} placeholder="OWASP Top 10:2025 · A01"
          hint="Se muestra en la tarjeta y la página del curso. Déjalo vacío si el curso no sigue un estándar." />
        {error && <ErrorBanner message={error} />}
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button type="submit" disabled={saving} className="adm-button">{saving ? 'Guardando…' : 'Guardar cambios'}</button>
          <button type="button" disabled={publishing} onClick={togglePublish} className="adm-btn-line">
            {publishing ? 'Un momento…' : course.isPublished ? 'Despublicar' : 'Publicar'}
          </button>
        </div>
      </form>
    </section>
  )
}

function NewModuleForm({ courseId, nextPosition, onCreated }: { courseId: string; nextPosition: number; onCreated: (m: AdminModule) => void }) {
  const [title, setTitle] = useState('')
  const [slug, setSlug] = useState('')
  const [slugTouched, setSlugTouched] = useState(false)
  const [description, setDescription] = useState('')
  const [position, setPosition] = useState(String(nextPosition))
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(''); setLoading(true)
    try {
      const created = await adminApi.createModule(courseId, { slug, title, description: description || undefined, position: Number(position) })
      onCreated(created)
    } catch (err) { setError((err as Error).message) } finally { setLoading(false) }
  }

  return (
    <InsetForm label="Nuevo módulo" onSubmit={handleSubmit}>
      <AdminInput label="Título" value={title} onChange={v => { setTitle(v); if (!slugTouched) setSlug(slugify(v)) }} placeholder="Reconocimiento y escaneo" />
      <AdminInput label="Slug" value={slug} onChange={v => { setSlug(v); setSlugTouched(true) }} />
      <AdminTextarea label="Descripción" value={description} onChange={setDescription} rows={2} />
      <AdminInput label="Posición" type="number" value={position} onChange={setPosition} />
      {error && <ErrorBanner message={error} />}
      <button type="submit" disabled={loading || !title.trim() || !slug.trim()} className="adm-button">{loading ? 'Creando…' : 'Crear módulo'}</button>
    </InsetForm>
  )
}
