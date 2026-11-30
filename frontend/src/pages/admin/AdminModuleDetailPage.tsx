import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { adminApi, type AdminCourse, type AdminModule, type AdminLabSummary } from '../../lib/adminApi'
import AdminShell from './AdminShell'
import { AdminInput, AdminTextarea, ErrorBanner } from './AdminFormControls'
import ConfirmDeleteModal from './ConfirmDeleteModal'
import { DangerZone, Loading, PageTitle, PublishTag, RowLink, RowList, SectionTitle } from './content/ui'
import { plural } from './content/labels'
import { StatusMessage } from './moderation/ui'
import { useStatusMessage } from './moderation/useStatusMessage'

/** Un módulo: sus datos, sus laboratorios y borrarlo. */
export default function AdminModuleDetailPage() {
  const { courseSlug, moduleSlug } = useParams<{ courseSlug: string; moduleSlug: string }>()
  const navigate = useNavigate()
  const [course, setCourse] = useState<AdminCourse | null>(null)
  const [module, setModule] = useState<AdminModule | null>(null)
  const [labs, setLabs] = useState<AdminLabSummary[]>([])
  const [error, setError] = useState('')
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [status, showStatus] = useStatusMessage()

  useEffect(() => {
    if (!courseSlug || !moduleSlug) return
    let alive = true
    Promise.all([adminApi.getCourse(courseSlug), adminApi.listModules(courseSlug), adminApi.listLabs(courseSlug, moduleSlug)])
      .then(([c, modules, labList]) => {
        if (!alive) return
        const found = modules.find(m => m.slug === moduleSlug)
        if (!found) throw new Error('Módulo no encontrado.')
        setCourse(c); setLabs(labList); setModule(found)
      })
      .catch(e => { if (alive) setError((e as Error).message) })
    return () => { alive = false }
  }, [courseSlug, moduleSlug])

  const crumbs = [
    { label: 'Panel', to: '/admin' }, { label: 'Cursos', to: '/admin/courses' },
    ...(course ? [{ label: course.title, to: `/admin/courses/${courseSlug}` }] : []),
    ...(module ? [{ label: module.title }] : []),
  ]
  if (error) return <AdminShell crumbs={crumbs}><div className="mt-6"><ErrorBanner message={error} /></div></AdminShell>
  if (!course || !module) return <AdminShell crumbs={crumbs}><Loading /></AdminShell>

  const published = labs.filter(l => l.isPublished).length

  return (
    <AdminShell crumbs={crumbs}>
      <PageTitle
        title={`${module.position}. ${module.title}`}
        meta={<>Módulo de <Link to={`/admin/courses/${courseSlug}`} className="adm-link">{course.title}</Link> · {plural(labs.length, 'laboratorio', 'laboratorios')} ({published} publicados) · <span className="font-mono">/{module.slug}</span></>}
      />

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] gap-12 mt-10 items-start">
        <EditModuleForm module={module} onUpdated={m => { setModule(m); showStatus('Cambios guardados.') }} />

        <section aria-labelledby="labs">
          <SectionTitle id="labs" action={
            <Link to={`/admin/courses/${courseSlug}/${moduleSlug}/new`} className="adm-btn-line no-underline">Nuevo lab</Link>
          }>Laboratorios</SectionTitle>
          {labs.length === 0 ? (
            <p className="mt-4" style={{ color: 'var(--adm-muted)' }}>Este módulo todavía no tiene laboratorios.</p>
          ) : (
            <RowList label="Laboratorios del módulo">
              {labs.map(lab => (
                <RowLink key={lab.id} to={`/admin/courses/${courseSlug}/${moduleSlug}/${lab.slug}`} title={`${lab.position}. ${lab.title}`}
                  tag={<PublishTag published={lab.isPublished} />} meta={<>{lab.estimatedMinutes} min · {lab.points} puntos · <span className="font-mono">/{lab.slug}</span></>} />
              ))}
            </RowList>
          )}
        </section>
      </div>

      <DangerZone id="borrar-modulo" title="Borrar el módulo" action={<button type="button" className="adm-btn-bad" onClick={() => setDeleteOpen(true)}>Borrar módulo…</button>}>
        Borra {plural(labs.length, 'laboratorio', 'laboratorios')} de este módulo, con sus preguntas y el progreso de quienes los hicieron.
      </DangerZone>

      <ConfirmDeleteModal
        open={deleteOpen}
        title={`el módulo "${module.title}"`}
        warningDetail={`Esto borrará ${plural(labs.length, 'laboratorio', 'laboratorios')} de este módulo, junto con sus preguntas y el progreso de los estudiantes.`}
        requireTypedSlug={module.slug}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={async () => { await adminApi.deleteModule(module.id); navigate(`/admin/courses/${courseSlug}`) }}
      />
      <StatusMessage message={status} />
    </AdminShell>
  )
}

function EditModuleForm({ module, onUpdated }: { module: AdminModule; onUpdated: (m: AdminModule) => void }) {
  const [title, setTitle] = useState(module.title)
  const [slug, setSlug] = useState(module.slug)
  const [description, setDescription] = useState(module.description ?? '')
  const [position, setPosition] = useState(String(module.position))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true); setError('')
    try {
      const updated = await adminApi.updateModule(module.id, { title, slug, description, position: Number(position) })
      onUpdated({ ...module, ...updated })
    } catch (err) { setError((err as Error).message) } finally { setSaving(false) }
  }

  return (
    <section aria-labelledby="datos-modulo">
      <SectionTitle id="datos-modulo">Datos del módulo</SectionTitle>
      <form onSubmit={handleSave} className="space-y-4 mt-4">
        <AdminInput label="Título" value={title} onChange={setTitle} />
        <AdminInput label="Slug" value={slug} onChange={setSlug} />
        <AdminTextarea label="Descripción" value={description} onChange={setDescription} rows={3} />
        <AdminInput label="Posición" type="number" value={position} onChange={setPosition} hint="El orden del módulo dentro del curso." />
        {error && <ErrorBanner message={error} />}
        <button type="submit" disabled={saving} className="adm-button">{saving ? 'Guardando…' : 'Guardar cambios'}</button>
      </form>
    </section>
  )
}
