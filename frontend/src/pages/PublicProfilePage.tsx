import { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useTheme } from '../context/ThemeContext'
import { api } from '../lib/api'
import Header from '../components/Header'
import Footer from '../components/Footer'
import { leagueAccent, badgeImage } from '../lib/leagues'
import ActivityHeatmap from '../components/ActivityHeatmap'
import { linkedInAddCertificationUrl, linkedInShareUrl } from '../lib/linkedin'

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

// `color` tints backgrounds/borders/glows at low alpha, where any hue reads
// fine. `textColor` is a darker shade used for solid text in light mode,
// since gold/silver/bronze read at ~1.6-3:1 directly on a white card.
const RANK_STYLE: Record<number, { color: string; textColor: string; label: string; glow: string }> = {
  1: { color: '#F5C500', textColor: '#8A7000', label: 'GOLD',   glow: 'rgba(245,197,0,0.18)' },
  2: { color: '#7B9FE8', textColor: '#3A5AB8', label: 'SILVER', glow: 'rgba(123,159,232,0.14)' },
  3: { color: '#CD7F32', textColor: '#8A5423', label: 'BRONZE', glow: 'rgba(205,127,50,0.14)' },
}

function Avatar({ image, username, size = 96 }: { image: string | null; username: string; size?: number }) {
  const initials = username.slice(0, 2).toUpperCase()
  if (image) {
    return (
      <img
        src={`data:image/jpeg;base64,${image}`}
        alt={username}
        style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover' }}
      />
    )
  }
  return (
    <div
      style={{
        width: size, height: size, borderRadius: '50%',
        background: 'linear-gradient(135deg, #1A3F96, #2596be)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: size * 0.36, fontWeight: 700, color: '#fff',
        fontFamily: 'Syne, sans-serif', letterSpacing: '0.04em',
      }}
    >
      {initials}
    </div>
  )
}

