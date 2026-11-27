import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTheme } from '../context/ThemeContext'
import { api } from '../lib/api'
import { leagueAccent, OUTCOME_LABELS, ACHIEVEMENT_ICONS } from '../lib/leagues'
import Footer from '../components/Footer'

interface League { tier: number; slug: string; name: string; habitat: string; description: string }
interface Standing { position: number; username: string; weeklyXp: number; isMe: boolean; zone: 'up' | 'down' | null }
interface Badge { slug: string; name: string; description: string; leagueTier: number | null; category: 'liga' | 'logro'; earnedAt: string | null }
interface HistoryRow { weekStart: string; tier: number; weeklyXp: number | null; finalPosition: number | null; outcome: string | null }
interface MyLeague {
  week: { weekStart: string; closesAt: string }
  league: League
  leagues: League[]
  rules: { groupSize: number; promotePercent: number; demotePercent: number; minXpToPromote: number }
  joined: boolean
  standings: Standing[]
  myPosition: number | null
  history: HistoryRow[]
  badges: Badge[]
}

function useCountdown(target?: string) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60_000)
    return () => clearInterval(id)
  }, [])
  if (!target) return ''
  const ms = Math.max(0, new Date(target).getTime() - now)
  const d = Math.floor(ms / 86_400_000)
  const h = Math.floor((ms % 86_400_000) / 3_600_000)
  const m = Math.floor((ms % 3_600_000) / 60_000)
  return d > 0 ? `${d} d ${h} h` : `${h} h ${m} min`
}

function formatWeek(day: string) {
  return new Date(`${day}T12:00:00`).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })
}

