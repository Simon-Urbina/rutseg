import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useTheme } from '../context/ThemeContext'
import { api } from '../lib/api'
import { LEAGUE_EMBLEMS } from '../lib/leagues'
import ActivityHeatmap from '../components/ActivityHeatmap'
import { linkedInAddCertificationUrl, linkedInShareUrl } from '../lib/linkedin'
import { miniBadge } from './landing/content'
import { StudentShell } from './student/ui'
import { plural } from './student/labels'
import './student/leagues.css'

interface PublicProfile {
  id: string
  username: string
  bio: string | null
  profileImage: string | null
  points: number
  createdAt: string
  completedLabs: number
  rank: number | null
  enrolledCourses: { id: string; title: string; slug: string }[]
  streak?: { current: number; longest: number }
  activity?: { today: string; days: { day: string; xp: number }[] }
  league?: { tier: number; name: string; habitat: string } | null
  badges?: { slug: string; name: string; description: string; category?: 'liga' | 'logro'; earnedAt: string }[]
  certificates?: { courseTitle: string; courseSlug: string; standardReference: string | null; issuedAt: string; verifyPath: string }[]
  isOwner?: boolean
  profilePublic?: boolean
}

type ProfileResponse = PublicProfile | { username: string; isPrivate: true }
type Loaded = { key: string; profile?: PublicProfile; isPrivate?: boolean; notFound?: boolean; error?: string }

const MEDAL: Record<number, string> = { 1: 'Primer puesto', 2: 'Segundo puesto', 3: 'Tercer puesto' }
const formatDate = (iso: string) => new Date(iso).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' })

function Avatar({ image, username }: { image: string | null; username: string }) {
  if (image) return <img src={`data:image/jpeg;base64,${image}`} alt="" className="pf-avatar" />
  return <div className="pf-avatar pf-initials" aria-hidden="true">{username.slice(0, 2).toUpperCase()}</div>
}

