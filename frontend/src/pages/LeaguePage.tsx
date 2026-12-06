import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { OUTCOME_LABELS, LEAGUE_EMBLEMS, badgeImage } from '../lib/leagues'
import { LEAGUES as ECOSYSTEMS, miniBadge } from './landing/content'
import { StudentShell } from './student/ui'
import { plural } from './student/labels'
import './student/leagues.css'

interface League { tier: number; slug: string; name: string; habitat: string; description: string }
interface Standing { position: number; username: string; avatarUrl?: string | null; weeklyXp: number; isMe: boolean; zone: 'up' | 'down' | null }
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

  useEffect(() => {
    api.get<MyLeague>('/api/leagues/me').then(setData).catch(err => setError((err as Error).message))
  }, [])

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
      <header>
        <p className="st-kicker">La Ruta · del Mar al Nevado</p>
        <h1 className="st-h1">Ligas</h1>
        <p className="st-muted m-0">Cada semana, los mejores de cada grupo suben de ecosistema. Estás en la Liga {current.name}.</p>
      </header>

      {/* Tu liga (y las demás, deslizando) y tu grupo, lado a lado */}
      <div className="lg-board">
        <LeagueCarousel leagues={data.leagues} current={current.tier} earnedTiers={earnedTiers} />

        <section className="lg-group" aria-labelledby="grupo-h">
          <div className="st-section-head">
            <h2 id="grupo-h" className="st-h2">Tu grupo esta semana</h2>
            {data.joined && data.myPosition && (
              <span className="st-muted">Vas de <b className="text-[color:var(--ex-text)]">{data.myPosition}</b> entre {data.standings.length}</span>
            )}
          </div>
          <p className="lg-clock">
            <span>La semana cierra en</span> <b>{countdown}</b>
            <span className="st-muted"> · el domingo a medianoche, hora de Colombia</span>
          </p>

          {data.joined ? (
            <GroupList standings={data.standings} leagueName={current.name} />
          ) : (
            <p className="st-note">
              Todavía no entras a la liga de esta semana. Gana tu primer XP (envía un quiz, resuelve una actividad o aprueba un lab) y te
              sumamos a un grupo de hasta {data.rules.groupSize} personas. <Link to="/dashboard" className="st-link">Ir a mi panel</Link>
            </p>
          )}
          <p className="st-muted text-[0.9rem] mt-3 mb-0">
            Suben el {data.rules.promotePercent} % de arriba que tenga al menos {data.rules.minXpToPromote} XP.
            {current.tier > 1 && ` Bajan el ${data.rules.demotePercent} % de abajo.`}
            {current.tier === top && ' En el Nevado, quienes quedan en la zona de subida ganan la insignia Cima del Nevado.'}
          </p>
        </section>
      </div>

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

const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'
const MEDALS = ['oro', 'plata', 'bronce']
/** Color de las iniciales cuando no hay foto: siempre el mismo para la misma persona. */
const AVATAR_TONES = ['#2451C8', '#1F9A9A', '#D4608A', '#D9822B', '#2E8B57', '#5B6CC4', '#B0477A', '#0F7C9C']
const toneFor = (name: string) => AVATAR_TONES[[...name].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7) % AVATAR_TONES.length]

function GroupAvatar({ s }: { s: Standing }) {
  const [failed, setFailed] = useState(false)
  if (s.avatarUrl && !failed) {
    return <img src={`${API_BASE}${s.avatarUrl}`} alt="" width={48} height={48} loading="lazy" decoding="async" className="lg-avatar" onError={() => setFailed(true)} />
  }
  return <span className="lg-avatar lg-avatar-initials" aria-hidden="true" style={{ background: toneFor(s.username) }}>{s.username.slice(0, 2).toUpperCase()}</span>
}

/** Tu grupo como lista (estilo de las ligas de las apps de idiomas): medalla o puesto, foto, nombre y XP,
 * con separadores de la zona de subida y de la de bajada. */
