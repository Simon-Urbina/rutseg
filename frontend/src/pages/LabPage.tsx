import { useEffect, useMemo, useRef, useState } from 'react'
import { notifyProgress } from '../lib/celebrate'
import useSound from 'use-sound'
import { useSoundsMuted } from '../lib/a11y'
import risingPercent from '../sounds/rising-percent.wav'
import labFail from '../sounds/lab-fail.wav'
import labSuccess from '../sounds/success.wav'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { setLabChatContext } from '../lib/labChatContext'
import { useTheme } from '../context/ThemeContext'
import { api } from '../lib/api'
import { useDialog } from '../lib/useDialog'
import { LogoIcon } from '../components/Logo'
import { Sparkles } from '../components/Sparkles'
import { SimpleMarkdown, mdToTerminalLines, extractCommand } from '../components/Markdown'
import InteractiveActivityPanel from '../components/activities/InteractiveActivityPanel'
import type { ActivityType } from '../components/activities/types'
import { trackEvent, useLabTimer } from '../lib/events'
import { splitAtPractice } from './student/practice'
import { neighbours } from './student/outline'
import { useCourseOutline } from './student/useCourseOutline'
import { Crumbs, StudentShell } from './student/ui'
import { plural } from './student/labels'
import LabOutline from './lab/LabOutline'
import PracticeActivity from './lab/PracticeActivity'
import QuizQuestion from './lab/QuizQuestion'
import './lab/lab.css'

// ─── Types ────────────────────────────────────────────────────────────────────

interface LabData {
  lab: {
    id: string; slug: string; title: string; contentMarkdown: string
    estimatedMinutes: number; points: number; quizQuestionsRequired: number
    ethicsNotice?: boolean
  }
  questions: Question[]
  progress: LabProgress | null
}

interface Question {
  id: string; questionOrder: number
  questionType: 'multiple_choice' | 'activity_response'
  questionText: string
  options: { id: string; optionOrder: number; optionText: string }[]
  activity: Activity | null
}

interface Activity {
  id: string; title: string; instructionsMarkdown: string
  activityType?: ActivityType
  config?: Record<string, unknown>
  isCompleted: boolean; generatedResponse: string | null
}

interface LabProgress {
  status: string; attemptsCount: number
  bestScorePercent: number; completedAt: string | null
}

interface SubmissionResult {
  attemptNumber: number; correctAnswersCount: number
  totalQuestions: number; scorePercent: number; pointsEarned: number
}

// Respuestas de opción múltiple sin enviar, guardadas en el navegador por lab
// (si sales del lab antes de enviar, al volver siguen ahí). Vencen a los 14 días.
const DRAFT_TTL_MS = 14 * 24 * 60 * 60 * 1000
const draftKey = (labId: string) => `lab_draft_${labId}`

function loadDraft(labId: string): Record<string, QuestionState> {
  try {
    const raw = localStorage.getItem(draftKey(labId))
    if (!raw) return {}
    const { savedAt, states } = JSON.parse(raw) as { savedAt: number; states: Record<string, QuestionState> }
    if (Date.now() - savedAt > DRAFT_TTL_MS) { localStorage.removeItem(draftKey(labId)); return {} }
    return states ?? {}
  } catch { return {} }
}

function saveDraft(labId: string, states: Record<string, QuestionState>) {
  try {
    if (Object.keys(states).length === 0) localStorage.removeItem(draftKey(labId))
    else localStorage.setItem(draftKey(labId), JSON.stringify({ savedAt: Date.now(), states }))
  } catch { /* sin almacenamiento: no pasa nada */ }
}

function clearDraft(labId: string) {
  try { localStorage.removeItem(draftKey(labId)) } catch { /* nada */ }
}

interface QuestionState {
  selectedOptionId?: string
  generatedResponse?: string  // correct answer from terminal
  responseText?: string       // what the user typed/pasted
  checked?: boolean
  isCorrect?: boolean
  correctOptionId?: string | null
  explanation?: string
}

interface SubmissionHistory {
  attemptNumber: number
  scorePercent: number
  correctAnswersCount: number
  submittedAt: string
}

function formatDate(iso: string): string {
  const d = new Date(iso)
  const month = d.toLocaleDateString('es-CO', { month: 'long' })
  return `${d.getFullYear()} - ${d.getDate()} de ${month}`
}

// ─── Terminal side panel ──────────────────────────────────────────────────────

type HLine = { type: 'heading' | 'text' | 'code' | 'blank' | 'input' | 'output' | 'success' | 'error'; text: string }

