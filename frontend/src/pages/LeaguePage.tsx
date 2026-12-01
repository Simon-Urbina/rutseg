import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { OUTCOME_LABELS, LEAGUE_EMBLEMS } from '../lib/leagues'
import { LEAGUES as ECOSYSTEMS, miniBadge } from './landing/content'
import { StudentShell } from './student/ui'
import { plural } from './student/labels'
import './student/leagues.css'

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
  const [now, setNow] = useState(() => Date.now())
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

const formatWeek = (day: string) => new Date(`${day}T12:00:00`).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })
const formatDate = (iso: string) => new Date(iso).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' })
/** Degradado del ecosistema de una liga (el mismo de la portada). */
const sky = (tier: number) => {
  const e = ECOSYSTEMS[tier - 1]
  return e ? `linear-gradient(160deg, ${e.sky[0]}, ${e.sky[1]})` : undefined
}

/** Ligas: en qué ecosistema estás, tu grupo de la semana, tus insignias y las semanas anteriores. */
export default function LeaguePage() {
  const [data, setData] = useState<MyLeague | null>(null)
  const [error, setError] = useState('')
  const countdown = useCountdown(data?.week.closesAt)
  const routeRef = useRef<HTMLOListElement>(null)

  useEffect(() => {
    api.get<MyLeague>('/api/leagues/me').then(setData).catch(err => setError((err as Error).message))
  }, [])

  // En pantallas angostas la fila de ligas se desliza: se abre mostrando tu liga
  useEffect(() => {
    const strip = routeRef.current
    const here = strip?.querySelector<HTMLElement>('[aria-current="step"]')
    if (!strip || !here || strip.scrollWidth <= strip.clientWidth) return
    strip.scrollLeft = here.offsetLeft - strip.offsetLeft - (strip.clientWidth - here.clientWidth) / 2
  }, [data])

  if (!data) {
    return (
      <StudentShell>
        <h1 className="st-h1">Ligas</h1>
        {error
          ? <p className="st-note" data-tone="warn" role="alert">No se pudo cargar tu liga. {error}</p>
          : <p className="st-empty" role="status">Cargando tu liga…</p>}
      </StudentShell>
    )
  }

  const current = data.league
  const top = data.leagues.length
  const earnedTiers = new Set(data.badges.filter(b => b.earnedAt && b.leagueTier).map(b => b.leagueTier))
  const routeBadges = data.badges.filter(b => b.category !== 'logro')
  const logros = data.badges.filter(b => b.category === 'logro')
  const earnedCount = data.badges.filter(b => b.earnedAt).length

  return (
    <StudentShell>
      {/* Dónde estás: el ecosistema de tu liga */}
      <section className="lg-hero" style={{ background: sky(current.tier) }} aria-labelledby="liga-h">
        <img src={miniBadge(LEAGUE_EMBLEMS[current.tier])} alt="" width={140} height={140} className="lg-hero-emblem" />
        <div className="lg-hero-text">
          <p className="lg-hero-kicker">Liga {current.tier} de {top} · {current.habitat}</p>
          <h1 id="liga-h">Liga {current.name}</h1>
          <p>{current.description}</p>
        </div>
        <div className="lg-hero-clock">
          <p>La semana cierra en</p>
          <p className="lg-hero-count">{countdown}</p>
          <p>el domingo a medianoche, hora de Colombia</p>
        </div>
      </section>

      {!data.joined && (
        <p className="st-note mt-6">
          Todavía no entras a la liga de esta semana. Gana tu primer XP (envía un quiz, resuelve una actividad o aprueba un lab) y te
          sumamos a un grupo. <Link to="/dashboard" className="st-link">Ir a mi panel</Link>
        </p>
      )}

      {/* La Ruta: las 9 ligas */}
      <section className="st-section" aria-labelledby="ruta-h">
        <div className="st-section-head">
          <h2 id="ruta-h" className="st-h2">Del mar al nevado</h2>
          <span className="st-muted">Cada semana, los mejores de cada grupo suben de ecosistema.</span>
        </div>
        <ol ref={routeRef} className="lg-route" tabIndex={0} aria-label={`Las ${top} ligas, de la más baja a la más alta`}>
          {data.leagues.map(l => {
            const isCurrent = l.tier === current.tier
            const reached = l.tier <= current.tier || earnedTiers.has(l.tier)
            return (
              <li key={l.tier} className={`${isCurrent ? 'is-current' : ''}${reached ? '' : ' is-locked'}`} style={{ background: sky(l.tier) }} aria-current={isCurrent ? 'step' : undefined}>
                <img src={miniBadge(LEAGUE_EMBLEMS[l.tier])} alt="" width={64} height={64} loading="lazy" decoding="async" />
                <b>{l.name}</b>
                <span>{l.habitat}</span>
                {isCurrent && <span className="lg-here">Estás aquí</span>}
              </li>
            )
          })}
        </ol>
      </section>

      {/* Tu grupo */}
      {data.joined && (
        <section className="st-section" aria-labelledby="grupo-h">
          <div className="st-section-head">
            <h2 id="grupo-h" className="st-h2">Tu grupo esta semana</h2>
            {data.myPosition && <span className="st-muted">Vas de <b className="text-[color:var(--ex-text)]">{data.myPosition}</b> entre {data.standings.length}</span>}
          </div>
          <div className="lg-table-wrap">
            <table className="lg-table">
              <caption className="sr-only">Tu grupo de la Liga {current.name}: puesto, persona y XP de la semana</caption>
              <thead>
                <tr><th scope="col">Puesto</th><th scope="col">Persona</th><th scope="col" className="text-right">XP de la semana</th></tr>
              </thead>
              <tbody>
                {data.standings.map(s => (
                  <tr key={s.username} className={`${s.zone ? `is-${s.zone}` : ''}${s.isMe ? ' is-me' : ''}`}>
                    <td>
                      <span className="lg-pos">{s.position}</span>
                      {s.zone === 'up' && <span className="lg-zone is-up">▲ sube</span>}
                      {s.zone === 'down' && <span className="lg-zone is-down">▼ baja</span>}
                    </td>
                    <td>
                      <Link to={`/u/${s.username}`} className="st-link">{s.username}</Link>
                      {s.isMe && <span className="lg-me"> (tú)</span>}
                    </td>
                    <td className="text-right tabular-nums">{s.weeklyXp.toLocaleString('es-CO')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="st-muted text-[0.9rem] mt-3 mb-0">
            Suben el {data.rules.promotePercent} % de arriba que tenga al menos {data.rules.minXpToPromote} XP.
            {current.tier > 1 && ` Bajan el ${data.rules.demotePercent} % de abajo.`}
            {current.tier === top && ' En el Nevado, quienes quedan en la zona de subida ganan la insignia Cima del Nevado.'}
          </p>
        </section>
      )}

      {/* Insignias */}
      <section className="st-section" aria-labelledby="insignias-h">
        <div className="st-section-head">
          <h2 id="insignias-h" className="st-h2">Tus insignias</h2>
          <span className="st-muted">{earnedCount} de {data.badges.length}</span>
        </div>
        <h3 className="lg-h3">Las de La Ruta</h3>
        <BadgeGrid badges={routeBadges} />
        <h3 className="lg-h3">Logros</h3>
        <BadgeGrid badges={logros} />
      </section>

      {/* Semanas anteriores */}
      {data.history.length > 0 && (
        <section className="st-section" aria-labelledby="historial-h">
          <div className="st-section-head"><h2 id="historial-h" className="st-h2">Semanas anteriores</h2></div>
          <ul className="st-rows">
            {data.history.map(h => {
              const l = data.leagues.find(x => x.tier === h.tier)
              const outcome = OUTCOME_LABELS[h.outcome ?? ''] ?? ''
              return (
                <li key={h.weekStart} className="lg-week">
                  <span className="st-muted">Semana del {formatWeek(h.weekStart)}</span>
                  <span>Liga {l?.name}</span>
                  <span className="st-muted">{h.finalPosition ? `puesto ${h.finalPosition}` : 'sin puesto'}, {plural(h.weeklyXp ?? 0, 'XP', 'XP')}</span>
                  {outcome && <span className={h.outcome === 'demoted' ? 'st-bad' : h.outcome === 'stayed' ? 'st-muted' : 'st-good'}>{outcome}</span>}
                </li>
              )
            })}
          </ul>
        </section>
      )}
    </StudentShell>
  )
}

function BadgeGrid({ badges }: { badges: Badge[] }) {
  return (
    <ul className="lg-badges">
      {badges.map(b => (
        <li key={b.slug} className={b.earnedAt ? '' : 'is-locked'}>
          <img src={miniBadge(b.slug)} alt="" width={72} height={72} loading="lazy" decoding="async" />
          <div className="min-w-0">
            <b>{b.name}</b>
            <span>{b.description}</span>
            <small>{b.earnedAt ? `Ganada el ${formatDate(b.earnedAt)}` : 'Todavía no'}</small>
          </div>
        </li>
      ))}
    </ul>
  )
}