export default function LeaguePage() {
  const { theme } = useTheme()
  const isDark = theme === 'dark'
  const [data, setData] = useState<MyLeague | null>(null)
  const [error, setError] = useState('')
  const countdown = useCountdown(data?.week.closesAt)

  useEffect(() => {
    api.get<MyLeague>('/api/leagues/me').then(setData).catch(err => setError(err.message))
  }, [])

  const text = isDark ? '#EEF3FC' : '#0A1545'
  const muted = isDark ? '#4A70CC' : '#2451C8'
  const kicker = isDark ? '#3A5AB8' : '#1A3F96'
  const rowBorder = isDark ? 'rgba(26,63,150,0.25)' : 'rgba(26,63,150,0.14)'
  const upBg = isDark ? 'rgba(74,222,128,0.08)' : 'rgba(46,125,70,0.07)'
  const downBg = isDark ? 'rgba(248,113,113,0.08)' : 'rgba(178,59,59,0.06)'
  const upText = isDark ? '#4ade80' : '#2E7D46'
  const downText = isDark ? '#f87171' : '#B23B3B'

  const current = data?.league
  const accent = leagueAccent(current?.tier)
  const earned = new Set(data?.badges.filter(b => b.earnedAt).map(b => b.leagueTier))

  return (
    <div style={{ background: isDark ? '#060D1F' : '#EEF3FC', minHeight: '100vh' }}>
      <main className="max-w-5xl mx-auto px-6 lg:px-10 py-14 space-y-12">
        <header>
          <p className="font-mono text-[11px] tracking-[0.2em] uppercase mb-3" style={{ color: kicker }}>// ligas semanales</p>
          <h1 className="font-display mb-3" style={{ fontSize: 'clamp(2rem, 4vw, 2.8rem)', color: text }}>La Ruta</h1>
          <p className="text-[15px] max-w-2xl" style={{ color: muted, lineHeight: 1.6 }}>
            Cada semana compites con hasta {data?.rules.groupSize ?? 20} personas de tu liga usando el XP diario.
            Los mejores suben al siguiente piso de la cordillera, de la Llanura hasta el Nevado.
          </p>
        </header>

        {error && <p className="text-[14px]" style={{ color: downText }}>No se pudo cargar tu liga: {error}</p>}
        {!data && !error && <p className="text-[14px]" style={{ color: muted }}>Cargando…</p>}

        {data && current && (
          <>
            {/* La Ruta: los 7 pisos */}
            <section aria-label="Las 7 ligas de La Ruta">
              <ol className="grid grid-cols-1 sm:grid-cols-7 gap-3">
                {data.leagues.map(l => {
                  const isCurrent = l.tier === current.tier
                  const passed = l.tier < current.tier || earned.has(l.tier)
                  const color = leagueAccent(l.tier)
                  return (
                    <li
                      key={l.tier}
                      className="hud-panel hud-static p-3 text-center flex sm:flex-col items-center gap-3 sm:gap-2"
                      style={{ outline: isCurrent ? `2px solid ${color}` : undefined, outlineOffset: 2, opacity: !isCurrent && !passed ? 0.75 : 1 }}
                      aria-current={isCurrent ? 'step' : undefined}
                      title={l.description}
                    >
                      {/* Espacio para la ilustración (pendiente) */}
                      <span
                        className="w-11 h-11 rounded-full flex items-center justify-center font-mono text-[13px] font-bold shrink-0"
                        style={{ background: passed || isCurrent ? color : 'transparent', border: `2px solid ${color}`, color: passed || isCurrent ? '#fff' : color }}
                      >
                        {passed && !isCurrent ? '✓' : l.tier}
                      </span>
                      <span className="text-left sm:text-center">
                        <span className="block font-mono text-[9px] tracking-[0.14em] uppercase" style={{ color: kicker }}>{l.habitat}</span>
                        <span className="block text-[13px] font-semibold" style={{ color: text }}>{l.name}</span>
                        {isCurrent && <span className="block text-[11px] mt-0.5" style={{ color }}>Estás aquí</span>}
                      </span>
                    </li>
                  )
                })}
              </ol>
            </section>

            {/* Esta semana */}
            <section className="hud-panel p-7" style={{ borderTop: `3px solid ${accent}` }}>
              <div className="flex flex-wrap items-start justify-between gap-6">
                <div className="max-w-xl">
                  <p className="font-mono text-[10px] tracking-[0.2em] uppercase mb-2" style={{ color: kicker }}>
                    {current.habitat} · Liga {current.tier} de 7
                  </p>
                  <h2 className="font-display text-3xl mb-2" style={{ color: text }}>Liga {current.name}</h2>
                  <p className="text-[14px]" style={{ color: muted, lineHeight: 1.6 }}>{current.description}</p>
                </div>
                <div className="text-right">
                  <p className="font-mono text-[10px] tracking-[0.2em] uppercase" style={{ color: kicker }}>La semana cierra en</p>
                  <p className="num-display text-3xl font-bold" style={{ color: text }}>{countdown}</p>
                  <p className="text-[12px]" style={{ color: muted }}>domingo a medianoche (hora de Colombia)</p>
                </div>
              </div>
              {!data.joined && (
                <p className="mt-6 text-[14px]" style={{ color: text }}>
                  Todavía no entras a la liga de esta semana. Gana tu primer XP (envía un quiz, haz una actividad de terminal o aprueba un lab)
                  y te sumamos a un grupo. <Link to="/dashboard" className="underline" style={{ color: accent }}>Ir a mis cursos →</Link>
                </p>
              )}
              {data.joined && data.myPosition && (
                <p className="mt-6 text-[14px]" style={{ color: text }}>
                  Vas en el puesto <strong>#{data.myPosition}</strong> de {data.standings.length}.
                </p>
              )}
            </section>

            {/* Tabla del grupo */}
            {data.joined && (
              <section>
                <h2 className="font-mono text-[11px] tracking-[0.18em] uppercase mb-4" style={{ color: kicker }}>// tu grupo esta semana</h2>
                <div className="hud-panel hud-static overflow-hidden">
                  <table className="w-full text-[14px]" style={{ color: text }}>
                    <thead>
                      <tr style={{ borderBottom: `1px solid ${rowBorder}` }}>
                        <th className="text-left font-mono text-[10px] tracking-[0.12em] uppercase px-5 py-3" style={{ color: kicker }}>Puesto</th>
                        <th className="text-left font-mono text-[10px] tracking-[0.12em] uppercase px-5 py-3" style={{ color: kicker }}>Usuario</th>
                        <th className="text-right font-mono text-[10px] tracking-[0.12em] uppercase px-5 py-3" style={{ color: kicker }}>XP de la semana</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.standings.map(s => (
                        <tr
                          key={s.username}
                          style={{
                            borderBottom: `1px solid ${rowBorder}`,
                            background: s.zone === 'up' ? upBg : s.zone === 'down' ? downBg : undefined,
                            fontWeight: s.isMe ? 700 : 400,
                          }}
                        >
                          <td className="px-5 py-2.5 font-mono">
                            #{s.position}
                            {s.zone === 'up' && <span className="ml-2 text-[11px]" style={{ color: upText }}>▲ sube</span>}
                            {s.zone === 'down' && <span className="ml-2 text-[11px]" style={{ color: downText }}>▼ baja</span>}
                          </td>
                          <td className="px-5 py-2.5">
                            <Link to={`/u/${s.username}`} className="hover:underline">{s.username}</Link>
                            {s.isMe && <span className="ml-2 text-[11px]" style={{ color: accent }}>(tú)</span>}
                          </td>
                          <td className="px-5 py-2.5 text-right num-display">{s.weeklyXp}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="text-[12px] mt-2" style={{ color: muted }}>
                  ▲ Zona de subida: el {data.rules.promotePercent} % de arriba con al menos {data.rules.minXpToPromote} XP.
                  {current.tier > 1 && ` ▼ Zona de bajada: el ${data.rules.demotePercent} % de abajo.`}
                  {current.tier === 7 && ' En el Nevado, la zona de subida gana la insignia Cima del Nevado.'}
                </p>
              </section>
            )}

            {/* Insignias */}
            <section>
              <h2 className="font-mono text-[11px] tracking-[0.18em] uppercase mb-4" style={{ color: kicker }}>// insignias de La Ruta</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {data.badges.filter(b => b.category !== 'logro').map(b => {
                  const color = leagueAccent(b.leagueTier)
                  return (
                    <div key={b.slug} className="hud-panel hud-static p-5 flex gap-4 items-start" style={{ opacity: b.earnedAt ? 1 : 0.6 }}>
                      {/* Espacio para la ilustración de la insignia (pendiente) */}
                      <span
                        className="w-12 h-12 rounded-xl flex items-center justify-center font-mono text-[13px] font-bold shrink-0"
                        style={{ background: b.earnedAt ? color : 'transparent', border: `2px dashed ${color}`, color: b.earnedAt ? '#fff' : color }}
                        aria-hidden="true"
                      >
                        {b.earnedAt ? '★' : b.leagueTier}
                      </span>
                      <div>
                        <p className="text-[14px] font-semibold" style={{ color: text }}>{b.name}</p>
                        <p className="text-[12px]" style={{ color: muted }}>{b.description}</p>
                        <p className="text-[11px] mt-1 font-mono" style={{ color: b.earnedAt ? color : kicker }}>
                          {b.earnedAt ? `Ganada el ${new Date(b.earnedAt).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' })}` : 'Bloqueada'}
                        </p>
                      </div>
                    </div>
                  )
                })}
              </div>
            </section>

            {/* Logros */}
            <section>
              <h2 className="font-mono text-[11px] tracking-[0.18em] uppercase mb-4" style={{ color: kicker }}>// logros</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {data.badges.filter(b => b.category === 'logro').map(b => (
                  <div key={b.slug} className="hud-panel hud-static p-5 flex gap-4 items-start" style={{ opacity: b.earnedAt ? 1 : 0.6 }}>
                    <span
                      className="w-12 h-12 rounded-xl flex items-center justify-center text-[22px] shrink-0"
                      style={{ border: `2px ${b.earnedAt ? 'solid' : 'dashed'} ${muted}`, filter: b.earnedAt ? undefined : 'grayscale(1)' }}
                      aria-hidden="true"
                    >
                      {ACHIEVEMENT_ICONS[b.slug] ?? '★'}
                    </span>
                    <div>
                      <p className="text-[14px] font-semibold" style={{ color: text }}>{b.name}</p>
                      <p className="text-[12px]" style={{ color: muted }}>{b.description}</p>
                      <p className="text-[11px] mt-1 font-mono" style={{ color: kicker }}>
                        {b.earnedAt ? `Ganada el ${new Date(b.earnedAt).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' })}` : 'Bloqueada'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Historial */}
            {data.history.length > 0 && (
              <section>
                <h2 className="font-mono text-[11px] tracking-[0.18em] uppercase mb-4" style={{ color: kicker }}>// semanas anteriores</h2>
                <ul className="space-y-2">
                  {data.history.map(h => {
                    const l = data.leagues.find(x => x.tier === h.tier)
                    return (
                      <li key={h.weekStart} className="text-[14px] flex flex-wrap gap-x-3" style={{ color: text }}>
                        <span className="font-mono" style={{ color: muted }}>Semana del {formatWeek(h.weekStart)}</span>
                        <span>Liga {l?.name}</span>
                        <span style={{ color: muted }}>puesto #{h.finalPosition} · {h.weeklyXp} XP</span>
                        <span style={{ color: h.outcome === 'demoted' ? downText : h.outcome === 'stayed' ? muted : upText }}>
                          {OUTCOME_LABELS[h.outcome ?? ''] ?? ''}
                        </span>
                      </li>
                    )
                  })}
                </ul>
              </section>
            )}
          </>
        )}
      </main>
      <Footer />
    </div>
  )
}
