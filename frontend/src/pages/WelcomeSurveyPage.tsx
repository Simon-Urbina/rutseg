import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTheme } from '../context/ThemeContext'
import { useAuth } from '../context/AuthContext'
import { api } from '../lib/api'
import Header from '../components/Header'
import Footer from '../components/Footer'
import { STUDIES, INTERESTS, LEVELS, COURSES, recommend, type Studies, type Interest, type Level } from '../lib/survey'

/** Test de perfil al terminar el registro (§10): 3 preguntas, se puede saltar. */
export default function WelcomeSurveyPage() {
  const { theme } = useTheme()
  const { user } = useAuth()
  const navigate = useNavigate()
  const isDark = theme === 'dark'
  const [studies, setStudies] = useState<Studies | null>(null)
  const [interest, setInterest] = useState<Interest | null>(null)
  const [level, setLevel] = useState<Level | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  const text = isDark ? '#EEF3FC' : '#0A1545'
  const muted = isDark ? '#7B9FE8' : '#2451C8'
  const border = isDark ? 'rgba(123,159,232,0.25)' : 'rgba(26,63,150,0.18)'

  const save = async (skipped: boolean) => {
    setSaving(true)
    setError('')
    try {
      await api.put('/api/users/me/survey', skipped ? { skipped: true } : { studies, interest, level })
      if (skipped) navigate('/dashboard')
      else setDone(true)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const group = <T extends string>(legend: string, opts: { id: T; label: string }[], value: T | null, set: (v: T) => void) => (
    <fieldset className="space-y-2">
      <legend className="font-semibold text-[1rem] mb-3" style={{ color: text }}>{legend}</legend>
      {opts.map(o => (
        <label
          key={o.id}
          className="flex items-center gap-3 rounded-lg border px-4 py-3 cursor-pointer text-[0.875rem]"
          style={{ color: text, borderColor: value === o.id ? '#2596be' : border, background: value === o.id ? 'rgba(37,150,190,0.08)' : 'transparent' }}
        >
          <input type="radio" name={legend} checked={value === o.id} onChange={() => set(o.id)} />
          {o.label}
        </label>
      ))}
    </fieldset>
  )

  const rec = done && interest && level ? recommend(interest, level) : null

  return (
    <div className="min-h-screen flex flex-col" style={{ background: isDark ? '#060D1F' : '#EEF3FC' }}>
      <Header />
      <main id="contenido" tabIndex={-1} className="flex-1 w-full max-w-2xl mx-auto px-4 py-12">
        {!rec ? (
          <div className="hud-panel p-8 space-y-8">
            <div>
              <p className="font-mono text-[0.6875rem] tracking-[0.2em] uppercase mb-2" style={{ color: muted }}>// bienvenida</p>
              <h1 className="font-display text-[1.75rem] mb-2" style={{ color: text }}>
                Hola{user ? `, ${user.username}` : ''}. ¿Por dónde empezamos?
              </h1>
              <p className="text-[0.875rem]" style={{ color: muted }}>
                Tres preguntas para recomendarte una ruta. Las respuestas solo se usan para eso y, sin tu nombre, para saber quién usa RutSeg.
              </p>
            </div>
            {group('¿Qué estudias?', STUDIES, studies, setStudies)}
            {group('¿Qué te interesa más?', INTERESTS, interest, setInterest)}
            {group('¿Cuánto sabes de ciberseguridad?', LEVELS, level, setLevel)}
            {error && <p className="text-[0.8125rem]" style={{ color: '#E07A7A' }}>{error}</p>}
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                className="btn-neon px-6 py-3 rounded-lg text-[0.9375rem] disabled:opacity-40"
                disabled={!studies || !interest || !level || saving}
                onClick={() => save(false)}
              >
                {saving ? 'Guardando…' : 'Ver mi ruta'}
              </button>
              <button type="button" className="text-[0.875rem] underline" style={{ color: muted }} disabled={saving} onClick={() => save(true)}>
                Saltar por ahora
              </button>
            </div>
          </div>
        ) : (
          <div className="hud-panel p-8 space-y-6" role="status">
            <p className="font-mono text-[0.6875rem] tracking-[0.2em] uppercase" style={{ color: muted }}>// tu ruta</p>
            <h1 className="font-display text-[1.75rem]" style={{ color: text }}>Empieza por {COURSES[rec.first]}</h1>
            <p className="text-[0.9375rem]" style={{ color: muted }}>{rec.why}</p>
            <p className="text-[0.875rem]" style={{ color: muted }}>Después: <strong style={{ color: text }}>{COURSES[rec.then]}</strong>.</p>
            <div className="flex flex-wrap gap-4">
              <Link to={`/courses/${rec.first}`} className="btn-neon px-6 py-3 rounded-lg text-[0.9375rem]">Ir al curso →</Link>
              <Link to="/dashboard" className="btn-ghost-light px-6 py-3 rounded-lg text-[0.9375rem]">Ver todos los cursos</Link>
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  )
}
