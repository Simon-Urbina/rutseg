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
import Header from '../components/Header'
import Footer from '../components/Footer'
import { LogoIcon } from '../components/Logo'
import { Sparkles } from '../components/Sparkles'
import { SimpleMarkdown, mdToTerminalLines, extractCommand } from '../components/Markdown'
import InteractiveActivityPanel, { ACTIVITY_LABELS } from '../components/activities/InteractiveActivityPanel'
import type { ActivityType } from '../components/activities/types'
import { trackEvent, useLabTimer } from '../lib/events'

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
  config?: Record<string, any>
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

interface CourseNav {
  modules: { slug: string; labs: { slug: string; title: string }[] }[]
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
    } catch (err: any) {
      setHistory(h => [...h, { type: 'error', text: `Error: ${err.message}` }])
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
              Volver al dashboard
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
              Ir al dashboard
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

// ─── Question item ────────────────────────────────────────────────────────────

function QuestionItem({
  q, index, isOpen, isDark, state, onToggle, onSelectOption, onOpenTerminal,
}: {
  q: Question; index: number; isOpen: boolean; isDark: boolean
  state: QuestionState | undefined
  onToggle: () => void
  onSelectOption: (questionId: string, optionId: string) => void
  onOpenTerminal: (activity: Activity) => void
}) {
  const isAnswered = q.questionType === 'multiple_choice'
    ? state?.checked
    : !!state?.responseText

  // Light mode: neon green/red read too faint as solid text/border on white
  // cards (~1.7:1 / ~2.7:1) — darker shades of the same hues keep the
  // correct/incorrect signal legible there. Dark mode is unaffected.
  const correctColor = isDark ? '#4ade80' : '#2E7D46'
  const wrongColor   = isDark ? '#f87171' : '#B23B3B'

  return (
    <div
      className="hud-panel hud-static relative"
      style={{
        background: isDark ? 'rgba(13,27,70,0.55)' : '#f8faff',
        boxShadow: isOpen ? '0 4px 24px rgba(26,63,150,0.09)' : 'none',
        '--hud-border': isOpen ? 'rgba(26,63,150,0.55)' : isDark ? 'rgba(26,63,150,0.30)' : 'rgba(26,63,150,0.24)',
        '--hud-border-hover': isOpen ? 'rgba(26,63,150,0.55)' : isDark ? 'rgba(26,63,150,0.30)' : 'rgba(26,63,150,0.24)',
      } as React.CSSProperties}
    >
      <span className="hud-corner-tag" style={{ color: isDark ? '#7290DC' : '#1A3F96' }}>
        {q.questionType === 'multiple_choice' ? 'MULT' : 'ACT'}
      </span>
      {/* Header */}
      <button
        onClick={onToggle}
        aria-expanded={isOpen}
        aria-controls={`pregunta-${q.id}`}
        className="w-full flex items-center gap-4 px-5 py-4 text-left transition-colors"
        style={{ background: isOpen ? isDark ? 'rgba(26,63,150,0.09)' : 'rgba(26,63,150,0.04)' : 'transparent' }}
      >
        <span
          className="w-8 h-8 rounded-lg flex items-center justify-center font-mono text-[0.75rem] shrink-0 transition-all"
          style={{
            background: isAnswered
              ? state?.isCorrect ? 'rgba(74,222,128,0.12)' : 'rgba(248,113,113,0.12)'
              : isDark ? 'rgba(26,63,150,0.15)' : 'rgba(26,63,150,0.08)',
            border: `1px solid ${isAnswered
              ? state?.isCorrect ? 'rgba(74,222,128,0.30)' : 'rgba(248,113,113,0.30)'
              : 'rgba(26,63,150,0.22)'}`,
            color: isAnswered
              ? state?.isCorrect ? correctColor : wrongColor
              : isDark ? '#7B9FE8' : '#1A3F96',
          }}
        >
          <span aria-hidden="true">{isAnswered ? (state?.isCorrect ? '✓' : '✗') : index + 1}</span>
          {isAnswered && <span className="sr-only">{state?.isCorrect ? 'Correcta.' : 'Incorrecta.'}</span>}
        </span>
        <div className="flex-1 min-w-0">
          <p className="font-mono text-[0.625rem] tracking-[0.2em] uppercase mb-0.5" style={{ color: isDark ? '#7290DC' : '#1A3F96' }}>
            Pregunta {index + 1} — {q.questionType === 'multiple_choice' ? 'opción múltiple' : 'actividad'}
          </p>
          <p className="text-[0.875rem] leading-snug line-clamp-2" style={{ color: isDark ? '#C8D5EE' : '#0A1545' }}>
            {q.questionText}
          </p>
        </div>
        <svg
          width="15" height="15" viewBox="0 0 24 24" fill="none"
          stroke={isDark ? '#7290DC' : '#3A5FBB'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
          className="shrink-0 transition-transform duration-200"
          style={{ transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)' }}
        >
          <polyline points="6 9 12 15 18 9"/>
        </svg>
      </button>

      {/* Body */}
      {isOpen && (
        <div id={`pregunta-${q.id}`} className="px-6 pb-6 pt-2 space-y-5">

          {/* Multiple choice */}
          {q.questionType === 'multiple_choice' && (
            <div className="space-y-2.5" role="group" aria-label={q.questionText}>
              {q.options.map(opt => {
                const selected = state?.selectedOptionId === opt.id
                const isCorrectOpt = state?.checked && state.correctOptionId === opt.id
                const isWrongSelection = state?.checked && selected && !state.isCorrect

                let bg = isDark ? 'rgba(26,63,150,0.06)' : 'rgba(255,255,255,0.7)'
                let border = isDark ? 'rgba(26,63,150,0.16)' : 'rgba(26,63,150,0.14)'
                let textColor = isDark ? '#C8D5EE' : '#0A1545'

                if (isCorrectOpt) {
                  bg = 'rgba(74,222,128,0.10)'; border = 'rgba(74,222,128,0.35)'; textColor = correctColor
                } else if (isWrongSelection) {
                  bg = 'rgba(248,113,113,0.10)'; border = 'rgba(248,113,113,0.35)'; textColor = wrongColor
                } else if (selected && !state?.checked) {
                  bg = isDark ? 'rgba(26,63,150,0.22)' : 'rgba(26,63,150,0.10)'
                  border = '#1A3F96'
                }

                return (
                  <button
                    key={opt.id}
                    aria-pressed={selected}
                    disabled={!!state?.checked}
                    onClick={() => !state?.checked && onSelectOption(q.id, opt.id)}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all duration-200"
                    style={{ background: bg, border: `1px solid ${border}`, cursor: state?.checked ? 'default' : 'pointer' }}
                  >
                    <span
                      className="w-4 h-4 rounded-full shrink-0 flex items-center justify-center transition-all"
                      style={{ border: `2px solid ${isCorrectOpt ? correctColor : isWrongSelection ? wrongColor : selected ? '#1A3F96' : isDark ? '#7290DC' : '#3A5FBB'}` }}
                    >
                      {(selected || isCorrectOpt) && (
                        <span className="w-2 h-2 rounded-full" style={{ background: isCorrectOpt ? correctColor : isWrongSelection ? wrongColor : '#1A3F96' }} />
                      )}
                    </span>
                    <span className="text-[0.875rem]" style={{ color: textColor }}>{opt.optionText}</span>
                    {isCorrectOpt && <span className="ml-auto font-mono text-[0.6875rem]" style={{ color: correctColor }}>✓ correcta</span>}
                    {isWrongSelection && <span className="ml-auto font-mono text-[0.6875rem]" style={{ color: wrongColor }}>✗ incorrecta</span>}
                  </button>
                )
              })}

              {/* Explanation after checking (anunciada al lector de pantalla) */}
              <div aria-live="polite">
              {state?.checked && <span className="sr-only">{state.isCorrect ? 'Respuesta correcta.' : 'Respuesta incorrecta.'}</span>}
              {state?.checked && state.explanation && (
                <div
                  className="hud-panel hud-static mt-3 px-4 py-3"
                  style={{
                    background: isDark ? 'rgba(26,63,150,0.08)' : 'rgba(26,63,150,0.05)',
                    borderLeft: `3px solid ${state.isCorrect ? correctColor : wrongColor}`,
                    '--hud-border': 'rgba(26,63,150,0.30)',
                    '--hud-border-hover': 'rgba(26,63,150,0.30)',
                  } as React.CSSProperties}
                >
                  <p className="font-mono text-[0.625rem] tracking-[0.18em] uppercase mb-1" style={{ color: isDark ? '#7290DC' : '#1A3F96' }}>
                    // explicación
                  </p>
                  <p className="text-[0.8125rem] leading-relaxed" style={{ color: isDark ? '#C8D5EE' : '#0A1545' }}>
                    {state.explanation}
                  </p>
                </div>
              )}
              </div>
            </div>
          )}

          {/* Activity response */}
          {q.questionType === 'activity_response' && q.activity && (
            <div className="space-y-4">
              {/* Activity card */}
              <div
                className="hud-panel hud-static p-4"
                style={{
                  background: 'rgba(37,150,190,0.06)',
                  '--hud-border': 'rgba(37,150,190,0.35)',
                  '--hud-border-hover': 'rgba(37,150,190,0.35)',
                } as React.CSSProperties}
              >
                <p className="font-mono text-[0.625rem] tracking-[0.2em] uppercase mb-1.5" style={{ color: '#2596be' }}>
                  // actividad práctica
                </p>
                <p className="text-[0.9375rem] font-medium" style={{ color: isDark ? '#C8D5EE' : '#0A1545' }}>
                  {q.activity.title}
                </p>
                <p className="text-[0.8125rem] mt-1" style={{ color: isDark ? '#8AA6EA' : '#2596be' }}>
                  {(q.activity.activityType ?? 'terminal') === 'terminal'
                    ? 'Escribe el comando en la terminal. Cuando sea el correcto, tu respuesta queda registrada sola.'
                    : `Actividad interactiva · ${ACTIVITY_LABELS[q.activity.activityType!] ?? ''}. Al resolverla, tu respuesta queda registrada sola.`}
                </p>
              </div>

              {/* Open terminal button — hidden once the activity is answered */}
              {!state?.responseText && (
                <button
                  onClick={() => onOpenTerminal(q.activity!)}
                  className="flex items-center gap-2.5 px-5 py-3 rounded-xl font-mono text-[0.8125rem] tracking-wide transition-all duration-150"
                  style={{ background: 'rgba(0,200,100,0.06)', border: '1px solid rgba(0,200,100,0.18)', color: isDark ? '#4ade80' : '#2E7D46' }}
                  onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.background = 'rgba(0,200,100,0.12)'; el.style.borderColor = 'rgba(0,200,100,0.32)' }}
                  onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.background = 'rgba(0,200,100,0.06)'; el.style.borderColor = 'rgba(0,200,100,0.18)' }}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>
                  </svg>
                  {(q.activity.activityType ?? 'terminal') === 'terminal' ? 'Abrir terminal' : 'Abrir actividad'}
                </button>
              )}

              {/* Respuesta registrada automáticamente al ejecutar el comando correcto en la terminal */}
              {state?.responseText && (
                <div className="space-y-2.5">
                  <span
                    className="font-mono text-[0.6875rem] tracking-[0.15em] uppercase"
                    style={{ color: correctColor }}
                  >
                    ✓ Actividad completada
                  </span>
                  <div
                    className="font-mono text-[0.75rem] px-4 py-3 rounded-lg overflow-x-auto"
                    style={{
                      background: 'rgba(74,222,128,0.05)',
                      border: '1px solid rgba(74,222,128,0.18)',
                      color: correctColor,
                      whiteSpace: 'pre-wrap', wordBreak: 'break-all',
                    }}
                  >
                    {state.responseText}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export default function LabPage() {
  const { slug, moduleSlug, labSlug } = useParams<{ slug: string; moduleSlug: string; labSlug: string }>()
  const { theme } = useTheme()
  const navigate = useNavigate()
  const isDark = theme === 'dark'

  const [data, setData] = useState<LabData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [openQuestions, setOpenQuestions] = useState<Set<number>>(new Set([0]))
  const [questionStates, setQuestionStates] = useState<Record<string, QuestionState>>({})
  const [terminalActivity, setTerminalActivity] = useState<(Activity & { questionId: string }) | null>(null)

  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [result, setResult] = useState<SubmissionResult | null>(null)

  const [courseNav, setCourseNav] = useState<CourseNav | null>(null)
  const [attemptHistory, setAttemptHistory] = useState<SubmissionHistory[]>([])
  const [historyOpen, setHistoryOpen] = useState(false)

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
    setLoading(true)
    api.get<LabData>(`/api/courses/${slug}/modules/${moduleSlug}/labs/${labSlug}`)
      .then(d => {
        setData(d)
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
        // Pre-fill already-completed activities
        const init: Record<string, QuestionState> = {}
        for (const q of d.questions) {
          if (q.questionType === 'activity_response' && q.activity?.isCompleted && q.activity.generatedResponse) {
            init[q.id] = { responseText: q.activity.generatedResponse, isCorrect: true }
          }
        }
        // Respuestas de opción múltiple que quedaron sin enviar (solo de preguntas y opciones que siguen existiendo)
        const draft = loadDraft(d.lab.id)
        const open = new Set([0])
        d.questions.forEach((q, i) => {
          const st = draft[q.id]
          if (q.questionType === 'multiple_choice' && st?.selectedOptionId && q.options.some(o => o.id === st.selectedOptionId)) {
            init[q.id] = st
            open.add(i)
            if (i + 1 < d.questions.length) open.add(i + 1)
          }
        })
        setQuestionStates(init)
        setOpenQuestions(open)
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false))
  }, [slug, moduleSlug, labSlug])

  // Al salir del lab, Uchi deja de tener su contexto
  useEffect(() => () => setLabChatContext(null), [])
  // §6: tiempo con la pestaña visible dentro de este lab
  useLabTimer(data?.lab.id)

  // Fetch course navigation for next-lab computation
  useEffect(() => {
    if (!slug) return
    api.get<CourseNav>(`/api/courses/${slug}/nav`).then(setCourseNav).catch(() => {})
  }, [slug])

  // Fetch attempt history once lab data is loaded
  useEffect(() => {
    if (!data) return
    api.get<SubmissionHistory[]>(`/api/labs/${data.lab.id}/submissions`).then(setAttemptHistory).catch(() => {})
  }, [data?.lab.id])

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

  const nextLab = useMemo(() => {
    if (!courseNav || !moduleSlug || !labSlug) return null
    const flat = courseNav.modules.flatMap(m => m.labs.map(l => ({ moduleSlug: m.slug, ...l })))
    const idx = flat.findIndex(l => l.moduleSlug === moduleSlug && l.slug === labSlug)
    return idx >= 0 && idx + 1 < flat.length ? flat[idx + 1] : null
  }, [courseNav, moduleSlug, labSlug])

  // Open next question (keeps current open)
  const advanceAfter = (currentIndex: number, delay: number) => {
    if (!data) return
    setTimeout(() => {
      const next = currentIndex + 1
      if (next < data.questions.length)
        setOpenQuestions(prev => new Set([...prev, next]))
    }, delay)
  }

  // Select a multiple-choice option → call check API → feedback + auto-advance
  const handleSelectOption = async (questionId: string, optionId: string) => {
    if (!data || questionStates[questionId]?.checked) return
    // Optimistic UI: mark as selected
    setQuestionStates(prev => ({ ...prev, [questionId]: { ...prev[questionId], selectedOptionId: optionId } }))
    try {
      const res = await api.post<{ isCorrect: boolean; correctOptionId: string | null; explanation: string }>(
        `/api/labs/${data.lab.id}/check`, { questionId, selectedOptionId: optionId },
      )
      setQuestionStates(prev => ({
        ...prev,
        [questionId]: {
          selectedOptionId: optionId,
          checked: true,
          isCorrect: res.isCorrect,
          correctOptionId: res.correctOptionId,
          explanation: res.explanation,
        },
      }))
      const idx = data.questions.findIndex(q => q.id === questionId)
      advanceAfter(idx, res.isCorrect ? 1200 : 2800)
    } catch {
      // If check fails, keep selection without feedback
    }
  }

  // Terminal ran the correct command — el backend ya validó la respuesta, así que la
  // actividad queda resuelta de inmediato, sin pedir copiar/pegar/confirmar aparte.
  const handleActivityComplete = (questionId: string, generatedResponse: string) => {
    if (!data) return
    setQuestionStates(prev => ({
      ...prev,
      [questionId]: { ...prev[questionId], generatedResponse, responseText: generatedResponse, isCorrect: true },
    }))
    const idx = data.questions.findIndex(q => q.id === questionId)
    advanceAfter(idx, 1200)
  }

  // Submit all answers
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
    } catch (err: any) {
      setSubmitError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleRetry = () => {
    if (data) clearDraft(data.lab.id)
    setResult(null)
    setQuestionStates({})
    setOpenQuestions(new Set([0]))
    setSubmitError(null)
  }

  const handleNext = () => {
    if (!nextLab) return
    setResult(null)
    setQuestionStates({})
    setOpenQuestions(new Set([0]))
    setSubmitError(null)
    navigate(`/courses/${slug}/${nextLab.moduleSlug}/${nextLab.slug}`)
  }

  const answeredCount = data
    ? data.questions.filter(q => {
        const s = questionStates[q.id]
        return q.questionType === 'multiple_choice' ? s?.checked : !!s?.responseText
      }).length
    : 0
  const allAnswered = data ? answeredCount === data.questions.length : false

  // ── Loading / Error ─────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col" style={{ background: isDark ? '#060D1F' : '#EEF3FC' }}>
        <Header />
        <main id="contenido" tabIndex={-1} className="flex-1 flex flex-col">
          <div className="flex-1 flex items-center justify-center flex-col gap-4">
            <div className="w-10 h-10 rounded-full border-2 border-t-transparent animate-spin"
              style={{ borderColor: '#1A3F96', borderTopColor: 'transparent' }} />
            <p className="font-mono text-[0.6875rem] tracking-[0.2em] uppercase" style={{ color: isDark ? '#7290DC' : '#1A3F96' }}>
              Cargando laboratorio…
            </p>
          </div>
        </main>
        <Footer />
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex flex-col" style={{ background: isDark ? '#060D1F' : '#EEF3FC' }}>
        <Header />
        <main id="contenido" tabIndex={-1} className="flex-1 flex flex-col">
          <div className="flex-1 flex items-center justify-center flex-col gap-6">
            <p className="font-display text-xl" style={{ color: isDark ? '#C8D5EE' : '#0A1545' }}>
              {error ?? 'Laboratorio no encontrado.'}
            </p>
            <button onClick={() => navigate(`/courses/${slug}`)} className="btn-neon px-6 py-3 rounded-xl text-[0.875rem]">
              ← Volver al curso
            </button>
          </div>
        </main>
        <Footer />
      </div>
    )
  }

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen flex flex-col" style={{ background: isDark ? '#060D1F' : '#EEF3FC' }}>
      <Header />

      <main id="contenido" tabIndex={-1} className="flex-1 max-w-4xl mx-auto w-full px-6 py-12 space-y-14">

        {/* Lab title */}
        <div className="animate-fade-up-1">
          <button
            onClick={() => navigate(`/courses/${slug}`)}
            className="flex items-center gap-1.5 font-mono text-[0.6875rem] tracking-[0.18em] uppercase mb-6 transition-colors"
            style={{ color: isDark ? '#7290DC' : '#3A5FBB' }}
            onMouseEnter={e => (e.currentTarget.style.color = '#2596be')}
            onMouseLeave={e => (e.currentTarget.style.color = isDark ? '#7290DC' : '#3A5FBB')}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <polyline points="15 18 9 12 15 6"/>
            </svg>
            Volver al curso
          </button>

          <p className="font-mono text-[0.625rem] tracking-[0.22em] uppercase mb-4" style={{ color: isDark ? '#7290DC' : '#1A3F96' }}>
            // laboratorio · {data.lab.estimatedMinutes} min · {data.lab.points} pts
          </p>
          <h1 className="font-display mb-5"
            style={{ fontSize: 'clamp(1.9rem, 4vw, 2.8rem)', lineHeight: 1.1, color: isDark ? '#C8D5EE' : '#0A1545' }}>
            {data.lab.title}
          </h1>
          <p className="text-[0.8125rem] mb-4" style={{ color: isDark ? '#8AA6EA' : '#2451C8' }}>
            ¿Dudas con este lab?{' '}
            <Link to={`/forum?curso=${slug}&lab=${labSlug}`} className="underline underline-offset-2 font-semibold" style={{ color: isDark ? '#7FC8E0' : '#1A3F96' }}>
              Pregunta en el foro
            </Link>
            {' '}o a Uchi (abajo a la izquierda).
          </p>

          {data.progress && data.progress.status !== 'not_started' && (
            <div className="flex items-center gap-3">
              <span
                className="font-mono text-[0.6875rem] tracking-[0.15em] uppercase px-3 py-1.5 rounded-lg"
                style={{
                  background: data.progress.status === 'completed' ? 'rgba(74,222,128,0.08)' : 'rgba(245,197,0,0.08)',
                  border: `1px solid ${data.progress.status === 'completed' ? 'rgba(74,222,128,0.25)' : 'rgba(245,197,0,0.25)'}`,
                  color: data.progress.status === 'completed'
                    ? (isDark ? '#4ade80' : '#316843')
                    : (isDark ? '#F5C500' : '#7A6500'),
                }}
              >
                {data.progress.status === 'completed' ? '✓ Completado' : 'En progreso'}
              </span>
              <span className="font-mono text-[0.6875rem]" style={{ color: isDark ? '#7290DC' : '#3A5FBB' }}>
                {data.progress.attemptsCount} intento{data.progress.attemptsCount !== 1 ? 's' : ''} · mejor: {Math.round(data.progress.bestScorePercent)}%
              </span>
            </div>
          )}
        </div>

        {/* Lab content */}
        <section className="animate-fade-up-2">
          {data.lab.ethicsNotice && (
            <aside
              className="mb-8 rounded-xl px-5 py-4 flex gap-3 items-start"
              style={{ background: isDark ? 'rgba(245,197,0,0.06)' : 'rgba(245,197,0,0.10)', border: `1px solid ${isDark ? 'rgba(245,197,0,0.30)' : 'rgba(153,128,0,0.35)'}` }}
              aria-label="Uso ético y legal"
            >
              <span aria-hidden="true" className="text-[1.125rem] leading-none mt-0.5">⚖️</span>
              <p className="text-[0.8438rem] leading-relaxed" style={{ color: isDark ? '#EEF3FC' : '#0A1545' }}>
                <strong>Uso ético y legal.</strong> Practica estas técnicas solo en los entornos simulados de RutSeg, en sistemas propios o con
                autorización por escrito del dueño. En Colombia, acceder sin permiso a un sistema informático o interceptar sus datos es delito
                (Ley 1273 de 2009, artículos 269A y 269C).
              </p>
            </aside>
          )}
          <SimpleMarkdown content={data.lab.contentMarkdown} isDark={isDark} />
        </section>

        {/* Divider */}
        <div className="relative animate-fade-up-3">
          <div className="h-px w-full" style={{ background: isDark ? 'rgba(26,63,150,0.2)' : 'rgba(26,63,150,0.15)' }} />
          <div className="absolute inset-0 flex items-center justify-center">
            <span
              className="px-5 font-mono text-[0.625rem] tracking-[0.28em] uppercase"
              style={{ background: isDark ? '#060D1F' : '#EEF3FC', color: isDark ? '#7290DC' : '#1A3F96' }}
            >
              // quiz · {data.questions.length} preguntas
            </span>
          </div>
        </div>
        <p className="text-center text-[0.8125rem] -mt-4 animate-fade-up-3" style={{ color: isDark ? '#7B9FE8' : '#2451C8' }}>
          Aprueba con el 60 % o más para ganar <strong>{data.lab.points} puntos</strong>.
        </p>

        {/* Attempt history */}
        {attemptHistory.length > 0 && (
          <div className="animate-fade-up-3">
            <button
              onClick={() => setHistoryOpen(h => !h)}
              className="hud-panel w-full flex items-center justify-between px-5 py-3.5"
              style={{
                background: isDark ? 'rgba(13,27,70,0.55)' : '#f8faff',
                '--hud-border': isDark ? 'rgba(26,63,150,0.30)' : 'rgba(26,63,150,0.24)',
                '--hud-border-hover': '#1A3F96',
                '--hud-focus': '#2596be',
              } as React.CSSProperties}
            >
              <div className="flex items-center gap-3">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={isDark ? '#7290DC' : '#1A3F96'} strokeWidth="2" strokeLinecap="round">
                  <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
                </svg>
                <span className="font-mono text-[0.6875rem] tracking-[0.18em] uppercase" style={{ color: isDark ? '#7B9FE8' : '#1A3F96' }}>
                  Intentos anteriores
                </span>
                <span
                  className="font-mono text-[0.625rem] px-2 py-0.5 rounded"
                  style={{ background: isDark ? 'rgba(26,63,150,0.18)' : 'rgba(26,63,150,0.10)', color: isDark ? '#7B9FE8' : '#1A3F96' }}
                >
                  {attemptHistory.length}
                </span>
              </div>
              <svg
                width="14" height="14" viewBox="0 0 24 24" fill="none"
                stroke={isDark ? '#7290DC' : '#3A5FBB'} strokeWidth="2" strokeLinecap="round"
                style={{ transform: historyOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }}
              >
                <polyline points="6 9 12 15 18 9"/>
              </svg>
            </button>

            {historyOpen && (
              <div className="mt-2 space-y-2">
                {attemptHistory.map(h => {
                  const ok = h.scorePercent >= 60
                  return (
                    <div
                      key={h.attemptNumber}
                      className="hud-panel hud-static flex items-center gap-4 px-5 py-3"
                      style={{
                        background: isDark ? 'rgba(13,27,70,0.35)' : 'rgba(248,250,255,0.8)',
                        '--hud-border': isDark ? 'rgba(26,63,150,0.24)' : 'rgba(26,63,150,0.20)',
                        '--hud-border-hover': isDark ? 'rgba(26,63,150,0.24)' : 'rgba(26,63,150,0.20)',
                      } as React.CSSProperties}
                    >
                      <span className="font-mono text-[0.6875rem] shrink-0" style={{ color: isDark ? '#7290DC' : '#3A5FBB' }}>
                        #{h.attemptNumber}
                      </span>
                      <div
                        className="font-mono text-[0.8125rem] font-semibold"
                        style={{ color: ok ? (isDark ? '#4ade80' : '#2E7D46') : (isDark ? '#f87171' : '#B23B3B'), minWidth: '3.5rem' }}
                      >
                        {Math.round(h.scorePercent)}%
                      </div>
                      <span className="text-[0.75rem]" style={{ color: isDark ? '#8AA6EA' : '#2451C8' }}>
                        {h.correctAnswersCount} correctas
                      </span>
                      <span className="ml-auto font-mono text-[0.6875rem]" style={{ color: isDark ? '#7290DC' : '#3A5FBB' }}>
                        {formatDate(h.submittedAt)}
                      </span>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {/* Questions */}
        <section className="space-y-3 animate-fade-up-3">
          {data.questions.map((q, i) => (
            <QuestionItem
              key={q.id}
              q={q}
              index={i}
              isOpen={openQuestions.has(i)}
              isDark={isDark}
              state={questionStates[q.id]}
              onToggle={() => setOpenQuestions(prev => {
                const next = new Set(prev)
                if (next.has(i)) next.delete(i); else next.add(i)
                return next
              })}
              onSelectOption={handleSelectOption}
              onOpenTerminal={activity => {
                setTerminalActivity({ ...activity, questionId: q.id })
                if ((activity.activityType ?? 'terminal') === 'terminal') trackEvent({ type: 'terminal_opened', activityId: activity.id })
              }}
            />
          ))}
        </section>

        {/* Submit */}
        <div className="flex flex-col items-center gap-5 pb-8 animate-fade-up-3">
          <div className="w-full max-w-sm">
            <div className="flex justify-between font-mono text-[0.625rem] tracking-[0.15em] uppercase mb-2"
              style={{ color: isDark ? '#7290DC' : '#1A3F96' }}>
              <span>Progreso del quiz</span>
              <span>{answeredCount}/{data.questions.length}</span>
            </div>
            <div className="h-1.5 rounded-full overflow-hidden" style={{ background: isDark ? 'rgba(26,63,150,0.15)' : 'rgba(26,63,150,0.10)' }}>
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${(answeredCount / data.questions.length) * 100}%`, background: 'linear-gradient(90deg, #1A3F96, #2596be)' }}
              />
            </div>
          </div>

          <button
            onClick={handleSubmit}
            disabled={!allAnswered || submitting}
            className="btn-neon px-10 py-4 rounded-xl text-[0.9375rem] font-semibold disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {submitting ? <span className="font-mono text-[0.8125rem] tracking-[0.15em]">Enviando…</span> : 'Enviar respuestas'}
          </button>

          {submitError && (
            <p className="text-[0.8125rem] text-center" style={{ color: isDark ? '#f87171' : '#B23B3B' }}>{submitError}</p>
          )}
        </div>
      </main>

      <Footer />

      {/* Terminal side panel */}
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

      {/* Result modal */}
      {result && (
        <ResultModal
          result={result}
          isDark={isDark}
          onRetry={handleRetry}
          onDashboard={() => navigate('/dashboard')}
          nextLab={nextLab}
          onNext={handleNext}
        />
      )}
    </div>
  )
}
