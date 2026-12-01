import { SimpleMarkdown } from '../../components/Markdown'
import { ACTIVITY_LABELS } from '../../components/activities/InteractiveActivityPanel'
import type { ActivityType } from '../../components/activities/types'

export interface PracticeActivityData {
  id: string
  title: string
  instructionsMarkdown: string
  activityType?: ActivityType
}

/**
 * Una actividad dentro de la lectura, donde el lab dice "Pruébalo tú": qué hay que hacer y el botón
 * que abre el panel de la actividad. Al resolverla, la respuesta queda registrada para el envío.
 */
export default function PracticeActivity({ activity, number, done, response, isDark, onOpen }: {
  activity: PracticeActivityData; number: number; done: boolean; response?: string; isDark: boolean; onOpen: () => void
}) {
  const type = activity.activityType ?? 'terminal'
  const headId = `actividad-${activity.id}`
  return (
    <section className={`lab-practice${done ? ' is-done' : ''}`} aria-labelledby={headId}>
      <p className="st-kicker">Actividad {number} · {ACTIVITY_LABELS[type] ?? 'Práctica'}</p>
      <h3 id={headId}>{activity.title}</h3>
      <SimpleMarkdown content={activity.instructionsMarkdown} isDark={isDark} />
      {done ? (
        <div className="mt-4">
          <p className="st-good font-semibold m-0">Hecha. Tu respuesta quedó registrada.</p>
          {response && <pre className="lab-response">{response}</pre>}
        </div>
      ) : (
        <button type="button" className="btn-neon mt-4" onClick={onOpen}>
          {type === 'terminal' ? 'Abrir la terminal' : 'Abrir la actividad'}
        </button>
      )}
    </section>
  )
}
