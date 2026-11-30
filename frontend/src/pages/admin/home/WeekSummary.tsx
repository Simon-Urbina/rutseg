import { Link } from 'react-router-dom'
import type { AnalyticsOverview, OverviewTile } from '../../../lib/adminApi'
import { ReadingItem } from '../analytics/readingUi'
import type { Check } from './summary'

const FIGURES: { area: OverviewTile['area']; label: string }[] = [
  { area: 'llegan', label: 'Personas nuevas' },
  { area: 'vuelven', label: 'Vuelven al día siguiente' },
  { area: 'terminan', label: 'Labs aprobados' },
]

/** Lo más importante del parte de la semana (las mismas lecturas de Estadísticas) y tres cifras. */
export default function WeekSummary({ overview, onRetry }: { overview: Check<AnalyticsOverview>; onRetry: () => void }) {
  const data = overview.status === 'ok' ? overview.data : null
  const readings = data?.readings.slice(0, 3) ?? []
  const tiles = data ? FIGURES.map(f => ({ ...f, tile: data.tiles.find(t => t.area === f.area) })).filter(f => f.tile) : []

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-10 mt-14">
      <section aria-labelledby="semana-titulo" aria-busy={overview.status === 'loading'}>
        <h2 id="semana-titulo" className="adm-display text-[1.4rem] font-extrabold m-0" style={{ color: 'var(--adm-text)' }}>Esta semana en RutSeg</h2>
        <p className="mt-1 mb-2" style={{ color: 'var(--adm-muted)' }}>Lo más importante del parte de Estadísticas.</p>

        {overview.status === 'loading' && <p style={{ color: 'var(--adm-muted)' }}>Preparando el resumen de la semana…</p>}
        {overview.status === 'error' && (
          <div role="alert">
            <p className="mb-2" style={{ color: 'var(--adm-text)' }}>No se pudo preparar el resumen de la semana. Lo de arriba sí está al día.</p>
            <button type="button" className="adm-chip" aria-label="Intentar de nuevo con el resumen de la semana" onClick={onRetry}>Intentar de nuevo</button>
          </div>
        )}
        {data && readings.length === 0 && <p style={{ color: 'var(--adm-muted)' }}>Todavía no hay datos de esta semana.</p>}
        {readings.length > 0 && (
          <div className="divide-y divide-[var(--adm-line)] border-b border-[var(--adm-line)]">
            {readings.map(r => <ReadingItem key={r.id} reading={r} />)}
          </div>
        )}
        {data && (
          <p className="mt-4 mb-0">
            <Link to="/admin/analytics" className="adm-link">Ver el parte completo y preguntarle a Uchi</Link>
          </p>
        )}
      </section>

      {tiles.length > 0 && (
        <section aria-labelledby="cifras-titulo">
          <h2 id="cifras-titulo" className="adm-display text-[1.4rem] font-extrabold m-0" style={{ color: 'var(--adm-text)' }}>En cifras</h2>
          <dl className="adm-card mt-4 mb-0 divide-y divide-[var(--adm-line)]">
            {tiles.map(({ area, label, tile }) => (
              <div key={area} className="px-5 py-4">
                <dt style={{ color: 'var(--adm-muted)' }}>{label}</dt>
                <dd className="m-0 adm-display text-[1.9rem] font-extrabold leading-tight" style={{ color: 'var(--adm-text)' }}>{tile!.value}</dd>
                {tile!.comparison && <dd className="m-0 text-[0.9rem]" style={{ color: 'var(--adm-muted)' }}>{tile!.comparison}</dd>}
              </div>
            ))}
          </dl>
        </section>
      )}
    </div>
  )
}
