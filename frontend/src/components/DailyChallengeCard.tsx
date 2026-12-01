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

/** Reto del día en el panel. Usa la paleta de las páginas de estudiante. */
export default function DailyChallengeCard() {
  const [data, setData] = useState<Challenge | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get<Challenge>('/api/users/me/challenge').then(setData).catch(err => setError(err.message))
  }, [])

  if (error && !data) return <p className="st-note" data-tone="warn">No se pudo cargar el reto del día: {error}</p>
  if (!data || !data.available || !data.question) return null

  const q = data.question
  const r = data.result

  const answer = async () => {
    if (!selected) return
    setSending(true)
    setError('')
    try {
      setData(await api.post<Challenge>('/api/users/me/challenge', { questionId: q.id, optionId: selected }))
      notifyProgress()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSending(false)
    }
  }

  return (
    <section aria-labelledby="reto-del-dia">
      <h2 id="reto-del-dia" className="st-h2">Reto del día</h2>
      <p className="st-muted text-[0.9rem] mt-1 mb-4">
        Una pregunta de <Link to={q.lab.path} className="st-link">{q.lab.title}</Link> ({q.lab.courseTitle}).
      </p>
      <p className="text-[1.05rem] font-semibold mb-3">{q.text}</p>

      <fieldset disabled={!!r || sending} className="space-y-2">
        <legend className="sr-only">Opciones</legend>
        {q.options.map(o => {
          const isCorrect = r && o.id === r.correctOptionId
          const isWrongPick = r && !r.isCorrect && o.id === r.selectedOptionId
          const chosen = r ? o.id === r.selectedOptionId : o.id === selected
          return (
            <label key={o.id} className={`st-option${isCorrect ? ' is-right' : isWrongPick ? ' is-wrong' : ''}`}>
              <input type="radio" name="reto" checked={chosen} onChange={() => setSelected(o.id)} />
              <span className="flex-1">{o.text}</span>
              {isCorrect && <span className="st-good text-[0.85rem] font-semibold">Correcta</span>}
              {isWrongPick && <span className="st-bad text-[0.85rem] font-semibold">Tu respuesta</span>}
            </label>
          )
        })}
      </fieldset>

      {!r ? (
        <div className="flex flex-wrap items-center gap-4 mt-4">
          <button type="button" onClick={answer} disabled={!selected || sending} className="btn-neon st-btn-sm disabled:opacity-50">
            {sending ? 'Revisando…' : 'Responder'}
          </button>
          <span className="text-[0.88rem] st-muted">Un intento por día: {data.xp.correct} XP si aciertas, {data.xp.wrong} si no.</span>
        </div>
      ) : (
        <div className="mt-4 space-y-2" role="status" aria-live="polite">
          <p className={`font-semibold m-0 ${r.isCorrect ? 'st-good' : 'st-bad'}`}>
            {r.isCorrect ? `¡Correcto! +${r.xpEarned} XP` : `No era esa. +${r.xpEarned} XP por intentarlo`}
          </p>
          <p className="st-muted text-[0.95rem] m-0">{r.explanation}</p>
          <p className="st-muted text-[0.88rem] m-0">Mañana hay otro reto.</p>
        </div>
      )}
      {error && data && <p className="st-bad text-[0.9rem] mt-3" role="alert">{error}</p>}
    </section>
  )
}
