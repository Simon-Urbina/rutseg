import { useEffect, useId, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { adminApi, type AdminUser, type UserLearning } from '../../lib/adminApi'
import AdminShell from './AdminShell'
import { StateTag, StatusMessage } from './moderation/ui'
import { useStatusMessage } from './moderation/useStatusMessage'
import { ageLabel, banLine, lastSeen } from './users/text'

const date = (iso: string, year = true) =>
  new Date(iso).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', ...(year ? { year: 'numeric' } : {}), timeZone: 'America/Bogota' })
const h2 = 'adm-display text-[1.4rem] font-extrabold m-0'

/** "Cómo va": cifras y avance en cada curso. */
function Learning({ data, username }: { data: UserLearning; username: string }) {
  const [now] = useState(() => new Date())
  const figures = [
    { label: 'Puntos', value: data.points.toLocaleString('es-CO') },
    { label: 'Labs aprobados', value: String(data.completedLabs) },
    { label: 'Racha', value: data.streak.current === 1 ? '1 día' : `${data.streak.current} días`, note: `la más larga: ${data.streak.longest}` },
    { label: 'Última vez', value: lastSeen(data.lastActiveAt, now) },
  ]
  return (
    <>
      <dl className="adm-card grid grid-cols-2 md:grid-cols-4 m-0 mt-4 overflow-hidden">
        {figures.map((f, i) => (
          <div key={f.label} className={`px-5 py-4 border-[var(--adm-line)] ${i % 2 === 0 ? 'border-r' : ''} md:border-r ${i < 2 ? 'border-b md:border-b-0' : ''} ${i === 3 ? 'md:border-r-0' : ''}`}>
            <dt style={{ color: 'var(--adm-muted)' }}>{f.label}</dt>
            <dd className="m-0 adm-display text-[1.6rem] font-extrabold leading-tight" style={{ color: 'var(--adm-text)' }}>{f.value}</dd>
            {f.note && <dd className="m-0 text-[0.85rem]" style={{ color: 'var(--adm-muted)' }}>{f.note}</dd>}
          </div>
        ))}
      </dl>
      {data.courses.length === 0 ? (
        <p className="mt-4" style={{ color: 'var(--adm-muted)' }}>No se ha inscrito en ningún curso.</p>
      ) : (
        <ul className="list-none p-0 m-0 mt-2">
          {data.courses.map(c => {
            const pct = c.totalLabs ? Math.round((c.completedLabs / c.totalLabs) * 100) : 0
            return (
              <li key={c.courseId} className="py-4 border-b border-[var(--adm-line)]">
                <div className="flex flex-wrap justify-between gap-x-3 gap-y-1">
                  <h3 className="m-0 text-[1rem] font-semibold" style={{ color: 'var(--adm-text)' }}>{c.title}</h3>
                  <span style={{ color: 'var(--adm-muted)' }}>{c.completedLabs} de {c.totalLabs} labs</span>
                </div>
                <div className="adm-bar my-2" data-done={c.certifiedAt ? 'true' : 'false'} aria-hidden="true"><span style={{ width: `${pct}%` }} /></div>
                {c.certifiedAt ? (
                  <StateTag tone="good">Certificado el {date(c.certifiedAt, false)}</StateTag>
                ) : c.stuckAt ? (
                  <p className="m-0 text-[0.9rem]" style={{ color: 'var(--adm-muted)' }}>
                    Se quedó en el lab {c.stuckAt.step}, {c.stuckAt.title} · <Link to="/admin/analytics#ruta" className="adm-link">ver La Ruta</Link>
                  </p>
                ) : (
                  <p className="m-0 text-[0.9rem]" style={{ color: 'var(--adm-muted)' }}>Aprobó todos los labs; el certificado sale al aprobar el último.</p>
                )}
              </li>
            )
          })}
        </ul>
      )}
      {data.profilePublic && (
        <p className="mt-4 mb-0"><Link to={`/u/${username}`} className="adm-link">Ver su perfil público</Link></p>
      )}
    </>
  )
}

/** Ficha de una persona (§6, paso 3): cómo va, datos de la cuenta, contraseña y borrar. */
export default function AdminUserDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user: currentUser } = useAuth()
  const [user, setUser] = useState<AdminUser | null>(null)
  const [learning, setLearning] = useState<UserLearning | null>(null)
  const [learningError, setLearningError] = useState('')
  const [loadError, setLoadError] = useState('')
  const [status, showStatus] = useStatusMessage()
  const ids = { user: useId(), mail: useId(), bio: useId(), pass: useId(), confirm: useId() }

  const [form, setForm] = useState({ username: '', email: '', bio: '', role: 'user' as AdminUser['role'] })
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [password, setPassword] = useState('')
  const [passError, setPassError] = useState('')
  const [passSaving, setPassSaving] = useState(false)
  const [deleting, setDeleting] = useState<null | 'ask' | 'busy'>(null)
  const [confirmText, setConfirmText] = useState('')
  const [deleteError, setDeleteError] = useState('')

  useEffect(() => {
    if (!id) return
    let alive = true
    adminApi.getUser(id)
      .then(u => { if (alive) { setUser(u); setForm({ username: u.username, email: u.email, bio: u.bio ?? '', role: u.role }) } })
      .catch(e => { if (alive) setLoadError((e as Error).message) })
    adminApi.getUserLearning(id)
      .then(l => { if (alive) setLearning(l) })
      .catch(e => { if (alive) setLearningError((e as Error).message) })
    return () => { alive = false }
  }, [id])

  if (loadError) return <AdminShell crumbs={[{ label: 'Panel', to: '/admin' }, { label: 'Usuarios', to: '/admin/users' }]}><p role="alert" className="mt-6" style={{ color: 'var(--adm-bad)' }}>{loadError}</p></AdminShell>
  if (!user) return <AdminShell crumbs={[{ label: 'Panel', to: '/admin' }, { label: 'Usuarios', to: '/admin/users' }]}><p className="mt-6" style={{ color: 'var(--adm-muted)' }}>Cargando…</p></AdminShell>

  const isSelf = user.id === currentUser?.id

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true); setFormError('')
    try {
      const updated = await adminApi.updateUser(user.id, { username: form.username.trim(), email: form.email.trim(), bio: form.bio.trim() || null, ...(isSelf ? {} : { role: form.role }) })
      setUser(updated)
      showStatus('Cambios guardados.')
    } catch (err) { setFormError((err as Error).message) } finally { setSaving(false) }
  }

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (password.length < 8) { setPassError('La contraseña debe tener al menos 8 caracteres.'); return }
    setPassSaving(true); setPassError('')
    try {
      await adminApi.setUserPassword(user.id, password)
      setPassword('')
      showStatus('Contraseña cambiada. Avísale a la persona por otro medio.')
    } catch (err) { setPassError((err as Error).message) } finally { setPassSaving(false) }
  }

  const remove = async (e: React.FormEvent) => {
    e.preventDefault()
    if (confirmText !== user.username) return
    setDeleting('busy'); setDeleteError('')
    try { await adminApi.deleteUser(user.id); navigate('/admin/users') }
    catch (err) { setDeleteError((err as Error).message); setDeleting('ask') }
  }

  const meta = [
    user.email,
    `se registró el ${date(user.createdAt)}`,
    ...(learning ? [ageLabel(learning.ageGroup), learning.policyVersion ? `aceptó la política ${learning.policyVersion}` : 'no ha aceptado la política'] : []),
  ]

  return (
    <AdminShell crumbs={[{ label: 'Panel', to: '/admin' }, { label: 'Usuarios', to: '/admin/users' }, { label: user.username }]}>
      <div className="flex flex-wrap items-center gap-3 mt-4 mb-2">
        <h1 className="adm-display text-[clamp(2rem,4vw,2.8rem)] font-extrabold leading-[1.08] m-0 break-all" style={{ color: 'var(--adm-text)' }}>{user.username}</h1>
        {user.role === 'admin' && <StateTag tone="info">Administrador</StateTag>}
      </div>
      <p className="m-0 break-words" style={{ color: 'var(--adm-muted)' }}>
        {meta.join(' · ')}
        {learning?.forumBan && <> <StateTag tone="bad">{banLine(learning.forumBan.endsAt)}</StateTag></>}
      </p>

      <section aria-labelledby="como-va" className="mt-10">
        <h2 id="como-va" className={h2} style={{ color: 'var(--adm-text)' }}>Cómo va</h2>
        {learningError && <p role="alert" className="mt-3" style={{ color: 'var(--adm-bad)' }}>No se pudo cargar cómo va: {learningError}</p>}
        {!learning && !learningError && <p className="mt-3" style={{ color: 'var(--adm-muted)' }}>Cargando…</p>}
        {learning && <Learning data={learning} username={user.username} />}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] gap-10 mt-12">
        <section aria-labelledby="cuenta">
          <h2 id="cuenta" className={h2} style={{ color: 'var(--adm-text)' }}>Datos de la cuenta</h2>
          <form className="grid gap-4 mt-4" onSubmit={save}>
            <label htmlFor={ids.user} className="font-semibold" style={{ color: 'var(--adm-text)' }}>Usuario
              <input id={ids.user} className="adm-input" value={form.username} required onChange={e => setForm({ ...form, username: e.target.value })} />
            </label>
            <label htmlFor={ids.mail} className="font-semibold" style={{ color: 'var(--adm-text)' }}>Correo
              <input id={ids.mail} type="email" className="adm-input" value={form.email} required onChange={e => setForm({ ...form, email: e.target.value })} />
            </label>
            <label htmlFor={ids.bio} className="font-semibold" style={{ color: 'var(--adm-text)' }}>Bio
              <textarea id={ids.bio} rows={3} className="adm-input" value={form.bio} maxLength={500} onChange={e => setForm({ ...form, bio: e.target.value })} />
            </label>
            {isSelf ? (
              <p className="m-0" style={{ color: 'var(--adm-muted)' }}>Esta es tu cuenta: tu rol de administrador no se puede cambiar desde aquí.</p>
            ) : (
              <fieldset className="border-0 p-0 m-0">
                <legend className="font-semibold mb-2" style={{ color: 'var(--adm-text)' }}>Rol</legend>
                <div className="flex flex-wrap gap-2">
                  {(['user', 'admin'] as const).map(r => (
                    <button key={r} type="button" className="adm-chip" aria-pressed={form.role === r} onClick={() => setForm({ ...form, role: r })}>
                      {r === 'user' ? 'Estudiante' : 'Administrador'}
                    </button>
                  ))}
                </div>
              </fieldset>
            )}
            {formError && <p role="alert" className="m-0" style={{ color: 'var(--adm-bad)' }}>{formError}</p>}
            <div><button type="submit" className="adm-button" disabled={saving}>{saving ? 'Guardando…' : 'Guardar cambios'}</button></div>
          </form>
        </section>

        <section aria-labelledby="clave">
          <h2 id="clave" className={h2} style={{ color: 'var(--adm-text)' }}>Contraseña</h2>
          <p className="mt-1 mb-4" style={{ color: 'var(--adm-muted)' }}>Pone una contraseña nueva sin pedir la actual. Avísale a la persona por otro medio.</p>
          <form onSubmit={changePassword}>
            <label htmlFor={ids.pass} className="font-semibold" style={{ color: 'var(--adm-text)' }}>Contraseña nueva
              <input id={ids.pass} type="password" autoComplete="new-password" className="adm-input" value={password} placeholder="Mínimo 8 caracteres" onChange={e => setPassword(e.target.value)} />
            </label>
            {passError && <p role="alert" className="mt-2 mb-0" style={{ color: 'var(--adm-bad)' }}>{passError}</p>}
            <button type="submit" className="adm-btn-line mt-3" disabled={passSaving || !password}>{passSaving ? 'Cambiando…' : 'Cambiar contraseña'}</button>
          </form>
        </section>
      </div>

      {!isSelf && (
        <section aria-labelledby="borrar" className="mt-12 py-4 px-5 border-l-[3px] border-[var(--adm-bad)] [overflow-wrap:anywhere]">
          <h2 id="borrar" className="adm-display text-[1.15rem] font-extrabold m-0" style={{ color: 'var(--adm-text)' }}>Borrar la cuenta</h2>
          <p className="mt-1 mb-3" style={{ color: 'var(--adm-text)' }}>Borra la cuenta de {user.username}. Sus comentarios del foro quedan sin nombre. No se puede deshacer.</p>
          {deleting === null ? (
            <button type="button" className="adm-btn-bad" onClick={() => { setConfirmText(''); setDeleting('ask') }}>Borrar cuenta…</button>
          ) : (
            <form className="max-w-md" onSubmit={remove}>
              <label htmlFor={ids.confirm} className="font-semibold" style={{ color: 'var(--adm-text)' }}>
                Escribe <span className="font-mono">{user.username}</span> para confirmar
                <input id={ids.confirm} className="adm-input" value={confirmText} autoComplete="off" autoFocus onChange={e => setConfirmText(e.target.value)} />
              </label>
              {deleteError && <p role="alert" className="mt-2 mb-0" style={{ color: 'var(--adm-bad)' }}>{deleteError}</p>}
              <div className="flex flex-wrap items-center gap-4 mt-3">
                <button type="submit" className="adm-btn-bad-solid" disabled={confirmText !== user.username || deleting === 'busy'}>
                  {deleting === 'busy' ? 'Borrando…' : `Borrar la cuenta de ${user.username}`}
                </button>
                <button type="button" className="adm-text-btn" onClick={() => setDeleting(null)}>Cancelar</button>
              </div>
            </form>
          )}
        </section>
      )}

      <StatusMessage message={status} />
    </AdminShell>
  )
}
