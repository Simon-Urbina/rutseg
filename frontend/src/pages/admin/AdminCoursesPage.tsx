import { useEffect, useId, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { adminApi, slugify, type AdminCourse } from '../../lib/adminApi'
import AdminShell from './AdminShell'
import { AdminInput, AdminTextarea, AdminSelect, ErrorBanner } from './AdminFormControls'
import { InsetForm, Loading, PageTitle, Pager, PublishTag, RowLink, RowList } from './content/ui'
import { DIFFICULTIES, plural } from './content/labels'

const PAGE_SIZE = 12
type StatusFilter = 'todos' | 'publicados' | 'borradores'
const STATUS: { value: StatusFilter; label: string }[] = [
  { value: 'todos', label: 'Todos' }, { value: 'publicados', label: 'Publicados' }, { value: 'borradores', label: 'Borradores' },
]

/** Cursos (§6, paso 3): buscar, filtrar por estado y dificultad, y crear uno nuevo. */
export default function AdminCoursesPage() {
  const navigate = useNavigate()
  const [courses, setCourses] = useState<AdminCourse[] | null>(null)
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<StatusFilter>('todos')
  const [difficulty, setDifficulty] = useState<string | null>(null)
  const [page, setPage] = useState(1)
  const searchId = useId()

  useEffect(() => {
    let alive = true
    adminApi.listCourses().then(c => { if (alive) setCourses(c) }).catch(e => { if (alive) setError((e as Error).message) })
    return () => { alive = false }
  }, [])

  const q = query.toLowerCase().trim()
  const filtered = (courses ?? [])
    .filter(c => !q || c.title.toLowerCase().includes(q) || (c.description ?? '').toLowerCase().includes(q) || c.slug.includes(q))
    .filter(c => status === 'todos' || (status === 'publicados') === c.isPublished)
    .filter(c => !difficulty || c.difficulty === difficulty)
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const shown = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const published = courses?.filter(c => c.isPublished).length ?? 0
  const labs = courses?.reduce((n, c) => n + c.labCount, 0) ?? 0
  const resetPage = <T,>(set: (v: T) => void) => (v: T) => { set(v); setPage(1) }

  return (
    <AdminShell crumbs={[{ label: 'Panel', to: '/admin' }, { label: 'Cursos' }]}>
      <PageTitle
        title="Cursos"
        meta={courses ? `${plural(courses.length, 'curso', 'cursos')} · ${published} publicados · ${plural(labs, 'lab', 'labs')}` : undefined}
        action={<button type="button" className="adm-button" aria-expanded={showForm} onClick={() => setShowForm(s => !s)}>{showForm ? 'Cerrar' : 'Nuevo curso'}</button>}
      />

      {showForm && (
        <NewCourseForm onCreated={course => { setCourses(prev => [course, ...(prev ?? [])]); setShowForm(false); navigate(`/admin/courses/${course.slug}`) }} />
      )}

      {error && <div className="mt-6"><ErrorBanner message={error} /></div>}
      {!courses && !error && <Loading />}

      {courses && courses.length === 0 && (
        <p className="mt-8" style={{ color: 'var(--adm-muted)' }}>Aún no hay cursos. Crea el primero con "Nuevo curso".</p>
      )}

      {courses && courses.length > 0 && (
        <>
          <div role="search" className="mt-8">
            <label htmlFor={searchId} className="sr-only">Buscar cursos</label>
            <input id={searchId} type="search" className="adm-input !mt-0" value={query} placeholder="Buscar por nombre, tema o slug…"
              onChange={e => resetPage(setQuery)(e.target.value)} />
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-3 mt-3">
            <div role="group" aria-label="Estado" className="flex flex-wrap gap-2">
              {STATUS.map(s => <button key={s.value} type="button" className="adm-chip" aria-pressed={status === s.value} onClick={() => resetPage(setStatus)(s.value)}>{s.label}</button>)}
            </div>
            <div role="group" aria-label="Dificultad" className="flex flex-wrap gap-2">
              {DIFFICULTIES.map(d => (
                <button key={d.value} type="button" className="adm-chip" aria-pressed={difficulty === d.value}
                  onClick={() => resetPage(setDifficulty)(difficulty === d.value ? null : d.value)}>{d.label}</button>
              ))}
            </div>
          </div>

          {filtered.length === 0 ? (
            <p className="mt-6" style={{ color: 'var(--adm-muted)' }}>Ningún curso coincide con la búsqueda o los filtros.</p>
          ) : (
            <RowList label="Cursos">
              {shown.map(c => (
                <RowLink key={c.id} to={`/admin/courses/${c.slug}`} title={c.title} tag={<PublishTag published={c.isPublished} />}
                  meta={<>{DIFFICULTIES.find(d => d.value === c.difficulty)?.label} · {plural(c.moduleCount, 'módulo', 'módulos')} · {plural(c.labCount, 'lab', 'labs')} · <span className="font-mono">/{c.slug}</span></>} />
              ))}
            </RowList>
          )}
          <Pager page={safePage} totalPages={totalPages} total={filtered.length} noun="cursos" onPage={setPage} />
        </>
      )}
    </AdminShell>
  )
}

function NewCourseForm({ onCreated }: { onCreated: (c: AdminCourse) => void }) {
  const [title, setTitle] = useState('')
  const [slug, setSlug] = useState('')
  const [slugTouched, setSlugTouched] = useState(false)
  const [description, setDescription] = useState('')
  const [difficulty, setDifficulty] = useState('principiante')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const course = await adminApi.createCourse({ slug, title, description: description || undefined, difficulty: difficulty as AdminCourse['difficulty'] })
      onCreated({ ...course, moduleCount: 0, labCount: 0, totalPoints: 0 })
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <InsetForm label="Nuevo curso" onSubmit={handleSubmit}>
      <h2 className="adm-display text-[1.15rem] font-extrabold m-0" style={{ color: 'var(--adm-text)' }}>Nuevo curso</h2>
      <AdminInput label="Título" value={title} onChange={v => { setTitle(v); if (!slugTouched) setSlug(slugify(v)) }} placeholder="Fundamentos de Ciberseguridad" />
      <AdminInput label="Slug" hint="Es la dirección del curso. Se arma sola con el título." value={slug} onChange={v => { setSlug(v); setSlugTouched(true) }} placeholder="fundamentos-ciberseguridad" />
      <AdminTextarea label="Descripción" value={description} onChange={setDescription} rows={3} placeholder="Aprende los conceptos base de…" />
      <AdminSelect label="Dificultad" value={difficulty} onChange={setDifficulty} options={DIFFICULTIES} />
      {error && <ErrorBanner message={error} />}
      <p className="m-0" style={{ color: 'var(--adm-muted)' }}>Se crea como borrador. Lo publicas cuando tenga módulos y labs.</p>
      <button type="submit" disabled={loading || !title.trim() || !slug.trim()} className="adm-button">{loading ? 'Creando…' : 'Crear curso'}</button>
    </InsetForm>
  )
}