/** Perfil público (/u/:usuario): cifras, liga, actividad, insignias y certificados. */
export default function PublicProfilePage() {
  const { username } = useParams<{ username: string }>()
  const { theme } = useTheme()
  const [loaded, setLoaded] = useState<Loaded | null>(null)

  useEffect(() => {
    if (!username) return
    const key = username
    api.get<ProfileResponse>(`/api/users/${username}`)
      .then(p => setLoaded('isPrivate' in p && p.isPrivate ? { key, isPrivate: true } : { key, profile: p as PublicProfile }))
      .catch(err => {
        const e = err as Error & { status?: number }
        setLoaded(e.status === 404 || e.message?.includes('404') || /no encontrado|no existe/i.test(e.message ?? '') ? { key, notFound: true } : { key, error: e.message })
      })
  }, [username])

  const state = loaded?.key === username ? loaded : null

  if (!state) return <StudentShell><p className="st-empty" role="status">Cargando el perfil…</p></StudentShell>
  if (state.notFound || state.isPrivate || state.error) {
    return (
      <StudentShell>
        <h1 className="st-h1">
          {state.notFound ? 'Este perfil no existe' : state.isPrivate ? `${username} tiene su perfil en privado` : 'No se pudo cargar el perfil'}
        </h1>
        <p className="st-lead">
          {state.notFound ? `No hay nadie en RutSeg con el usuario ${username}. Revisa cómo está escrito.` : state.isPrivate ? 'Solo esa persona puede verlo.' : state.error}
        </p>
        <p className="mt-6"><Link to="/" className="btn-ghost-light">Ir a la página principal</Link></p>
      </StudentShell>
    )
  }

  const profile = state.profile!
  const memberSince = new Date(profile.createdAt).toLocaleDateString('es-CO', { year: 'numeric', month: 'long' })
  const badges = profile.badges ?? []
  const certificates = profile.certificates ?? []

  return (
    <StudentShell>
      {profile.isOwner && (
        <div className="st-note flex flex-wrap items-center justify-between gap-3 mb-8">
          <span>
            {profile.profilePublic
              ? 'Así ven tu perfil los demás.'
              : <>Tu perfil está en privado: solo tú lo ves. Puedes cambiarlo en <Link to="/dashboard" className="st-link">tu panel</Link>, con Editar perfil.</>}
          </span>
          {profile.profilePublic && (
            <a href={linkedInShareUrl(`${window.location.origin}/s/u/${encodeURIComponent(profile.username)}`)} target="_blank" rel="noopener noreferrer" className="btn-ghost-light st-btn-sm">
              Compartir en LinkedIn<span className="sr-only"> (se abre en otra pestaña)</span>
            </a>
          )}
        </div>
      )}

      <header className="pf-head">
        <Avatar image={profile.profileImage} username={profile.username} />
        <div className="min-w-0">
          <h1 className="st-h1 m-0">{profile.username}</h1>
          <ul className="st-facts mt-2">
            {profile.rank && <li className={profile.rank <= 3 ? 'pf-medal' : undefined}>{MEDAL[profile.rank] ?? `Puesto ${profile.rank}`} en el ranking</li>}
            {profile.league && (
              <li className="inline-flex items-center gap-1.5">
                <img src={miniBadge(LEAGUE_EMBLEMS[profile.league.tier])} alt="" width={22} height={22} />
                Liga {profile.league.name}
              </li>
            )}
            <li>En RutSeg desde {memberSince}</li>
          </ul>
          {profile.bio && <p className="pf-bio">{profile.bio}</p>}
        </div>
      </header>

      <dl className="pf-stats">
        <div><dt>Puntos</dt><dd>{profile.points.toLocaleString('es-CO')}</dd></div>
        <div><dt>Labs aprobados</dt><dd>{profile.completedLabs.toLocaleString('es-CO')}</dd></div>
        <div><dt>Racha</dt><dd>{plural(profile.streak?.current ?? 0, 'día', 'días')}</dd></div>
        <div><dt>Mejor racha</dt><dd>{plural(profile.streak?.longest ?? 0, 'día', 'días')}</dd></div>
      </dl>

      {profile.activity && (
        <section className="st-section" aria-labelledby="actividad-h">
          <div className="st-section-head"><h2 id="actividad-h" className="st-h2">Actividad del último año</h2></div>
          <ActivityHeatmap today={profile.activity.today} days={profile.activity.days} isDark={theme === 'dark'} />
        </section>
      )}

      {badges.length > 0 && (
        <section className="st-section" aria-labelledby="insignias-h">
          <div className="st-section-head">
            <h2 id="insignias-h" className="st-h2">Insignias</h2>
            <span className="st-muted">{plural(badges.length, 'ganada', 'ganadas')}</span>
          </div>
          <ul className="lg-badges">
            {badges.map(b => (
              <li key={b.slug}>
                <img src={miniBadge(b.slug)} alt="" width={72} height={72} loading="lazy" decoding="async" />
                <div className="min-w-0">
                  <b>{b.name}</b>
                  <span>{b.description}</span>
                  <small>Ganada el {formatDate(b.earnedAt)}</small>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {certificates.length > 0 && (
        <section className="st-section" aria-labelledby="certificados-h">
          <div className="st-section-head"><h2 id="certificados-h" className="st-h2">Cursos completados</h2></div>
          <ul className="st-rows">
            {certificates.map(ct => {
              // Enlace para compartir: muestra la tarjeta del certificado en LinkedIn y lleva a /verify
              const certUrl = `${window.location.origin}${ct.verifyPath.replace(/^\/verify\//, '/s/c/')}`
              const certId = ct.verifyPath.split('/').pop() ?? ''
              return (
                <li key={ct.courseSlug} className="pf-cert">
                  <div className="min-w-0">
                    <span className="st-row-title">{ct.courseTitle}</span>
                    <span className="st-row-meta">
                      {ct.standardReference?.startsWith('OWASP') ? `${ct.standardReference}, ` : ''}certificado del {formatDate(ct.issuedAt)}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Link to={ct.verifyPath} className="btn-ghost-light st-btn-sm" aria-label={`Verificar el certificado de ${ct.courseTitle}`}>Verificar</Link>
                    {profile.isOwner && (
                      <>
                        <a href={linkedInAddCertificationUrl({ name: ct.courseTitle, issuedAt: ct.issuedAt, certUrl, certId })} target="_blank" rel="noopener noreferrer" className="btn-ghost-light st-btn-sm">
                          Añadir a LinkedIn<span className="sr-only"> el certificado de {ct.courseTitle} (se abre en otra pestaña)</span>
                        </a>
                        <a href={linkedInShareUrl(certUrl)} target="_blank" rel="noopener noreferrer" className="btn-ghost-light st-btn-sm">
                          Publicar<span className="sr-only"> el certificado de {ct.courseTitle} en LinkedIn (se abre en otra pestaña)</span>
                        </a>
                      </>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      <section className="st-section" aria-labelledby="inscritos-h">
        <div className="st-section-head"><h2 id="inscritos-h" className="st-h2">Cursos en los que está</h2></div>
        {profile.enrolledCourses.length === 0
          ? <p className="st-empty">Todavía no se inscribe en ningún curso.</p>
          : (
            <ul className="pf-courses">
              {profile.enrolledCourses.map(c => <li key={c.id}><Link to={`/courses/${c.slug}`} className="st-link">{c.title}</Link></li>)}
            </ul>
          )}
      </section>
    </StudentShell>
  )
}
