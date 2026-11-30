import { Link } from 'react-router-dom'
import { SeverityMark } from '../analytics/readingUi'
import { ago, excerpt, homeTitle, urgentItems, type A11yReportLite, type Check, type ForumReportLite, type UrgentItem } from './summary'

export type UrgentSource = 'foro' | 'accesibilidad'

function Row({ item, now, onRetry }: { item: UrgentItem; now: Date; onRetry: (s: UrgentSource) => void }) {
  let title: string
  let detail: string
  let action: React.ReactNode
  const bad = item.kind === 'foro' || item.kind === 'accesibilidad'
  switch (item.kind) {
    case 'foro':
      title = item.count === 1 ? '1 comentario del foro reportado' : `${item.count} comentarios del foro reportados`
      detail = `El reporte más viejo es de ${ago(item.oldestAt, now)}.`
        + (item.hidden === 0 ? '' : item.hidden === 1 ? ' 1 está oculto hasta que lo revises.' : ` ${item.hidden} están ocultos hasta que los revises.`)
      action = <Link to="/admin/foro" className="adm-button no-underline whitespace-nowrap">Revisar el foro</Link>
      break
    case 'accesibilidad':
      title = item.count === 1 ? '1 barrera de accesibilidad reportada' : `${item.count} barreras de accesibilidad reportadas`
      detail = `${item.count === 1 ? '' : 'La más reciente: '}"${excerpt(item.latest.description)}"`
        + (item.latest.page ? ` · desde ${item.latest.page}` : '') + `, ${ago(item.latest.createdAt, now)}.`
      action = <Link to="/admin/accesibilidad" className="adm-button no-underline whitespace-nowrap">{item.count === 1 ? 'Ver el reporte' : 'Ver los reportes'}</Link>
      break
    case 'foro-error':
      title = 'No se pudo revisar el foro'
      detail = 'No sabemos si hay comentarios reportados. Puede que el servidor no esté en línea.'
      action = <button type="button" className="adm-chip whitespace-nowrap" aria-label="Intentar de nuevo con el foro" onClick={() => onRetry('foro')}>Intentar de nuevo</button>
      break
    case 'accesibilidad-error':
      title = 'No se pudieron revisar los reportes de accesibilidad'
      detail = 'No sabemos si hay barreras reportadas. Puede que el servidor no esté en línea.'
      action = <button type="button" className="adm-chip whitespace-nowrap" aria-label="Intentar de nuevo con accesibilidad" onClick={() => onRetry('accesibilidad')}>Intentar de nuevo</button>
      break
  }
  return (
    <li className="grid grid-cols-[30px_minmax(0,1fr)] sm:grid-cols-[30px_minmax(0,1fr)_auto] gap-x-4 gap-y-3 items-start py-4 border-b border-[var(--adm-line)]">
      <SeverityMark severity={bad ? 'mal' : 'ojo'} size={30} />
      <div className="min-w-0">
        <h3 className="adm-display text-[1.15rem] font-semibold m-0" style={{ color: 'var(--adm-text)' }}>{title}</h3>
        <p className="mt-1 mb-0 break-words" style={{ color: 'var(--adm-muted)' }}>{detail}</p>
      </div>
      <div className="col-start-2 sm:col-start-3 sm:self-center">{action}</div>
    </li>
  )
}

/** El estado de la página (h1) y lo que hay por atender en el foro y en accesibilidad. */
export default function UrgentList({ forum, a11y, now, onRetry }: {
  forum: Check<ForumReportLite[]>
  a11y: Check<A11yReportLite[]>
  now: Date
  onRetry: (s: UrgentSource) => void
}) {
  const title = homeTitle(forum, a11y)
  const items = urgentItems(forum, a11y)
  return (
    <section aria-labelledby="inicio-titulo">
      <h1 id="inicio-titulo" className="adm-display text-[clamp(2rem,4vw,3rem)] font-extrabold leading-[1.08] mt-1 mb-2 max-w-[22ch]" style={{ color: 'var(--adm-text)' }}>
        {title}
      </h1>
      {title === 'Nada por atender hoy' && (
        <p className="flex items-center gap-3 mt-3 mb-0" style={{ color: 'var(--adm-muted)' }}>
          <SeverityMark severity="bien" size={24} />
          Sin reportes del foro ni de accesibilidad.
        </p>
      )}
      {items.length > 0 && (
        <>
          <h2 className="sr-only">Por atender</h2>
          <ul className="list-none p-0 mt-4 mb-0">
            {items.map(item => <Row key={item.kind} item={item} now={now} onRetry={onRetry} />)}
          </ul>
        </>
      )}
    </section>
  )
}
