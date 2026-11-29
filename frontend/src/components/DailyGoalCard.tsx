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

function ShieldIcon({ color, filled }: { color: string; filled: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill={filled ? color : 'none'} stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z" />
    </svg>
  )
}

function FlameIcon({ color }: { color: string }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 2c1 3.5-1.5 5.5-1.5 8a2.5 2.5 0 0 0 5 0c0-1-.5-2-1-2.5 2.5 1 4.5 3.8 4.5 7A7 7 0 0 1 5 14.5C5 9.5 9.5 7 12 2z" />
    </svg>
  )
}

export default function DailyGoalCard({ isDark }: { isDark: boolean }) {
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
    } catch (err: any) {
      setError(err.message)
    } finally {
      setSavingGoal(null)
    }
  }

  const text = isDark ? '#EEF3FC' : '#0A1545'
  const muted = isDark ? '#8AA6EA' : '#2451C8'
  const kicker = isDark ? '#7290DC' : '#1A3F96'
  const flame = isDark ? '#F5C500' : '#7A6500'
  const cian = isDark ? '#2596be' : '#17698A'
  const emptyCell = isDark ? 'rgba(26,63,150,0.18)' : 'rgba(26,63,150,0.08)'
  const practicedCell = isDark ? 'rgba(37,150,190,0.45)' : 'rgba(37,150,190,0.35)'
  const shield = isDark ? '#8FB3FF' : '#1A3F96'
  const protectedCell = isDark ? 'rgba(143,179,255,0.28)' : 'rgba(26,63,150,0.22)'

  if (error && !data) {
    return <p className="text-[0.8125rem]" style={{ color: muted }}>No se pudo cargar tu racha: {error}</p>
  }

  const today = data?.today
  const goal = data?.goal ?? 50
  const pct = today ? Math.min(100, Math.round((today.xp / goal) * 100)) : 0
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
    <section className="hud-panel p-7 animate-fade-up-2" aria-label="Racha y meta diaria">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 [&>*]:min-w-0">
        {/* Racha */}
        <div>
          <p className="font-mono text-[0.625rem] tracking-[0.2em] uppercase font-semibold mb-3" style={{ color: flame }}>
            Racha
          </p>
          <div className="flex items-center gap-3">
            <FlameIcon color={flame} />
            <p className="num-display text-5xl font-bold leading-none" style={{ color: text }}>
              {streak ? streak.current : '—'}
            </p>
            <span className="font-mono text-sm" style={{ color: muted }}>
              {streak?.current === 1 ? 'día' : 'días'}
            </span>
          </div>
          <p className="text-[0.8125rem] mt-3" style={{ color: muted }}>{streakHint}</p>
          {streak && (
            <p className="font-mono text-[0.6875rem] mt-1" style={{ color: kicker }}>
              Récord: {streak.longest} {streak.longest === 1 ? 'día' : 'días'}
            </p>
          )}
          {streak && (
            <div
              className="flex items-center gap-1.5 mt-3"
              title={`Cada ${streak.freezeEvery} días de racha ganas un protector (máximo ${streak.maxFreezes}). Si un día no practicas, cubre ese día y la racha sigue.`}
            >
              {Array.from({ length: streak.maxFreezes }, (_, i) => (
                <ShieldIcon key={i} color={shield} filled={i < streak.freezes} />
              ))}
              <span className="text-[0.75rem] ml-1" style={{ color: muted }}>
                {streak.freezes === 0
                  ? `Protector de racha: gana uno cada ${streak.freezeEvery} días seguidos`
                  : `${streak.freezes} ${streak.freezes === 1 ? 'protector guardado' : 'protectores guardados'}`}
              </span>
            </div>
          )}
          {data?.league && (
            <Link
              to="/ligas"
              className="inline-flex items-center gap-2 mt-4 text-[0.8125rem] font-medium hover:underline"
              style={{ color: text }}
            >
              <span className="w-2.5 h-2.5 rounded-full" style={{ background: leagueAccent(data.league.tier) }} aria-hidden="true" />
              Liga {data.league.name} · {data.league.habitat} →
            </Link>
          )}
        </div>

        {/* Meta de hoy */}
        <div>
          <p className="font-mono text-[0.625rem] tracking-[0.2em] uppercase font-semibold mb-3" style={{ color: cian }}>
            Meta de hoy
          </p>
          <p className="num-display text-3xl font-bold leading-none" style={{ color: text }}>
            {today ? today.xp : '—'}
            <span className="font-mono text-sm ml-2" style={{ color: muted }}>/ {goal} XP</span>
          </p>
          <div
            className="h-2 rounded-full mt-3 overflow-hidden"
            style={{ background: emptyCell }}
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={goal}
            aria-valuenow={today?.xp ?? 0}
            aria-label="Progreso de la meta diaria"
          >
            <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, background: cian }} />
          </div>
          <p className="text-[0.8125rem] mt-2" style={{ color: muted }}>
            {!today ? '' : today.goalMet ? '¡Meta cumplida! 🎯' : `Te faltan ${goal - today.xp} XP.`}
          </p>
          {data && (
            <p className="text-[0.6875rem] mt-1" style={{ color: kicker }}>
              +{data.xpRules.quiz} quiz · +{data.xpRules.activity} actividad de terminal · +{data.xpRules.labCompleted} lab aprobado
            </p>
          )}
          <div className="flex flex-wrap gap-2 mt-4" role="group" aria-label="Elegir meta diaria">
            {(data?.goalOptions ?? [20, 50, 100]).map(option => (
              <button
                key={option}
                type="button"
                onClick={() => changeGoal(option)}
                disabled={!data || savingGoal !== null}
                aria-pressed={option === goal}
                className={`${option === goal ? 'btn-neon' : 'btn-ghost-light'} px-3 py-1.5 rounded-lg text-[0.75rem] disabled:opacity-60`}
                title={`${option} XP por día`}
              >
                {savingGoal === option ? '…' : (
                  <>
                    {GOAL_LABELS[option] ?? ''}
                    <span className="block font-mono text-[0.6875rem] opacity-80">{option} XP</span>
                  </>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Últimas 4 semanas */}
        <div>
          <p className="font-mono text-[0.625rem] tracking-[0.2em] uppercase font-semibold mb-3" style={{ color: kicker }}>
            Últimas 4 semanas
          </p>
          <div className="grid grid-cols-7 gap-1.5 max-w-[240px]">
            {(data?.days ?? Array.from({ length: 28 }, () => null)).map((d, i) => {
              const bg = !d ? emptyCell : d.goalMet ? cian : d.xp > 0 ? practicedCell : d.protected ? protectedCell : emptyCell
              const label = !d ? '' : d.protected && d.xp === 0
                ? `${formatDay(d.day)}: cubierto por un protector de racha`
                : `${formatDay(d.day)}: ${d.xp} XP${d.goalMet ? ' (meta cumplida)' : ''}`
              const isToday = d && today && d.day === today.day
              return (
                <div
                  key={d?.day ?? i}
                  className="aspect-square rounded-[4px]"
                  style={{ background: bg, outline: isToday ? `2px solid ${flame}` : undefined, outlineOffset: 1 }}
                  title={label}
                  aria-label={label}
                  role="img"
                />
              )
            })}
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-3 text-[0.6875rem]" style={{ color: muted }}>
            <span className="flex items-center gap-1"><span className="inline-block w-2.5 h-2.5 rounded-[3px]" style={{ background: emptyCell }} />Sin actividad</span>
            <span className="flex items-center gap-1"><span className="inline-block w-2.5 h-2.5 rounded-[3px]" style={{ background: practicedCell }} />Practicaste</span>
            <span className="flex items-center gap-1"><span className="inline-block w-2.5 h-2.5 rounded-[3px]" style={{ background: cian }} />Meta</span>
            {data?.days.some(d => d.protected && d.xp === 0) && (
              <span className="flex items-center gap-1"><span className="inline-block w-2.5 h-2.5 rounded-[3px]" style={{ background: protectedCell }} />Protegido</span>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