function GroupList({ standings, leagueName }: { standings: Standing[]; leagueName: string }) {
  const lastUp = standings.reduce((acc, s, i) => (s.zone === 'up' ? i : acc), -1)
  const firstDown = standings.findIndex(s => s.zone === 'down')
  return (
    <div className="lg-list-wrap" tabIndex={0} role="region" aria-label={`Tu grupo de la Liga ${leagueName}`}>
      <ol className="lg-list">
        {standings.map((s, i) => (
          <Fragment key={s.username}>
            {i === firstDown && <li className="lg-divider is-down" aria-hidden="true"><span>▼ Zona de bajada</span></li>}
            <li className={`lg-row${s.isMe ? ' is-me' : ''}${s.zone ? ` is-${s.zone}` : ''}`}>
              <span className={`lg-rank${s.position <= 3 ? ` is-medal is-${MEDALS[s.position - 1]}` : ''}`} aria-label={`Puesto ${s.position}`}>{s.position}</span>
              <GroupAvatar s={s} />
              <span className="lg-who">
                <Link to={`/u/${s.username}`} className="lg-name">{s.username}</Link>
                {(s.isMe || s.zone) && (
                  <small>
                    {s.isMe ? 'Tú' : ''}{s.isMe && s.zone ? ' · ' : ''}
                    {s.zone === 'up' ? 'sube de liga' : s.zone === 'down' ? 'baja de liga' : ''}
                  </small>
                )}
              </span>
              <span className="lg-xp"><b>{s.weeklyXp.toLocaleString('es-CO')}</b> XP</span>
            </li>
            {i === lastUp && i < standings.length - 1 && <li className="lg-divider is-up" aria-hidden="true"><span>▲ Zona de subida</span></li>}
          </Fragment>
        ))}
      </ol>
    </div>
  )
}

/** Si la persona pidió menos movimiento (sistema o preferencias de accesibilidad de RutSeg). */
const reduceMotion = () => document.documentElement.classList.contains('reduce-motion')
  || !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/**
 * Tu liga en grande y, deslizando, las demás de La Ruta. Carrusel con scroll nativo y scroll-snap:
 * anterior/siguiente y una miniatura por liga para saltar; el estado se anuncia cuando el scroll se detiene.
 * Es finito a propósito (del Mar al Nevado): en los extremos el botón se desactiva y el foco pasa al otro.
 */
