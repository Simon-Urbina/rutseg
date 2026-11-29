import { useEffect, useState } from 'react'
import { api } from '../../lib/api'
import { notifyProgress } from '../../lib/celebrate'
import { SimpleMarkdown } from '../Markdown'
import { palette, type ActivityType, type AttemptResponse } from './types'
import CodeReviewActivity from './CodeReviewActivity'
import ClassifyActivity from './ClassifyActivity'
import OrderActivity from './OrderActivity'
import HttpActivity from './HttpActivity'
import LogActivity from './LogActivity'
import PacketsActivity from './PacketsActivity'
import MemoryActivity from './MemoryActivity'

export interface InteractiveActivity {
  id: string
  title: string
  instructionsMarkdown: string
  activityType: ActivityType
  config: Record<string, any>
  isCompleted: boolean
  generatedResponse: string | null
}

export const ACTIVITY_LABELS: Record<ActivityType, string> = {
  terminal: 'Terminal',
  code_review: 'Revisión de código',
  classify: 'Clasificar',
  order: 'Ordenar pasos',
  http: 'Editor de peticiones',
  log: 'Análisis de logs',
  packets: 'Visor de paquetes',
  memory: 'Visualizador de memoria',
}

const BODIES = {
  code_review: CodeReviewActivity,
  classify: ClassifyActivity,
  order: OrderActivity,
  http: HttpActivity,
  log: LogActivity,
  packets: PacketsActivity,
  memory: MemoryActivity,
} as const

/** Panel lateral para las actividades interactivas (todo lo que no es terminal). */
export default function InteractiveActivityPanel({
  activity, questionId, isDark, onClose, onComplete,
}: {
  activity: InteractiveActivity
  questionId: string
  isDark: boolean
  onClose: () => void
  onComplete: (questionId: string, generatedResponse: string) => void
}) {
  const pal = palette(isDark)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(activity.isCompleted)
  const [last, setLast] = useState<AttemptResponse | null>(null)
  const [hint, setHint] = useState<string | null>(null)
  const [error, setError] = useState('')
  const Body = BODIES[activity.activityType as keyof typeof BODIES]

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const submit = async (payload: Record<string, unknown>) => {
    setBusy(true)
    setError('')
    try {
      const res = await api.post<AttemptResponse>(`/api/activities/${activity.id}/attempt`, payload)
      setLast(res)
      if (res.hint) setHint(res.hint)
      if (res.isCorrect && res.generatedResponse) {
        setDone(true)
        onComplete(questionId, res.generatedResponse)
        notifyProgress()
      }
      return res
    } catch (err: any) {
      setError(err.message)
      return null
    } finally {
      setBusy(false)
    }
  }

  // Un mensaje de "casi" no se muestra en el editor HTTP: ahí la respuesta del servidor ya es la pista.
  const showFeedback = last && last.feedback && !(activity.activityType === 'http' && !last.isCorrect && !last.feedback)

  return (
    <>
      <div className="fixed inset-0 z-40" style={{ background: 'rgba(4,8,16,0.55)', backdropFilter: 'blur(2px)' }} onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="activity-title"
        className="fixed top-0 right-0 z-50 flex flex-col"
        style={{
          width: 'min(720px, 100vw)', height: '100dvh', background: pal.panel,
          borderLeft: `1px solid ${pal.border}`, boxShadow: '-20px 0 80px rgba(0,0,0,0.35)',
          animation: 'slideInRight 0.28s cubic-bezier(0.22,1,0.36,1)',
        }}
      >
        <header className="flex items-center gap-3 px-6 py-4 shrink-0" style={{ borderBottom: `1px solid ${pal.border}` }}>
          <div className="flex-1 min-w-0">
            <p className="font-mono text-[0.625rem] tracking-[0.2em] uppercase" style={{ color: pal.accent }}>
              // {ACTIVITY_LABELS[activity.activityType] ?? 'Actividad'}
            </p>
            <h2 id="activity-title" className="text-[1.0625rem] font-semibold truncate" style={{ color: pal.text }}>{activity.title}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar actividad"
            className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ color: pal.muted, border: `1px solid ${pal.border}` }}>✕</button>
        </header>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          <SimpleMarkdown content={activity.instructionsMarkdown} isDark={isDark} />

          {Body ? (
            <Body config={activity.config} isDark={isDark} pal={pal} busy={busy} done={done} submit={submit} last={last} />
          ) : (
            <p className="text-[0.8125rem]" style={{ color: pal.bad }}>Este tipo de actividad todavía no se puede mostrar.</p>
          )}

          <div aria-live="polite" className="space-y-3">
            {error && <p className="text-[0.8125rem]" style={{ color: pal.bad }}>{error}</p>}
            {done && (
              <div className="rounded-lg p-4" style={{ background: 'rgba(74,222,128,0.08)', border: `1px solid ${pal.ok}` }}>
                <p className="font-semibold text-[0.875rem]" style={{ color: pal.ok }}>✓ Actividad completada</p>
                {last?.feedback && <p className="text-[0.8125rem] mt-1" style={{ color: pal.text }}>{last.feedback}</p>}
                <button type="button" onClick={onClose} className="btn-ghost-light mt-3 px-4 py-2 rounded-lg text-[0.8125rem]">Volver al quiz</button>
              </div>
            )}
            {!done && showFeedback && (
              <div className="rounded-lg p-3" style={{ border: `1px solid ${pal.border}`, background: pal.surface }}>
                <p className="text-[0.8125rem]" style={{ color: pal.text }}>{last!.feedback}</p>
              </div>
            )}
            {!done && hint && (
              <div className="rounded-lg p-3" style={{ border: `1px dashed ${pal.accent}` }}>
                <p className="font-mono text-[0.625rem] tracking-[0.18em] uppercase mb-1" style={{ color: pal.accent }}>Pista</p>
                <p className="text-[0.8125rem]" style={{ color: pal.text }}>{hint}</p>
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  )
}