function TerminalPanel({
  activity, questionId, isDark, onClose, onComplete,
}: {
  activity: Activity; questionId: string; isDark: boolean
  onClose: () => void
  onComplete: (questionId: string, generatedResponse: string) => void
}) {
  // Salida simulada del comando (config.output). Si no hay, se muestra el código de la actividad.
  const simOutput: string | null = typeof activity.config?.output === 'string' && activity.config.output.trim() ? activity.config.output : null
  const [history, setHistory] = useState<HLine[]>(() => {
    const init: HLine[] = [
      { type: 'heading', text: 'RutSeg — Terminal Simulado' },
      { type: 'blank', text: '' },
      ...mdToTerminalLines(activity.instructionsMarkdown),
      { type: 'blank', text: '' },
    ]
    if (activity.isCompleted && simOutput) {
      init.push({ type: 'success', text: '// Actividad ya completada — esto respondió el comando:' })
      for (const l of simOutput.split('\n')) init.push({ type: 'output', text: l })
    } else if (activity.isCompleted && activity.generatedResponse) {
      init.push({ type: 'success', text: '// Actividad ya completada — respuesta registrada:' })
      for (const l of activity.generatedResponse.split('\n')) init.push({ type: 'output', text: l })
    }
    return init
  })
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(activity.isCompleted)
  const [justCompleted, setJustCompleted] = useState(false)
  const [clock, setClock] = useState(new Date())
  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const suggest = extractCommand(activity.instructionsMarkdown)
  const panelRef = useRef<HTMLDivElement>(null)
  useDialog(panelRef, true, onClose, inputRef)

  useEffect(() => {
    const id = setInterval(() => setClock(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [history])

  // El comando correcto ya quedó validado y registrado — cierra solo, sin pedir
  // que el usuario copie/pegue/confirme nada más.
  useEffect(() => {
    if (!justCompleted) return
    const t = setTimeout(onClose, 1700)
    return () => clearTimeout(t)
  }, [justCompleted, onClose])

  const run = async () => {
    const cmd = input.trim()
    if (!cmd || busy) return
    setInput('')
    setHistory(h => [...h, { type: 'input', text: `root@rutseg:~# ${cmd}` }])
    setBusy(true)
    try {
      const res = await api.post<{ isCorrect: boolean; feedback: string; generatedResponse: string | null; nearMiss?: string | null; hint?: string | null }>(
        `/api/activities/${activity.id}/attempt`, { action: cmd },
      )
      if (res.isCorrect && res.generatedResponse) {
        const outLines: HLine[] = (simOutput ?? res.generatedResponse).split('\n').map(t => ({ type: 'output' as const, text: t }))
        setHistory(h => [...h, { type: 'blank', text: '' }, ...outLines, { type: 'blank', text: '' }, { type: 'success', text: `✓  ${res.feedback}` },
          ...(simOutput ? [{ type: 'text' as const, text: 'Lee la salida con calma y cierra la terminal para seguir con el quiz.' }] : [])])
        setDone(true)
        // Con salida simulada la terminal se queda abierta para poder leerla
        setJustCompleted(!simOutput)
        onComplete(questionId, res.generatedResponse)
        notifyProgress()
      } else {
        // Si la herramienta es la correcta, se da una pista en vez de "command not found"
        setHistory(h => [...h,
          ...(res.nearMiss
            ? [{ type: 'text' as const, text: `› ${res.nearMiss.replace(/`/g, '')}` }]
            : [{ type: 'error' as const, text: `bash: ${cmd.split(' ')[0]}: no es el comando que pide la actividad` }, { type: 'text' as const, text: res.feedback }]),
          ...(res.hint ? [{ type: 'code' as const, text: `Pista: ${res.hint}` }] : []),
        ])
        inputRef.current?.focus()
      }
    } catch (err) {
      setHistory(h => [...h, { type: 'error', text: `Error: ${(err as Error).message}` }])
      inputRef.current?.focus()
    } finally {
      setBusy(false)
    }
  }

  const lineColor: Record<HLine['type'], string> = {
    heading: '#2596be', text: '#8899bb', code: '#F5C500',
    blank: 'transparent', input: '#C8D5EE',
    output: '#4ade80', success: '#4ade80', error: '#f87171',
  }

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40"
        style={{ background: 'rgba(4,8,16,0.55)', backdropFilter: 'blur(2px)' }}
        onClick={onClose}
      />

      {/* Slide-in panel */}
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="terminal-title"
        className="fixed top-0 right-0 z-50 flex flex-col"
        style={{
          width: 'min(580px, 100vw)',
          height: '100dvh',
          background: 'linear-gradient(150deg, #040912 0%, #060d1a 100%)',
          borderLeft: `1px solid ${isDark ? 'rgba(0,200,100,0.10)' : 'rgba(0,200,100,0.14)'}`,
          boxShadow: '-20px 0 80px rgba(0,0,0,0.6)',
          animation: 'slideInRight 0.28s cubic-bezier(0.22,1,0.36,1)',
        }}
      >
        {/* Grid wallpaper */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage: `
              linear-gradient(rgba(0,200,100,0.03) 1px, transparent 1px),
              linear-gradient(90deg, rgba(0,200,100,0.03) 1px, transparent 1px)
            `,
            backgroundSize: '28px 28px',
          }}
        />
        {/* Logo watermark */}
        <div className="absolute bottom-12 right-4 pointer-events-none" style={{ opacity: 0.04 }}>
          <LogoIcon className="w-56 h-56" />
        </div>

        {/* Panel header */}
        <div
          className="relative z-10 flex items-center gap-3 px-5 py-3.5 shrink-0"
          style={{ borderBottom: '1px solid rgba(0,200,100,0.08)' }}
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#4ade80" strokeWidth="2.5" strokeLinecap="round">
            <polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>
          </svg>
          <span id="terminal-title" className="font-mono text-[0.6875rem] tracking-[0.15em] uppercase flex-1 truncate" style={{ color: '#7290DC' }}>
            {activity.title}
          </span>
          <button
            onClick={onClose}
            aria-label="Cerrar terminal"
            className="font-mono text-[0.8125rem] w-6 h-6 flex items-center justify-center rounded transition-colors"
            style={{ color: '#7290DC' }}
            onMouseEnter={e => (e.currentTarget.style.color = '#f87171')}
            onMouseLeave={e => (e.currentTarget.style.color = '#7290DC')}
          >
            ✕
          </button>
        </div>

        {/* Terminal window */}
        <div
          className="relative z-10 flex-1 flex flex-col m-4 rounded-xl overflow-hidden"
          style={{
            background: 'rgba(6,10,18,0.97)',
            border: '1px solid rgba(0,200,100,0.10)',
            boxShadow: '0 8px 40px rgba(0,0,0,0.5)',
          }}
        >
          {/* Title bar */}
          <div
            className="flex items-center gap-2 px-4 py-2.5 shrink-0"
            style={{ borderBottom: '1px solid rgba(0,200,100,0.06)', background: 'rgba(10,16,28,0.8)' }}
          >
            <button onClick={onClose} tabIndex={-1} aria-hidden="true" className="w-3 h-3 rounded-full hover:opacity-80 transition-opacity" style={{ background: '#ff5f57' }} />
            <span className="w-3 h-3 rounded-full" style={{ background: '#2b2b2b' }} />
            <span className="w-3 h-3 rounded-full" style={{ background: '#2b2b2b' }} />
            <span className="flex-1 text-center font-mono text-[0.625rem] tracking-[0.12em]" style={{ color: '#7290DC' }}>
              Terminal — root@rutseg:~
            </span>
          </div>

          {/* Output */}
          <div
            ref={scrollRef}
            role="log"
            aria-live="polite"
            aria-label="Salida de la terminal"
            className="flex-1 overflow-y-auto px-5 py-4 font-mono text-[0.8125rem] leading-6 space-y-0.5"
            style={{ WebkitOverflowScrolling: 'touch' } as React.CSSProperties}
          >
            {history.map((line, i) => (
              <p key={i} className={line.type === 'output' ? 'whitespace-pre overflow-x-auto' : undefined}
                style={{ color: lineColor[line.type], fontWeight: line.type === 'heading' ? 600 : 400 }}>
                {line.text || ' '}
              </p>
            ))}
            {busy && <p aria-hidden="true" style={{ color: '#4ade80' }}>▌</p>}
          </div>

          {/* Input */}
          {!done ? (
            <div
              className="flex items-center gap-2 px-5 py-3 shrink-0"
              style={{ borderTop: '1px solid rgba(0,200,100,0.06)' }}
            >
              <span className="font-mono text-[0.8125rem] shrink-0" style={{ color: '#4ade80' }}>
                root@rutseg:~#
              </span>
              <input
                ref={inputRef}
                aria-label="Comando"
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && run()}
                disabled={busy}
                placeholder={suggest ? `ej: ${suggest}` : 'escribe el comando...'}
                className="flex-1 bg-transparent outline-none font-mono text-[0.8125rem] min-w-0"
                style={{ color: '#C8D5EE', caretColor: '#4ade80' }}
              />
              {suggest && (
                <button
                  onClick={() => { setInput(suggest); inputRef.current?.focus() }}
                  className="font-mono text-[0.625rem] px-2 py-1 rounded shrink-0 transition-colors"
                  style={{ color: '#7290DC', border: '1px solid rgba(26,63,150,0.2)' }}
                  onMouseEnter={e => (e.currentTarget.style.color = '#2596be')}
                  onMouseLeave={e => (e.currentTarget.style.color = '#7290DC')}
                  title="Autocompletar comando"
                  aria-label={`Escribir el comando sugerido: ${suggest}`}
                >
                  tab ↹
                </button>
              )}
            </div>
          ) : (
            <div
              className="flex items-center justify-between gap-3 px-5 py-3 shrink-0"
              style={{ borderTop: '1px solid rgba(0,200,100,0.06)' }}
            >
              <span className="font-mono text-[0.6875rem]" style={{ color: '#4ade80' }}>
                {justCompleted ? '✓ Actividad completada — cerrando…' : '✓ Actividad completada'}
              </span>
              <button
                onClick={onClose}
                className="font-mono text-[0.6875rem] px-3 py-1.5 rounded transition-colors shrink-0"
                style={{ color: '#7290DC', border: '1px solid rgba(26,63,150,0.2)' }}
                onMouseEnter={e => (e.currentTarget.style.color = '#2596be')}
                onMouseLeave={e => (e.currentTarget.style.color = '#7290DC')}
              >
                cerrar ahora
              </button>
            </div>
          )}
        </div>

        {/* Taskbar (decorativa: fuera del lector de pantalla) */}
        <div
          aria-hidden="true"
          className="relative z-10 shrink-0 flex items-center px-4 gap-3"
          style={{
            background: 'rgba(4,8,16,0.9)',
            borderTop: '1px solid rgba(0,200,100,0.05)',
            height: 'calc(2.5rem + env(safe-area-inset-bottom, 0px))',
            paddingBottom: 'env(safe-area-inset-bottom, 0px)',
          }}
        >
          {/* Barra de tareas decorativa */}
          <span aria-hidden="true" className="w-7 h-7 rounded flex items-center justify-center" style={{ color: '#1A3F96' }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
              <rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/>
              <rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>
            </svg>
          </span>
          <div className="flex items-center gap-1.5 px-2.5 h-6 rounded font-mono text-[0.6875rem]"
            style={{ background: 'rgba(0,200,100,0.07)', border: '1px solid rgba(0,200,100,0.14)', color: '#4ade80' }}>
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>
            </svg>
            Terminal
          </div>
          <div className="flex-1" />
          <span className="font-mono text-[0.6875rem] tabular-nums" style={{ color: '#7290DC' }}>
            {clock.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>
      </div>
    </>
  )
}

// ─── Result modal ─────────────────────────────────────────────────────────────

function ResultModal({
  result, isDark, onRetry, onDashboard, nextLab, onNext,
}: {
  result: SubmissionResult; isDark: boolean
  onRetry: () => void; onDashboard: () => void
  nextLab?: { title: string } | null
  onNext?: () => void
}) {
  const passed = result.scorePercent >= 60
  // Light mode: neon green/red read at ~1.7:1 and ~2.7:1 on a white card —
  // too faint. Darker shades of the same hues keep the signal legible there.
  const accent = passed
    ? (isDark ? '#4ade80' : '#2E7D46')
    : (isDark ? '#f87171' : '#B23B3B')

  const [displayScore, setDisplayScore] = useState(0)
  const [showSparkles, setShowSparkles] = useState(false)
  const dialogRef = useRef<HTMLDivElement>(null)
  useDialog(dialogRef, true)

  useEffect(() => {
    const target = Math.round(result.scorePercent)
    const duration = 1500
    const steps = 60
    let step = 0
    const timer = setInterval(() => {
      step++
      setDisplayScore(Math.round((target * step) / steps))
      if (step >= steps) {
        clearInterval(timer)
        setDisplayScore(target)
        if (passed) setShowSparkles(true)
      }
    }, duration / steps)
    return () => clearInterval(timer)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-6"
      style={{ background: 'rgba(4,8,16,0.75)', backdropFilter: 'blur(8px)' }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={`Resultado del quiz: ${Math.round(result.scorePercent)} %, ${result.correctAnswersCount} de ${result.totalQuestions} correctas. ${passed ? 'Aprobado' : 'No aprobado'}`}
        className="hud-panel hud-static w-full max-w-sm p-10 text-center space-y-7 animate-fade-up-1"
        style={{
          background: isDark ? 'rgba(13,22,50,0.97)' : '#ffffff',
          boxShadow: `0 0 60px ${passed ? 'rgba(74,222,128,0.08)' : 'rgba(248,113,113,0.08)'}, 0 24px 60px rgba(0,0,0,0.4)`,
          '--hud-border': passed ? 'rgba(74,222,128,0.40)' : 'rgba(248,113,113,0.40)',
          '--hud-border-hover': passed ? 'rgba(74,222,128,0.40)' : 'rgba(248,113,113,0.40)',
        } as React.CSSProperties}
      >
        {/* Score */}
        <div>
          <p className="num-display" style={{ fontSize: '4.5rem', lineHeight: 1, color: accent }}>
            {displayScore}%
          </p>
          <p className="font-mono text-[0.6875rem] tracking-[0.2em] uppercase mt-2" style={{ color: isDark ? '#7290DC' : '#1A3F96' }}>
            {result.correctAnswersCount}/{result.totalQuestions} respuestas correctas
          </p>
        </div>

        {/* Status + points */}
        <div className="space-y-2">
          <p className="font-display text-xl" style={{ color: isDark ? '#C8D5EE' : '#0A1545' }}>
            {passed
              ? <Sparkles active={showSparkles}>{result.pointsEarned > 0 ? '¡Lab completado!' : '¡Bien hecho!'}</Sparkles>
              : 'Inténtalo de nuevo'
            }
          </p>
          {result.pointsEarned > 0 && (
            <div className="flex items-center justify-center gap-2">
              <Sparkles active={showSparkles}>
                <span className="font-mono text-[0.8125rem] font-semibold" style={{ color: isDark ? '#F5C500' : '#7A6500' }}>
                  +{result.pointsEarned} pts
                </span>
              </Sparkles>
              <span className="font-mono text-[0.6875rem]" style={{ color: isDark ? '#8AA6EA' : '#2451C8' }}>
                añadidos a tu perfil
              </span>
            </div>
          )}
          {!passed && (
            <p className="text-[0.8125rem]" style={{ color: isDark ? '#8AA6EA' : '#2451C8' }}>
              Necesitas al menos el 60% para completar el lab.
            </p>
          )}
          <p className="font-mono text-[0.625rem]" style={{ color: isDark ? '#7290DC' : '#3A5FBB' }}>
            Intento #{result.attemptNumber}
          </p>
        </div>

        {/* Buttons */}
        <div className="flex flex-col gap-3">
          {passed && nextLab && onNext ? (
            <button
              onClick={onNext}
              className="btn-neon w-full py-3.5 rounded-xl text-[0.875rem] font-semibold"
            >
              Siguiente lab →
            </button>
          ) : (
            <button
              onClick={onDashboard}
              className="btn-neon w-full py-3.5 rounded-xl text-[0.875rem] font-semibold"
            >
              Volver al panel
            </button>
          )}
          {passed && nextLab && (
            <button
              onClick={onDashboard}
              className="w-full py-3.5 rounded-xl text-[0.875rem] font-mono transition-all"
              style={{
                color: isDark ? '#7B9FE8' : '#1A3F96',
                border: '1px solid rgba(26,63,150,0.22)',
                background: 'rgba(26,63,150,0.05)',
              }}
              onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'rgba(26,63,150,0.12)'}
              onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'rgba(26,63,150,0.05)'}
            >
              Ir al panel
            </button>
          )}
          {!passed && (
            <button
              onClick={onRetry}
              className="w-full py-3.5 rounded-xl text-[0.875rem] font-mono transition-all"
              style={{
                color: isDark ? '#7B9FE8' : '#1A3F96',
                border: '1px solid rgba(26,63,150,0.22)',
                background: 'rgba(26,63,150,0.05)',
              }}
              onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'rgba(26,63,150,0.12)'}
              onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'rgba(26,63,150,0.05)'}
            >
              Intentar de nuevo
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Main ─────────────────────────────────────────────────────────────────────

/**
 * Un lab: la lectura con las actividades donde dice "Pruébalo tú", las preguntas al final y, en PC,
 * el índice del curso al lado. Las actividades se abren en su panel (terminal o interactiva).
 */
export default function LabPage() {
  const { slug, moduleSlug, labSlug } = useParams<{ slug: string; moduleSlug: string; labSlug: string }>()
  const { theme } = useTheme()
  const navigate = useNavigate()
  const isDark = theme === 'dark'

  // Lo cargado va con la dirección del lab: al cambiar de lab, lo anterior deja de valer solo
  const labKey = `${slug}/${moduleSlug}/${labSlug}`
  const [loaded, setLoaded] = useState<{ key: string; data?: LabData; error?: string } | null>(null)
  const data = loaded?.key === labKey ? loaded.data ?? null : null
  const error = loaded?.key === labKey ? loaded.error ?? null : null
  const loading = loaded?.key !== labKey

  const [questionStates, setQuestionStates] = useState<Record<string, QuestionState>>({})
  const [terminalActivity, setTerminalActivity] = useState<(Activity & { questionId: string }) | null>(null)

  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [result, setResult] = useState<SubmissionResult | null>(null)
  const [attemptHistory, setAttemptHistory] = useState<SubmissionHistory[]>([])

  const outline = useCourseOutline(slug)

  // Sounds — hoisted here so they fire within the user gesture chain
  const muted = useSoundsMuted()
  const [playRising, { stop: stopRising }] = useSound(risingPercent, { volume: 0.3, soundEnabled: !muted })
  const [playFail] = useSound(labFail, { volume: 0.6, soundEnabled: !muted })
  const [playSuccess] = useSound(labSuccess, { volume: 0.6, soundEnabled: !muted })

  useEffect(() => {
    if (!result) return
    const stop = setTimeout(() => stopRising(), 1500)
    if (result.scorePercent >= 60) playSuccess()
    else playFail()
    return () => clearTimeout(stop)
  }, [result]) // eslint-disable-line react-hooks/exhaustive-deps

  // Load lab
  useEffect(() => {
    if (!slug || !moduleSlug || !labSlug) return
    const key = `${slug}/${moduleSlug}/${labSlug}`
    api.get<LabData>(`/api/courses/${slug}/modules/${moduleSlug}/labs/${labSlug}`)
      .then(d => {
        setLoaded({ key, data: d })
        setLabChatContext({
          laboratoryId: d.lab.id,
          courseSlug: slug,
          moduleSlug,
          labSlug,
          labTitle: d.lab.title,
          lessonMarkdown: d.lab.contentMarkdown,
          questions: d.questions.map(q => ({
            order: q.questionOrder,
            type: q.questionType,
            text: q.questionText,
            options: q.options.map(o => o.optionText),
            activityTitle: q.activity?.title,
            activityInstructions: q.activity?.instructionsMarkdown,
          })),
        })
        // Actividades ya resueltas y respuestas de opción múltiple que quedaron sin enviar
        const init: Record<string, QuestionState> = {}
        for (const q of d.questions) {
          if (q.questionType === 'activity_response' && q.activity?.isCompleted && q.activity.generatedResponse) {
            init[q.id] = { responseText: q.activity.generatedResponse, isCorrect: true }
          }
        }
        const draft = loadDraft(d.lab.id)
        for (const q of d.questions) {
          const st = draft[q.id]
          if (q.questionType === 'multiple_choice' && st?.selectedOptionId && q.options.some(o => o.id === st.selectedOptionId)) init[q.id] = st
        }
        setQuestionStates(init)
        setResult(null)
        setSubmitError(null)
      })
      .catch(err => setLoaded({ key, error: (err as Error).message }))
  }, [slug, moduleSlug, labSlug])

  // Al salir del lab, Uchi deja de tener su contexto
  useEffect(() => () => setLabChatContext(null), [])
  // §6: tiempo con la pestaña visible dentro de este lab
  useLabTimer(data?.lab.id)

  useEffect(() => {
    if (!data) return
    api.get<SubmissionHistory[]>(`/api/labs/${data.lab.id}/submissions`).then(setAttemptHistory).catch(() => {})
  }, [data?.lab.id]) // eslint-disable-line react-hooks/exhaustive-deps

  // Guarda las respuestas de opción múltiple mientras no se envíe el quiz
  useEffect(() => {
    if (!data || result) return
    const mc: Record<string, QuestionState> = {}
    for (const q of data.questions) {
      const st = questionStates[q.id]
      if (q.questionType === 'multiple_choice' && st?.selectedOptionId && st.checked) mc[q.id] = st
    }
    saveDraft(data.lab.id, mc)
  }, [questionStates, data, result])

  const { prev, next } = useMemo(
    () => outline.modules && moduleSlug && labSlug ? neighbours(outline.modules, moduleSlug, labSlug) : { prev: null, next: null },
    [outline.modules, moduleSlug, labSlug],
  )
  const parts = useMemo(() => data ? splitAtPractice(data.lab.contentMarkdown) : null, [data])

  const handleSelectOption = async (questionId: string, optionId: string) => {
    if (!data || questionStates[questionId]?.checked) return
    setQuestionStates(prev => ({ ...prev, [questionId]: { ...prev[questionId], selectedOptionId: optionId } }))
    try {
      const res = await api.post<{ isCorrect: boolean; correctOptionId: string | null; explanation: string }>(
        `/api/labs/${data.lab.id}/check`, { questionId, selectedOptionId: optionId },
      )
      setQuestionStates(prev => ({
        ...prev,
        [questionId]: { selectedOptionId: optionId, checked: true, isCorrect: res.isCorrect, correctOptionId: res.correctOptionId, explanation: res.explanation },
      }))
    } catch {
      // Si la revisión falla, se queda la selección sin retroalimentación
    }
  }

  // La actividad se resolvió: el backend ya validó la respuesta, queda registrada sin copiar ni pegar nada.
  const handleActivityComplete = (questionId: string, generatedResponse: string) => {
    setQuestionStates(prev => ({ ...prev, [questionId]: { ...prev[questionId], generatedResponse, responseText: generatedResponse, isCorrect: true } }))
  }

  const handleSubmit = async () => {
    if (!data) return
    const answersArray = data.questions.map(q => {
      const s = questionStates[q.id]
      return q.questionType === 'multiple_choice'
        ? { questionId: q.id, selectedOptionId: s?.selectedOptionId }
        : { questionId: q.id, responseText: s?.responseText }
    })
    setSubmitting(true)
    setSubmitError(null)
    playRising()
    try {
      const res = await api.post<SubmissionResult>(`/api/labs/${data.lab.id}/submit`, { answers: answersArray })
      clearDraft(data.lab.id)
      setResult(res)
      notifyProgress()
      outline.reload()
    } catch (err) {
      setSubmitError((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleRetry = () => {
    if (data) clearDraft(data.lab.id)
    setResult(null)
    setQuestionStates(prev => {
      // Las actividades resueltas siguen resueltas; las preguntas se vuelven a responder
      const keep: Record<string, QuestionState> = {}
      for (const q of data?.questions ?? []) if (q.questionType === 'activity_response' && prev[q.id]?.responseText) keep[q.id] = prev[q.id]
      return keep
    })
    setSubmitError(null)
  }

  const openActivity = (q: Question) => {
    if (!q.activity) return
    setTerminalActivity({ ...q.activity, questionId: q.id })
    if ((q.activity.activityType ?? 'terminal') === 'terminal') trackEvent({ type: 'terminal_opened', activityId: q.activity.id })
  }

  const course = outline.course
  const moduleRow = outline.modules?.find(m => m.slug === moduleSlug)
  const crumbs = [
    { label: 'Cursos', to: '/cursos' },
    { label: course?.title ?? 'Curso', to: `/courses/${slug}` },
    ...(moduleRow ? [{ label: `Módulo ${moduleRow.position}`, to: `/courses/${slug}` }] : []),
    { label: data?.lab.title ?? 'Lab' },
  ]

  if (loading || error || !data || !parts) {
    return (
      <StudentShell>
        <Crumbs items={crumbs} />
        {loading ? <p className="st-empty" role="status">Cargando el lab…</p> : (
          <>
            <h1 className="st-h1">No se pudo abrir el lab</h1>
            <p className="st-note" data-tone="warn" role="alert">{error ?? 'Laboratorio no encontrado.'}</p>
            <p className="mt-6"><Link to={`/courses/${slug}`} className="btn-ghost-light">Volver al curso</Link></p>
          </>
        )}
      </StudentShell>
    )
  }

  const activities = data.questions.filter(q => q.questionType === 'activity_response' && q.activity)
  const quiz = data.questions.filter(q => q.questionType === 'multiple_choice')
  const isAnswered = (q: Question) => q.questionType === 'multiple_choice' ? !!questionStates[q.id]?.checked : !!questionStates[q.id]?.responseText
  const answeredCount = data.questions.filter(isAnswered).length
  const allAnswered = answeredCount === data.questions.length
  const missingActivities = activities.filter(q => !isAnswered(q))
  const progress = data.progress
  const status = progress?.status === 'completed'
    ? `Aprobado, mejor nota ${Math.round(progress.bestScorePercent)} %`
    : progress && progress.attemptsCount > 0 ? `${plural(progress.attemptsCount, 'intento', 'intentos')}, mejor nota ${Math.round(progress.bestScorePercent)} %` : null
  const enrolled = course?.isEnrolled ?? true

  const practiceBlock = (
    <>
      {activities.map((q, i) => (
        <PracticeActivity
          key={q.id}
          activity={q.activity!}
          number={i + 1}
          done={!!questionStates[q.id]?.responseText}
          response={questionStates[q.id]?.responseText}
          isDark={isDark}
          onOpen={() => openActivity(q)}
        />
      ))}
    </>
  )

  return (
    <StudentShell>
      <div className="lab-layout">
        <aside className="lab-aside">
          {outline.modules && course && moduleSlug && labSlug && (
            <LabOutline courseSlug={course.slug} courseTitle={course.title} modules={outline.modules} moduleSlug={moduleSlug} labSlug={labSlug} enrolled={enrolled} />
          )}
        </aside>

        <article className="lab-article">
          <Crumbs items={crumbs} />
          <h1 className="st-h1">{data.lab.title}</h1>
          <ul className="st-facts" aria-label="Datos del lab">
            <li>Unos {data.lab.estimatedMinutes} min</li>
            <li>{plural(data.lab.points, 'punto', 'puntos')}</li>
            <li>{plural(data.questions.length, 'pregunta', 'preguntas')}, {activities.length === 1 ? '1 es una actividad' : `${activities.length} son actividades`}</li>
            {status && <li>{status}</li>}
          </ul>
          <p className="lab-help">
            ¿Te trabas? Pregúntale a Uchi (abajo a la izquierda) o <Link to={`/forum?curso=${slug}&lab=${labSlug}`} className="st-link">pregunta en el foro</Link>.
          </p>

          {data.lab.ethicsNotice && (
            <aside className="st-note lab-ethics" data-tone="warn" aria-label="Uso ético y legal">
              <strong>Uso ético y legal.</strong> Practica estas técnicas solo en los entornos simulados de RutSeg, en sistemas propios o con
              autorización por escrito del dueño. En Colombia, acceder sin permiso a un sistema informático o interceptar sus datos es delito
              (Ley 1273 de 2009, artículos 269A y 269C).
            </aside>
          )}

          <div className="mt-8">
            <SimpleMarkdown content={parts.before} isDark={isDark} />
            {parts.practice !== null ? (
              <>
                <SimpleMarkdown content={parts.practice} isDark={isDark} />
                {practiceBlock}
                <SimpleMarkdown content={parts.after} isDark={isDark} />
              </>
            ) : activities.length > 0 && (
              <>
                <h2 className="st-h2 mt-10 mb-2">Practica</h2>
                {practiceBlock}
              </>
            )}
          </div>

          <section className="lab-quiz" aria-labelledby="preguntas-h">
            <h2 id="preguntas-h" className="st-h2">Preguntas</h2>
            <p className="st-muted mt-2 mb-0">
              Al elegir una respuesta ves si acertaste. Cuando respondas todo{activities.length > 0 ? ' y hagas las actividades' : ''}, envía: con el 60 % o más apruebas y ganas <b>{plural(data.lab.points, 'punto', 'puntos')}</b>.
            </p>
            {attemptHistory.length > 0 && (
              <details className="lab-history">
                <summary>{plural(attemptHistory.length, 'intento anterior', 'intentos anteriores')}</summary>
                <ul className="st-rows mt-2">
                  {attemptHistory.map(h => (
                    <li key={h.attemptNumber} className="flex flex-wrap gap-x-5 gap-y-1 py-2 text-[0.95rem]">
                      <span className="st-muted">Intento {h.attemptNumber}</span>
                      <b className={h.scorePercent >= 60 ? 'st-good' : 'st-bad'}>{Math.round(h.scorePercent)} %</b>
                      <span className="st-muted">{h.correctAnswersCount} correctas</span>
                      <span className="st-muted ml-auto">{formatDate(h.submittedAt)}</span>
                    </li>
                  ))}
                </ul>
              </details>
            )}

            {quiz.map((q, i) => (
              <QuizQuestion key={q.id} q={q} number={i + 1} state={questionStates[q.id]} onSelect={opt => handleSelectOption(q.id, opt)} />
            ))}

            <div className="lab-submit">
              <button type="button" onClick={handleSubmit} disabled={!allAnswered || submitting} className="btn-neon disabled:opacity-50 disabled:cursor-not-allowed">
                {submitting ? 'Enviando…' : 'Enviar respuestas'}
              </button>
              <p className="st-muted m-0" aria-live="polite">
                {allAnswered
                  ? 'Todo listo para enviar.'
                  : `Llevas ${answeredCount} de ${data.questions.length}.${missingActivities.length > 0 ? ` ${missingActivities.length === 1 ? 'Falta la actividad' : 'Faltan las actividades'} ${missingActivities.map(q => `«${q.activity!.title}»`).join(' y ')}.` : ''}`}
              </p>
            </div>
            {submitError && <p className="st-bad mt-3" role="alert">{submitError}</p>}
          </section>

          {(prev || next) && (
            <nav className="lab-pager" aria-label="Otros labs del curso">
              {prev ? <Link to={`/courses/${slug}/${prev.moduleSlug}/${prev.slug}`}><small>Lab anterior</small>{prev.title}</Link> : <span />}
              {next && <Link className="is-next" to={`/courses/${slug}/${next.moduleSlug}/${next.slug}`}><small>Lab siguiente</small>{next.title}</Link>}
            </nav>
          )}
          {!enrolled && <p className="st-note mt-8">No estás inscrito en este curso: <Link to={`/courses/${slug}`} className="st-link">inscríbete</Link> para que tu avance cuente.</p>}
        </article>
      </div>

      {terminalActivity && (terminalActivity.activityType ?? 'terminal') !== 'terminal' && (
        <InteractiveActivityPanel
          activity={{ ...terminalActivity, activityType: terminalActivity.activityType!, config: terminalActivity.config ?? {} }}
          questionId={terminalActivity.questionId}
          isDark={isDark}
          onClose={() => setTerminalActivity(null)}
          onComplete={handleActivityComplete}
        />
      )}
      {terminalActivity && (terminalActivity.activityType ?? 'terminal') === 'terminal' && (
        <TerminalPanel
          activity={terminalActivity}
          questionId={terminalActivity.questionId}
          isDark={isDark}
          onClose={() => setTerminalActivity(null)}
          onComplete={handleActivityComplete}
        />
      )}

      {result && (
        <ResultModal
          result={result}
          isDark={isDark}
          onRetry={handleRetry}
          onDashboard={() => navigate('/dashboard')}
          nextLab={next}
          onNext={() => { if (!next) return; setResult(null); navigate(`/courses/${slug}/${next.moduleSlug}/${next.slug}`) }}
        />
      )}
    </StudentShell>
  )
}