function LeagueCarousel({ leagues, current, earnedTiers }: { leagues: League[]; current: number; earnedTiers: Set<number | null> }) {
  const trackRef = useRef<HTMLOListElement>(null)
  const prevRef = useRef<HTMLButtonElement>(null)
  const nextRef = useRef<HTMLButtonElement>(null)
  const startIndex = Math.max(0, leagues.findIndex(l => l.tier === current))
  const [active, setActive] = useState(startIndex)
  const [settled, setSettled] = useState(startIndex)
  const [status, setStatus] = useState('')
  const pending = useRef<number | null>(null)
  const settledRef = useRef(startIndex)
  const n = leagues.length

  const nearest = useCallback(() => {
    const t = trackRef.current
    if (!t) return 0
    const center = t.scrollLeft + t.clientWidth / 2
    let best = 0, dist = Infinity
    Array.from(t.children).forEach((el, i) => {
      const s = el as HTMLElement
      const d = Math.abs(s.offsetLeft + s.offsetWidth / 2 - center)
      if (d < dist) { dist = d; best = i }
    })
    return best
  }, [])

  const scrollToIndex = useCallback((i: number, smooth: boolean) => {
    const t = trackRef.current
    const s = t?.children[i] as HTMLElement | undefined
    if (!t || !s) return
    t.scrollTo({ left: s.offsetLeft - (t.clientWidth - s.offsetWidth) / 2, behavior: smooth && !reduceMotion() ? 'smooth' : 'auto' })
  }, [])

  // Abre mostrando tu liga, sin animación ni anuncio
  useLayoutEffect(() => { scrollToIndex(startIndex, false) }, [scrollToIndex, startIndex])

  useEffect(() => {
    const t = trackRef.current
    if (!t) return
    let frame = 0
    let debounce: ReturnType<typeof setTimeout> | undefined
    const hasScrollEnd = 'onscrollend' in t
    const onSettle = () => {
      pending.current = null
      const i = nearest()
      setActive(i)
      setSettled(i)
      if (i !== settledRef.current) {
        const l = leagues[i]
        setStatus(`Liga ${i + 1} de ${n}: ${l.name}, ${l.habitat}`)
      }
      settledRef.current = i
    }
    const onScroll = () => {
      if (pending.current === null && !frame) {
        frame = requestAnimationFrame(() => { frame = 0; setActive(nearest()) })
      }
      if (!hasScrollEnd) {
        clearTimeout(debounce)
        debounce = setTimeout(onSettle, 120)
      }
    }
    t.addEventListener('scroll', onScroll, { passive: true })
    if (hasScrollEnd) t.addEventListener('scrollend', onSettle)
    return () => {
      t.removeEventListener('scroll', onScroll)
      t.removeEventListener('scrollend', onSettle)
      cancelAnimationFrame(frame)
      clearTimeout(debounce)
    }
  }, [leagues, n, nearest])

  // Si el botón con foco se desactiva en un extremo, el foco pasa al otro
  useEffect(() => {
    if (settled === 0 && document.activeElement === prevRef.current) nextRef.current?.focus()
    if (settled === n - 1 && document.activeElement === nextRef.current) prevRef.current?.focus()
  }, [settled, n])

  const go = (i: number) => {
    const target = Math.min(n - 1, Math.max(0, i))
    pending.current = target
    setActive(target)
    scrollToIndex(target, true)
  }

  return (
    <section className="lg-carousel" aria-roledescription="carrusel" aria-labelledby="ruta-h">
      <h2 id="ruta-h" className="sr-only">Tu liga y las demás de La Ruta</h2>
      <ol ref={trackRef} className="lg-track" tabIndex={0} aria-label="Ligas, de la más baja a la más alta">
        {leagues.map((l, i) => {
          const isCurrent = l.tier === current
          const reached = l.tier <= current || earnedTiers.has(l.tier)
          return (
            <li key={l.tier} className={`lg-slide${reached ? '' : ' is-locked'}`} style={{ background: sky(l.tier) }}
              role="group" aria-roledescription="liga" aria-label={`${i + 1} de ${n}`} aria-current={isCurrent ? 'step' : undefined}>
              <img src={badgeImage(LEAGUE_EMBLEMS[l.tier])} alt="" width={168} height={168} loading={isCurrent ? 'eager' : 'lazy'} decoding="async" className="lg-slide-emblem" />
              <p className="lg-slide-kicker">Liga {l.tier} de {n} · {l.habitat}</p>
              <h3 className="lg-slide-name">{l.name}</h3>
              <p className="lg-slide-state">
                {isCurrent ? <span className="lg-chip is-here">Estás aquí</span>
                  : reached ? <span className="lg-chip">Ya pasaste por aquí</span>
                  : <span className="lg-chip is-locked">Por alcanzar</span>}
              </p>
              <p className="lg-slide-desc">{l.description}</p>
            </li>
          )
        })}
      </ol>
      <div className="lg-nav">
        <button ref={prevRef} type="button" className="lg-arrow" onClick={() => go(nearest() - 1)} disabled={settled === 0} aria-label="Liga anterior">‹</button>
        <nav className="lg-markers" aria-label="Elegir una liga">
          {leagues.map((l, i) => (
            <button key={l.tier} type="button" className={`lg-marker${l.tier === current ? ' is-mine' : ''}`} onClick={() => go(i)}
              aria-label={`Ver la Liga ${l.name}${l.tier === current ? ' (estás aquí)' : ''}`} aria-current={i === active ? 'true' : undefined}>
              <img src={miniBadge(LEAGUE_EMBLEMS[l.tier])} alt="" width={34} height={34} loading="lazy" decoding="async"
                style={l.tier <= current || earnedTiers.has(l.tier) ? undefined : { filter: 'grayscale(1)', opacity: 0.55 }} />
            </button>
          ))}
        </nav>
        <button ref={nextRef} type="button" className="lg-arrow" onClick={() => go(nearest() + 1)} disabled={settled === n - 1} aria-label="Liga siguiente">›</button>
      </div>
      <p className="sr-only" role="status" aria-live="polite">{status}</p>
    </section>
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
