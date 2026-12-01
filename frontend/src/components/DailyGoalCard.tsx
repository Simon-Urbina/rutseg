import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { PROGRESS_EVENT } from '../lib/celebrate'
import { leagueAccent } from '../lib/leagues'

interface DailyDay {
  day: string
  xp: number
  quizzes: number
  activities: number
  labsCompleted: number
  goalMet: boolean
  protected: boolean
}

interface DailyProgress {
  goal: number
  goalOptions: number[]
  xpRules: { quiz: number; activity: number; labCompleted: number }
  today: DailyDay
  streak: {
    current: number
    longest: number
    activeToday: boolean
    freezes: number
    freezesPending: number
    freezeEvery: number
    maxFreezes: number
  }
  days: DailyDay[]
  league: { tier: number; name: string; habitat: string } | null
}

const GOAL_LABELS: Record<number, string> = { 20: 'Relajada', 50: 'Normal', 100: 'Intensa' }

function formatDay(day: string) {
  // Mediodía para que la zona horaria del navegador no corra la fecha un día.
  return new Date(`${day}T12:00:00`).toLocaleDateString('es-CO', { weekday: 'short', day: 'numeric', month: 'short' })
}

function ShieldIcon({ filled }: { filled: boolean }) {
  const color = 'var(--ex-cyan)'
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill={filled ? color : 'none'} stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z" />
    </svg>
  )
}

function FlameIcon() {
  const color = 'var(--ex-gold)'
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 2c1 3.5-1.5 5.5-1.5 8a2.5 2.5 0 0 0 5 0c0-1-.5-2-1-2.5 2.5 1 4.5 3.8 4.5 7A7 7 0 0 1 5 14.5C5 9.5 9.5 7 12 2z" />
    </svg>
  )
}

