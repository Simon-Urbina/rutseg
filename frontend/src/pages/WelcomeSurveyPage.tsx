import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { api } from '../lib/api'
import { StudentShell } from './student/ui'
import { STUDIES, INTERESTS, LEVELS, COURSES, recommend, type Studies, type Interest, type Level } from '../lib/survey'

/** Test de perfil al terminar el registro (§10): 3 preguntas, se puede saltar. */
export default function WelcomeSurveyPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [studies, setStudies] = useState<Studies | null>(null)
  const [interest, setInterest] = useState<Interest | null>(null)
  const [level, setLevel] = useState<Level | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  const save = async (skipped: boolean) => {
    setSaving(true)
    setError('')
    try {
      await api.put('/api/users/me/survey', skipped ? { skipped: true } : { studies, interest, level })
      if (skipped) navigate('/dashboard')
      else setDone(true)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  const group = <T extends string>(name: string, legend: string, opts: { id: T; label: string }[], value: T | null, set: (v: T) => void) => (
    <fieldset className="st-section" style={{ marginTop: '2rem', border: 0, padding: 0 }}>
      <legend className="st-h2 mb-3" style={{ fontSize: '1.2rem' }}>{legend}</legend>
      <div className="grid gap-2">
        {opts.map(o => (
          <label key={o.id} className="st-option">
            <input type="radio" name={name} checked={value === o.id} onChange={() => set(o.id)} />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )

  const rec = done && interest && level ? recommend(interest, level) : null

  return (
    <StudentShell>
      <div className="st-narrow">
        {!rec ? (
          <>
            <p className="st-kicker">Bienvenida</p>
            <h1 className="st-h1">Hola{user ? `, ${user.username}` : ''}. ¿Por dónde empezamos?</h1>
            <p className="st-lead">Tres preguntas para recomendarte una ruta. Las respuestas solo se usan para eso y, sin tu nombre, para saber quién usa RutSeg.</p>
            {group('studies', '¿Qué estudias?', STUDIES, studies, setStudies)}
            {group('interest', '¿Qué te interesa más?', INTERESTS, interest, setInterest)}
            {group('level', '¿Cuánto sabes de ciberseguridad?', LEVELS, level, setLevel)}
            {error && <p className="st-error mt-4" role="alert">{error}</p>}
            <div className="st-actions">
              <button type="button" className="btn-neon st-btn-sm disabled:opacity-40" disabled={!studies || !interest || !level || saving} onClick={() => save(false)}>
                {saving ? 'Guardando…' : 'Ver mi ruta'}
              </button>
              <button type="button" className="st-text-btn" disabled={saving} onClick={() => save(true)}>Saltar por ahora</button>
            </div>
          </>
        ) : (
          <div role="status">
            <p className="st-kicker">Tu ruta</p>
            <h1 className="st-h1">Empieza por {COURSES[rec.first]}</h1>
            <p className="st-lead">{rec.why}</p>
            <p className="st-muted mt-3">Después: <b className="text-[color:var(--ex-text)]">{COURSES[rec.then]}</b>.</p>
            <div className="st-actions">
              <Link to={`/courses/${rec.first}`} className="btn-neon st-btn-sm">Ir al curso</Link>
              <Link to="/cursos" className="btn-ghost-light st-btn-sm">Ver todos los cursos</Link>
            </div>
          </div>
        )}
      </div>
    </StudentShell>
  )
}
