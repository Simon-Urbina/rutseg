import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { notifyProgress } from '../lib/celebrate'

/** Reto del día (§10): una pregunta de tus cursos, una por día; 20 XP si aciertas, 5 si no. */
interface Challenge {
  available: boolean
  xp: { correct: number; wrong: number }
  answered?: boolean
  question?: {
    id: string
    text: string
    options: { id: string; text: string }[]
    lab: { title: string; courseTitle: string; path: string }
  }
  result?: {
    selectedOptionId: string | null
    isCorrect: boolean
    xpEarned: number
    correctOptionId: string | null
    explanation: string
  }
}

export default function DailyChallengeCard({ isDark }: { isDark: boolean }) {
  const [data, setData] = useState<Challenge | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get<Challenge>('/api/users/me/challenge').then(setData).catch(err => setError(err.message))
  }, [])

  const text = isDark ? '#EEF3FC' : '#0A1545'
  const muted = isDark ? '#7B9FE8' : '#2451C8'
  const kicker = isDark ? '#F5C500' : '#8A7000'
  const good = isDark ? '#52ad70' : '#2E7D46'
  const bad = isDark ? '#E07A7A' : '#B42318'
  const border = isDark ? 'rgba(123,159,232,0.25)' : 'rgba(26,63,150,0.18)'

  if (error && !data) return <p className="text-[0.8125rem]" style={{ color: muted }}>No se pudo cargar el reto del día: {error}</p>
  if (!data) return null
  if (!data.available || !data.question) return null

  const q = data.question
  const r = data.result

  const answer = async () => {
    if (!selected) return
    setSending(true)
    setError('')
    try {
      setData(await api.post<Challenge>('/api/users/me/challenge', { questionId: q.id, optionId: selected }))
      notifyProgress()
    } catch (err: any) {
      setError(err.message)
    } finally {
      setSending(false)
    }
  }

  return (
    <section className="hud-panel p-7 animate-fade-up-2" aria-labelledby="reto-del-dia">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
        <h2 id="reto-del-dia" className="font-mono text-[0.625rem] tracking-[0.2em] uppercase font-semibold" style={{ color: kicker }}>
          Reto del día · {data.xp.correct} XP
        </h2>
        <span className="text-[0.75rem]" style={{ color: muted }}>
          De <Link to={q.lab.path} className="underline">{q.lab.title}</Link> · {q.lab.courseTitle}
        </span>
      </div>
      <p className="text-[1rem] font-medium mb-4" style={{ color: text }}>{q.text}</p>

      <fieldset disabled={!!r || sending} className="space-y-2">
        <legend className="sr-only">Opciones</legend>
        {q.options.map(o => {
          const isCorrect = r && o.id === r.correctOptionId
          const isWrongPick = r && !r.isCorrect && o.id === r.selectedOptionId
          const chosen = r ? o.id === r.selectedOptionId : o.id === selected
          return (
            <label
              key={o.id}
              className="flex items-start gap-3 rounded-lg border px-4 py-3 cursor-pointer text-[0.875rem]"
              style={{
                color: text,
                borderColor: isCorrect ? good : isWrongPick ? bad : chosen ? '#2596be' : border,
                background: isCorrect ? (isDark ? 'rgba(82,173,112,0.10)' : 'rgba(46,125,70,0.06)') : 'transparent',
              }}
            >
              <input
                type="radio"
                name="reto"
                className="mt-1"
                checked={chosen}
                onChange={() => setSelected(o.id)}
              />
              <span className="flex-1">{o.text}</span>
              {isCorrect && <span className="font-mono text-[0.75rem]" style={{ color: good }}>✓ correcta</span>}
              {isWrongPick && <span className="font-mono text-[0.75rem]" style={{ color: bad }}>✗ tu respuesta</span>}
            </label>
          )
        })}
      </fieldset>

      {!r ? (
        <div className="flex flex-wrap items-center gap-4 mt-4">
          <button type="button" onClick={answer} disabled={!selected || sending} className="btn-neon px-5 py-2.5 rounded-lg text-[0.875rem] disabled:opacity-40">
            {sending ? 'Revisando…' : 'Responder'}
          </button>
          <span className="text-[0.75rem]" style={{ color: muted }}>
            Un intento por día: {data.xp.correct} XP si aciertas, {data.xp.wrong} XP si no.
          </span>
        </div>
      ) : (
        <div className="mt-4 space-y-2" role="status" aria-live="polite">
          <p className="font-semibold text-[0.875rem]" style={{ color: r.isCorrect ? good : bad }}>
            {r.isCorrect ? `¡Correcto! +${r.xpEarned} XP` : `No era esa. +${r.xpEarned} XP por intentarlo`}
          </p>
          <p className="text-[0.8125rem]" style={{ color: muted }}>{r.explanation}</p>
          <p className="text-[0.75rem]" style={{ color: muted }}>Mañana hay otro reto.</p>
        </div>
      )}
      {error && data && <p className="text-[0.8125rem] mt-3" style={{ color: bad }}>{error}</p>}
    </section>
  )
}