export default function PublicProfilePage() {
  const { username } = useParams<{ username: string }>()
  const { theme } = useTheme()
  const navigate = useNavigate()
  const isDark = theme === 'dark'

  const [profile, setProfile] = useState<PublicProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [isPrivate, setIsPrivate] = useState(false)

  useEffect(() => {
    if (!username) return
    setLoading(true)
    setNotFound(false)
    setIsPrivate(false)
    setProfile(null)
    api.get<ProfileResponse>(`/api/users/${username}`)
      .then(p => {
        if ('isPrivate' in p && p.isPrivate) setIsPrivate(true)
        else setProfile(p as PublicProfile)
      })
      .catch(err => {
        if (err.message?.includes('404') || err.status === 404) setNotFound(true)
      })
      .finally(() => setLoading(false))
  }, [username])

  const rankStyle = profile?.rank ? RANK_STYLE[profile.rank] : null
  const memberSince = profile?.createdAt
    ? new Date(profile.createdAt).toLocaleDateString('es-CO', { year: 'numeric', month: 'long' })
    : null

  const bg = isDark ? '#060D1F' : '#EEF3FC'
  const cardBg = isDark ? 'rgba(13,27,70,0.7)' : '#f8faff'
  const cardBorder = isDark ? 'rgba(26,63,150,0.18)' : 'rgba(26,63,150,0.12)'
  const textMain = isDark ? '#C8D5EE' : '#0A1545'
  const textMuted = isDark ? '#7290DC' : '#3A5FBB'
  const textSub = isDark ? '#7B9FE8' : '#2451C8'

  return (
    <div className="min-h-screen flex flex-col" style={{ background: bg }}>
      <Header />

      <main id="contenido" tabIndex={-1} className="flex-1 w-full max-w-2xl mx-auto px-4 py-12 space-y-6">

        {/* Back */}
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-1.5 font-mono text-[0.6875rem] tracking-[0.18em] uppercase transition-colors"
          style={{ color: textMuted }}
          onMouseEnter={e => (e.currentTarget.style.color = '#2596be')}
          onMouseLeave={e => (e.currentTarget.style.color = textMuted)}
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <polyline points="15 18 9 12 15 6"/>
          </svg>
          Volver
        </button>

        {/* Loading */}
        {loading && (
          <div className="flex items-center justify-center py-24 gap-4 flex-col">
            <div className="w-9 h-9 rounded-full border-2 animate-spin"
              style={{ borderColor: '#1A3F96', borderTopColor: 'transparent' }} />
            <p className="font-mono text-[0.6875rem] tracking-[0.2em] uppercase" style={{ color: textMuted }}>
              Cargando perfil…
            </p>
          </div>
        )}

        {/* Not found */}
        {!loading && notFound && (
          <div className="text-center py-24 space-y-3">
            <p className="font-display text-3xl" style={{ color: textMain }}>404</p>
            <p className="font-mono text-[0.8125rem]" style={{ color: textMuted }}>
              El usuario <span style={{ color: '#2596be' }}>@{username}</span> no existe.
            </p>
          </div>
        )}

        {/* Perfil privado */}
        {!loading && isPrivate && (
          <div className="text-center py-24 space-y-3">
            <p className="text-4xl" aria-hidden="true">🔒</p>
            <p className="font-mono text-[0.8125rem]" style={{ color: textMuted }}>
              <span style={{ color: '#2596be' }}>@{username}</span> tiene su perfil en privado.
            </p>
          </div>
        )}

        {/* Profile */}
        {!loading && profile && (
          <>
            {profile.isOwner && (
              <div
                className="hud-panel hud-static px-5 py-4 flex flex-wrap items-center justify-between gap-3"
                style={{ background: cardBg, '--hud-border': cardBorder, '--hud-border-hover': cardBorder } as React.CSSProperties}
              >
                <p className="text-[0.8125rem]" style={{ color: textSub }}>
                  {profile.profilePublic
                    ? 'Así ven tu perfil los demás.'
                    : '🔒 Tu perfil está en privado: solo tú lo ves. Cámbialo desde "Editar perfil" en el Dashboard.'}
                </p>
                {profile.profilePublic && (
                  <a
                    href={linkedInShareUrl(`${window.location.origin}/s/u/${encodeURIComponent(profile.username)}`)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-[0.75rem] tracking-wide px-4 py-2 rounded-full"
                    style={{ border: `1px solid ${cardBorder}`, color: textSub, textDecoration: 'none' }}
                  >
                    Compartir en LinkedIn ↗
                  </a>
                )}
              </div>
            )}

            {/* Header card */}
            <div
              className="hud-panel hud-static p-8 relative"
              style={{
                background: cardBg,
                boxShadow: rankStyle
                  ? `0 0 0 1px ${rankStyle.glow}, 0 12px 40px ${rankStyle.glow}`
                  : '0 4px 24px rgba(26,63,150,0.07)',
                '--hud-border': rankStyle ? rankStyle.color + '80' : cardBorder,
                '--hud-border-hover': rankStyle ? rankStyle.color + '80' : cardBorder,
              } as React.CSSProperties}
            >
              {rankStyle && (
                <span className="hud-corner-tag" style={{ color: isDark ? rankStyle.color : rankStyle.textColor, opacity: 1 }}>{rankStyle.label}</span>
              )}

              <div className="relative flex items-start gap-6">
                {/* Avatar */}
                <div
                  className="shrink-0 rounded-full"
                  style={{
                    padding: 3,
                    background: rankStyle
                      ? `linear-gradient(135deg, ${rankStyle.color}, ${rankStyle.color}88)`
                      : 'linear-gradient(135deg, #1A3F96, #2596be)',
                  }}
                >
                  <Avatar image={profile.profileImage} username={profile.username} size={88} />
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0 pt-1">
                  <div className="flex items-center gap-3 flex-wrap">
                    <h1 className="font-display" style={{ fontSize: 'clamp(1.6rem, 4vw, 2.2rem)', color: textMain, lineHeight: 1.1 }}>
                      {profile.username}
                    </h1>
                    {rankStyle && (
                      <span
                        className="font-mono text-[0.625rem] tracking-[0.2em] px-2 py-1 rounded"
                        style={{ color: isDark ? rankStyle.color : rankStyle.textColor, background: rankStyle.color + '18', border: `1px solid ${rankStyle.color}30` }}
                      >
                        {rankStyle.label}
                      </span>
                    )}
                    {profile.league && (
                      <span
                        className="font-mono text-[0.625rem] tracking-[0.2em] uppercase px-2 py-1 rounded inline-flex items-center gap-1.5"
                        style={{ color: textSub, border: `1px solid ${leagueAccent(profile.league.tier)}55`, background: `${leagueAccent(profile.league.tier)}14` }}
                        title={`Liga ${profile.league.name} · ${profile.league.habitat}`}
                      >
                        <span className="w-2 h-2 rounded-full" style={{ background: leagueAccent(profile.league.tier) }} aria-hidden="true" />
                        Liga {profile.league.name}
                      </span>
                    )}
                  </div>

                  {profile.bio && (
                    <p className="mt-2 text-[0.875rem] leading-relaxed" style={{ color: textSub }}>
                      {profile.bio}
                    </p>
                  )}

                  <p className="mt-3 font-mono text-[0.6875rem] tracking-[0.14em]" style={{ color: textMuted }}>
                    Miembro desde {memberSince}
                  </p>
                </div>
              </div>
            </div>

            {/* Stats row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: 'Posición', value: profile.rank ? `#${profile.rank}` : '—', accent: isDark ? (rankStyle?.color ?? textSub) : (rankStyle?.textColor ?? textSub) },
                { label: 'Puntos', value: profile.points.toLocaleString('es-CO'), accent: isDark ? '#F5C500' : '#7A6500' },
                { label: 'Labs completados', value: profile.completedLabs, accent: isDark ? '#4ade80' : '#2E7D46' },
                { label: `Racha (récord ${profile.streak?.longest ?? 0})`, value: `${profile.streak?.current ?? 0} d`, accent: isDark ? '#F5C500' : '#7A6500' },
              ].map(({ label, value, accent }, i) => (
                <div
                  key={label}
                  className="hud-panel cursor-default relative"
                  style={{
                    background: cardBg,
                    '--hud-border': cardBorder,
                    '--hud-border-hover': `${accent}99`,
                  } as React.CSSProperties}
                >
                  {/* Top accent strip */}
                  <div style={{ height: '2px', background: `linear-gradient(90deg, transparent, ${accent}, transparent)` }} />

                  <span className="hud-corner-tag" style={{ color: accent as string }}>{String(i + 1).padStart(2, '0')}</span>

                  <div className="relative px-5 py-5 text-center">
                    <p className="num-display leading-none" style={{ fontSize: '2rem', color: accent as string }}>
                      {value}
                    </p>
                    <p className="font-mono text-[0.625rem] tracking-[0.16em] uppercase mt-2" style={{ color: textMuted }}>
                      {label}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Actividad del último año */}
            {profile.activity && (
              <div
                className="hud-panel hud-static p-6 space-y-4"
                style={{
                  background: cardBg,
                  '--hud-border': cardBorder,
                  '--hud-border-hover': cardBorder,
                } as React.CSSProperties}
              >
                <p className="font-mono text-[0.625rem] tracking-[0.22em] uppercase" style={{ color: textMuted }}>
                  // actividad del último año
                </p>
                <ActivityHeatmap today={profile.activity.today} days={profile.activity.days} isDark={isDark} />
              </div>
            )}

            {/* Insignias de La Ruta */}
            {profile.badges && profile.badges.length > 0 && (
              <div
                className="hud-panel hud-static p-6 space-y-4"
                style={{
                  background: cardBg,
                  '--hud-border': cardBorder,
                  '--hud-border-hover': cardBorder,
                } as React.CSSProperties}
              >
                <p className="font-mono text-[0.625rem] tracking-[0.22em] uppercase" style={{ color: textMuted }}>
                  // insignias
                </p>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
                  {profile.badges.map(b => (
                    <figure key={b.slug} className="text-center" title={b.description}>
                      <img src={badgeImage(b.slug)} alt="" className="w-20 h-auto mx-auto" />
                      <figcaption className="text-[0.6875rem] mt-1 leading-tight" style={{ color: textSub }}>{b.name}</figcaption>
                    </figure>
                  ))}
                </div>
              </div>
            )}

            {/* Certificados */}
            {profile.certificates && profile.certificates.length > 0 && (
              <div
                className="hud-panel hud-static p-6 space-y-4"
                style={{
                  background: cardBg,
                  '--hud-border': cardBorder,
                  '--hud-border-hover': cardBorder,
                } as React.CSSProperties}
              >
                <p className="font-mono text-[0.625rem] tracking-[0.22em] uppercase" style={{ color: textMuted }}>
                  // cursos completados
                </p>
                <ul className="space-y-3">
                  {profile.certificates.map(ct => {
                    // Enlace para compartir: muestra la tarjeta del certificado en LinkedIn y lleva a /verify
                    const certUrl = `${window.location.origin}${ct.verifyPath.replace(/^\/verify\//, '/s/c/')}`
                    const certId = ct.verifyPath.split('/').pop() ?? ''
                    return (
                      <li key={ct.courseSlug} className="flex flex-wrap items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[0.875rem] font-medium" style={{ color: textMain }}>🎓 {ct.courseTitle}</p>
                          <p className="font-mono text-[0.6875rem]" style={{ color: textMuted }}>
                            {ct.standardReference ? `${ct.standardReference} · ` : ''}
                            {new Date(ct.issuedAt).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' })}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Link
                            to={ct.verifyPath}
                            className="font-mono text-[0.6875rem] px-3 py-1.5 rounded-full"
                            style={{ border: `1px solid ${cardBorder}`, color: textSub, textDecoration: 'none' }}
                          >
                            Verificar ✓
                          </Link>
                          {profile.isOwner && (
                            <a
                              href={linkedInAddCertificationUrl({ name: ct.courseTitle, issuedAt: ct.issuedAt, certUrl, certId })}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-mono text-[0.6875rem] px-3 py-1.5 rounded-full"
                              style={{ border: `1px solid ${cardBorder}`, color: textSub, textDecoration: 'none' }}
                            >
                              Añadir a LinkedIn ↗
                            </a>
                          )}
                          {profile.isOwner && (
                            <a
                              href={linkedInShareUrl(certUrl)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-mono text-[0.6875rem] px-3 py-1.5 rounded-full"
                              style={{ border: `1px solid ${cardBorder}`, color: textSub, textDecoration: 'none' }}
                            >
                              Publicar ↗
                            </a>
                          )}
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </div>
            )}

            {/* Enrolled courses */}
            <div
              className="hud-panel hud-static p-6 space-y-4"
              style={{
                background: cardBg,
                '--hud-border': cardBorder,
                '--hud-border-hover': cardBorder,
              } as React.CSSProperties}
            >
              <p className="font-mono text-[0.625rem] tracking-[0.22em] uppercase" style={{ color: textMuted }}>
                // cursos inscritos
              </p>

              {profile.enrolledCourses.length === 0 ? (
                <p className="text-[0.8125rem] italic" style={{ color: textMuted }}>
                  Sin cursos inscritos aún.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {profile.enrolledCourses.map(c => (
                    <Link
                      key={c.id}
                      to={`/courses/${c.slug}`}
                      className="px-4 py-2 rounded-full font-mono text-[0.75rem] tracking-wide transition-all duration-150"
                      style={{
                        background: isDark ? 'rgba(26,63,150,0.12)' : 'rgba(26,63,150,0.07)',
                        border: `1px solid ${isDark ? 'rgba(26,63,150,0.28)' : 'rgba(26,63,150,0.18)'}`,
                        color: textSub,
                        textDecoration: 'none',
                      }}
                      onMouseEnter={e => {
                        const el = e.currentTarget as HTMLElement
                        el.style.background = isDark ? 'rgba(26,63,150,0.22)' : 'rgba(26,63,150,0.13)'
                        el.style.color = '#2596be'
                      }}
                      onMouseLeave={e => {
                        const el = e.currentTarget as HTMLElement
                        el.style.background = isDark ? 'rgba(26,63,150,0.12)' : 'rgba(26,63,150,0.07)'
                        el.style.color = textSub
                      }}
                    >
                      {c.title}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </main>

      <Footer />
    </div>
  )
}
