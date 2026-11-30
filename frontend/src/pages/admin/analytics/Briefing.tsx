import type { AnalyticsOverview } from '../../../lib/adminApi'
import { ReadingItem } from './readingUi'

const fmt = (iso: string, withMonth: boolean) =>
  new Date(iso).toLocaleDateString('es-CO', { day: 'numeric', ...(withMonth ? { month: 'long' } : {}), timeZone: 'America/Bogota' })

function periodLine(o: AnalyticsOverview): string {
  if (o.period === 'todo') return 'Desde el inicio de RutSeg, sin comparar con otro periodo.'
  const sameMonth = new Date(o.from).getMonth() === new Date(o.to).getMonth()
  const days = o.period === 'semana' ? 7 : 30
  return `Del ${fmt(o.from, !sameMonth)} al ${fmt(o.to, true)}, comparado con los ${days} días anteriores.`
}

/** El parte: titular, periodo y las lecturas ordenadas por urgencia (3 a la vista, el resto plegado). */
export default function Briefing({ overview }: { overview: AnalyticsOverview }) {
  const top = overview.readings.slice(0, 3)
  const rest = overview.readings.slice(3)
  return (
    <section aria-labelledby="parte-titulo">
      <h2 id="parte-titulo" className="adm-display text-[clamp(1.7rem,3.2vw,2.4rem)] font-extrabold leading-[1.1] m-0 max-w-[24ch]" style={{ color: 'var(--adm-text)' }}>
        {overview.headline}
      </h2>
      <p className="mt-2 mb-2" style={{ color: 'var(--adm-muted)' }}>{periodLine(overview)}</p>
      {top.length === 0 ? (
        <p className="mt-6" style={{ color: 'var(--adm-muted)' }}>
          Cuando haya registros, labs aprobados o actividad en el foro, aquí aparecerá qué pasó y qué hacer.
        </p>
      ) : (
        <div className="divide-y divide-[var(--adm-line)]">
          {top.map(r => <ReadingItem key={r.id} reading={r} />)}
        </div>
      )}
      {rest.length > 0 && (
        <details className="mt-2 adm-details">
          <summary className="cursor-pointer font-semibold py-2" style={{ color: 'var(--adm-text)' }}>
            Ver las otras {rest.length} lecturas
          </summary>
          <div className="divide-y divide-[var(--adm-line)]">
            {rest.map(r => <ReadingItem key={r.id} reading={r} />)}
          </div>
        </details>
      )}
    </section>
  )
}
