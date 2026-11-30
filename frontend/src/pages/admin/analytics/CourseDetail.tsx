import { useEffect, useId, useState } from 'react'
import { Link } from 'react-router-dom'
import { adminApi, type FunnelCourseDetail, type Reading } from '../../../lib/adminApi'
import { SeverityMark } from './readingUi'

const cell = 'px-3 py-2 text-left align-top'
const dateFmt = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', timeZone: 'America/Bogota' }) : 'sin fecha'

function Table({ caption, head, rows }: { caption: string; head: string[]; rows: (string | number)[][] }) {
  return (
    <div className="overflow-x-auto mt-4">
      <table className="w-full text-[0.875rem] border-collapse">
        <caption className="text-left adm-display font-semibold text-[1rem] mb-2" style={{ color: 'var(--adm-text)' }}>{caption}</caption>
        <thead>
          <tr style={{ borderBottom: '1px solid var(--adm-line)', color: 'var(--adm-muted)' }}>
            {head.map((h, i) => <th key={h} scope="col" className={cell} style={i > 0 ? { textAlign: 'right' } : undefined}>{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} style={{ borderBottom: '1px solid var(--adm-line)', color: 'var(--adm-text)' }}>
              {r.map((v, j) => j === 0
                ? <th key={j} scope="row" className={`${cell} font-normal`}>{v}</th>
                : <td key={j} className={`${cell} tabular-nums`} style={{ textAlign: 'right' }}>{v}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** Notas del curso (lecturas), quiénes no han vuelto y el detalle lab por lab. Se monta con key={courseId}. */
export default function CourseDetail({ courseId, readings }: { courseId: string; readings: Reading[] }) {
  const [detail, setDetail] = useState<FunnelCourseDetail | null>(null)
  const [error, setError] = useState('')
  const [showStalled, setShowStalled] = useState(false)
  const stalledId = useId()

  useEffect(() => {
    let alive = true
    adminApi.getFunnelCourse(courseId)
      .then(d => { if (alive) setDetail(d) })
      .catch(e => { if (alive) setError((e as Error).message) })
    return () => { alive = false }
  }, [courseId])

  const notes = readings.filter(r => r.courseId === courseId && r.severity !== 'info').slice(0, 3)
  const stalled = detail?.stalled ?? []

  return (
    <div className="mt-6">
      {notes.length > 0 ? (
        <ul className="list-none p-0 m-0 grid gap-5 md:grid-cols-3">
          {notes.map(n => (
            <li key={n.id} className="adm-note" data-severity={n.severity}>
              <div className="flex items-center gap-2">
                <SeverityMark severity={n.severity} size={22} />
                <h3 className="adm-display text-[1rem] font-semibold m-0" style={{ color: 'var(--adm-text)' }}>{n.title}</h3>
              </div>
              <p className="mt-1 mb-0 text-[0.9rem]" style={{ color: 'var(--adm-muted)' }}>{n.what}</p>
              {n.action && <p className="mt-1 mb-0 text-[0.9rem]" style={{ color: 'var(--adm-text)' }}>{n.action}</p>}
            </li>
          ))}
        </ul>
      ) : (
        <p className="m-0" style={{ color: 'var(--adm-muted)' }}>Nada que vigilar en este curso por ahora.</p>
      )}

      {error && <p className="mt-4" role="alert" style={{ color: 'var(--adm-bad)' }}>{error}</p>}

      {stalled.length > 0 && (
        <div className="mt-5">
          <button type="button" className="adm-chip" aria-expanded={showStalled} aria-controls={stalledId} onClick={() => setShowStalled(v => !v)}>
            {showStalled ? 'Ocultar' : `Ver quiénes no han vuelto (${stalled.length})`}
          </button>
          {showStalled && (
            <ul id={stalledId} className="list-none p-0 mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {stalled.map(s => (
                <li key={s.userId} className="text-[0.9rem]" style={{ color: 'var(--adm-muted)' }}>
                  <Link to={`/admin/users/${s.userId}`} className="adm-link">{s.username}</Link>
                  {' '}· se quedó en el lab {s.step} · última vez {dateFmt(s.lastSeenAt)}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {detail && (
        <details className="mt-6 adm-details">
          <summary className="cursor-pointer font-semibold py-2" style={{ color: 'var(--adm-text)' }}>Detalle de cada lab</summary>
          <Table
            caption="Lab por lab"
            head={['Lab', 'Llegaron', 'Aprobaron', 'Se quedaron', 'Intentos', 'Minutos']}
            rows={detail.labs.map(l => [
              `${l.step}. ${l.title}`, l.started, l.completed, l.stuckActive + l.stuckInactive + l.stuckAbandoned,
              l.avgAttempts ?? '—', l.avgMinutes != null ? l.avgMinutes : '—',
            ])}
          />
          {detail.questions.length > 0 && (
            <Table
              caption="Preguntas que más se fallan"
              head={['Pregunta', 'Respuestas', 'Error']}
              rows={detail.questions.map(q => [`Lab ${q.step}, pregunta ${q.questionOrder}: ${q.questionText}`, q.answers, `${Math.round(q.errorPercent)} %`])}
            />
          )}
          {detail.activities.length > 0 && (
            <Table
              caption="Actividades"
              head={['Actividad', 'La intentaron', 'La lograron']}
              rows={detail.activities.map(a => [`Lab ${a.step}: ${a.title}`, a.usersTried, a.usersSucceeded])}
            />
          )}
        </details>
      )}
    </div>
  )
}