/** Racha, meta de hoy y las últimas 4 semanas (panel). Usa la paleta de las páginas de estudiante. */
export default function DailyGoalCard() {
  const [data, setData] = useState<DailyProgress | null>(null)
  const [error, setError] = useState('')
  const [savingGoal, setSavingGoal] = useState<number | null>(null)

  useEffect(() => {
    const load = () => api.get<DailyProgress>('/api/users/me/daily').then(setData).catch(err => setError(err.message))
    load()
    // Se actualiza cuando ganas XP en la misma página (p. ej. el reto del día)
    window.addEventListener(PROGRESS_EVENT, load)
    return () => window.removeEventListener(PROGRESS_EVENT, load)
  }, [])

  const changeGoal = async (goal: number) => {
    if (!data || goal === data.goal) return
    setSavingGoal(goal)
    try {
      setData(await api.put<DailyProgress>('/api/users/me/daily-goal', { dailyGoalXp: goal }))
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSavingGoal(null)
    }
  }

  if (error && !data) {
    return <p className="st-note" data-tone="warn">No se pudo cargar tu racha: {error}</p>
  }

  const today = data?.today
  const goal = data?.goal ?? 50
  const streak = data?.streak

  const streakHint = !streak
    ? ''
    : streak.activeToday
      ? 'Hoy ya sumaste: tu racha está a salvo.'
      : streak.freezesPending > 0
        ? `Te perdiste ${streak.freezesPending === 1 ? 'un día' : `${streak.freezesPending} días`}: practica hoy y ${streak.freezesPending === 1 ? 'un protector lo cubre' : 'tus protectores los cubren'}.`
        : streak.current > 0
          ? 'Practica hoy para no perderla.'
          : 'Empieza hoy tu racha.'

  return (
    <section aria-labelledby="racha-h" className="st-daily">
      <h2 id="racha-h" className="st-h2 flex items-center gap-2">
        <FlameIcon />
        {streak ? (streak.current === 0 ? 'Sin racha todavía' : `Racha de ${streak.current} ${streak.current === 1 ? 'día' : 'días'}`) : 'Tu racha'}
      </h2>
      <p className="st-muted mt-2 mb-0">
        {streakHint}{streak && streak.longest > 0 ? ` Récord: ${streak.longest} ${streak.longest === 1 ? 'día' : 'días'}.` : ''}
      </p>
      {streak && (
        <p
          className="flex items-center gap-1.5 mt-2 mb-0 text-[0.9rem] st-muted"
          title={`Cada ${streak.freezeEvery} días de racha ganas un protector (máximo ${streak.maxFreezes}). Si un día no practicas, cubre ese día y la racha sigue.`}
        >
          {Array.from({ length: streak.maxFreezes }, (_, i) => <ShieldIcon key={i} filled={i < streak.freezes} />)}
          <span className="ml-1">
            {streak.freezes === 0
              ? `Ganas un protector de racha cada ${streak.freezeEvery} días seguidos`
              : `${streak.freezes} ${streak.freezes === 1 ? 'protector de racha guardado' : 'protectores de racha guardados'}`}
          </span>
        </p>
      )}
      {data?.league && (
        <p className="mt-2 mb-0">
          <Link to="/ligas" className="st-link inline-flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full" style={{ background: leagueAccent(data.league.tier) }} aria-hidden="true" />
            Liga {data.league.name}, {data.league.habitat}
          </Link>
        </p>
      )}

      <h3 className="st-daily-h3">Meta de hoy</h3>
      <p className="m-0"><b className="text-[1.5rem]">{today ? today.xp : 0}</b> <span className="st-muted">de {goal} XP</span></p>
      <progress className={`st-bar mt-2${today?.goalMet ? ' is-done' : ''}`} value={Math.min(today?.xp ?? 0, goal)} max={goal} aria-label="Meta de hoy" />
      <p className="st-muted text-[0.9rem] mt-2 mb-0">
        {!today ? '' : today.goalMet ? 'Meta cumplida.' : `Te faltan ${goal - today.xp} XP.`}
        {data ? ` Ganas ${data.xpRules.quiz} por pregunta, ${data.xpRules.activity} por actividad y ${data.xpRules.labCompleted} por lab aprobado.` : ''}
      </p>
      <div className="st-chips mt-3" role="group" aria-label="Elegir meta diaria">
        {(data?.goalOptions ?? [20, 50, 100]).map(option => (
          <button key={option} type="button" className="st-chip" onClick={() => changeGoal(option)} disabled={!data || savingGoal !== null} aria-pressed={option === goal}>
            {savingGoal === option ? 'Guardando…' : `${GOAL_LABELS[option] ?? 'Meta'}: ${option} XP`}
          </button>
        ))}
      </div>

      <h3 className="st-daily-h3">Últimas 4 semanas</h3>
      <div className="grid grid-cols-7 gap-1.5 max-w-[240px]">
        {(data?.days ?? Array.from({ length: 28 }, () => null)).map((d, i) => {
          const kind = !d ? 'empty' : d.goalMet ? 'goal' : d.xp > 0 ? 'practiced' : d.protected ? 'protected' : 'empty'
          const label = !d ? '' : d.protected && d.xp === 0
            ? `${formatDay(d.day)}: cubierto por un protector de racha`
            : `${formatDay(d.day)}: ${d.xp} XP${d.goalMet ? ' (meta cumplida)' : ''}`
          const isToday = d && today && d.day === today.day
          return <div key={d?.day ?? i} className={`st-day is-${kind}${isToday ? ' is-today' : ''}`} title={label} aria-label={label} role="img" />
        })}
      </div>
      <ul className="st-legend" aria-hidden="true">
        <li><span className="st-day is-empty" />Sin actividad</li>
        <li><span className="st-day is-practiced" />Practicaste</li>
        <li><span className="st-day is-goal" />Meta</li>
        {data?.days.some(d => d.protected && d.xp === 0) && <li><span className="st-day is-protected" />Protegido</li>}
      </ul>
    </section>
  )
}
