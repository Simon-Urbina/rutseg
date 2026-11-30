import type { OverviewTile } from '../../../lib/adminApi'

const QUESTION: Record<OverviewTile['area'], string> = {
  llegan: '¿Llega gente nueva?',
  vuelven: '¿Vuelven?',
  terminan: '¿Terminan lo que empiezan?',
  cuesta: '¿Qué les cuesta?',
}

/** Mini gráfica de línea; se oculta a lectores de pantalla (la cifra y la frase ya lo dicen). */
function Sparkline({ values }: { values: number[] }) {
  if (values.length < 2) return <div className="h-10" aria-hidden="true" />
  const max = Math.max(1, ...values)
  const w = 120, h = 36
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * w},${h - 3 - (v / max) * (h - 6)}`).join(' ')
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="block w-full h-10 my-2" preserveAspectRatio="none" aria-hidden="true">
      <polyline fill="none" strokeWidth="2.5" strokeLinejoin="round" style={{ stroke: 'var(--adm-cyan)' }} points={pts} vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

/** Barra de porcentaje para "vuelven" (cuando hay cifra). */
function Meter({ value }: { value: string }) {
  const n = Number.parseFloat(value)
  if (Number.isNaN(n)) return <div className="h-10" aria-hidden="true" />
  return (
    <div className="h-10 flex items-center" aria-hidden="true">
      <div className="h-2.5 w-full rounded-full" style={{ background: 'var(--adm-line)' }}>
        <div className="h-2.5 rounded-full" style={{ width: `${Math.max(3, Math.min(100, n))}%`, background: 'var(--adm-cyan)' }} />
      </div>
    </div>
  )
}

/** Las cuatro preguntas, cada una con su cifra, la comparación y la frase que la explica. */
export default function QuestionTiles({ tiles, onOpenDetail }: { tiles: OverviewTile[]; onOpenDetail: () => void }) {
  return (
    <section aria-labelledby="preguntas-titulo" className="mt-14">
      <h2 id="preguntas-titulo" className="adm-display text-[1.4rem] font-extrabold m-0" style={{ color: 'var(--adm-text)' }}>
        Las cuatro preguntas
      </h2>
      <ul className="list-none p-0 mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {tiles.map(t => (
          <li key={t.area} className="adm-card p-4 flex flex-col">
            <h3 className="adm-display text-[1rem] font-semibold m-0" style={{ color: 'var(--adm-text)' }}>{QUESTION[t.area]}</h3>
            <p className="m-0 mt-2">
              <span className="adm-display text-[1.8rem] font-extrabold leading-none" style={{ color: 'var(--adm-text)' }}>{t.value}</span>
              {t.comparison && <span className="ml-2 text-[0.8125rem]" style={{ color: 'var(--adm-muted)' }}>{t.comparison}</span>}
            </p>
            {t.area === 'vuelven' ? <Meter value={t.value} /> : <Sparkline values={t.series} />}
            <p className="m-0 text-[0.875rem] flex-1" style={{ color: 'var(--adm-muted)' }}>{t.sentence}</p>
            <button type="button" onClick={onOpenDetail} className="adm-link self-start mt-3 text-[0.8125rem] bg-transparent p-0">
              Ver el detalle
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
