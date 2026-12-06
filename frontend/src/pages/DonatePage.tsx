import { useState } from 'react'
import { useToast } from '../context/ToastContext'
import { api } from '../lib/api'
import { StudentShell } from './student/ui'
import PixelHeart from '../components/PixelHeart'

const BREB_KEY = '@3002167247'
const BREB_OWNER = 'Simón Urbina'
const PRESET_AMOUNTS = [5_000, 10_000, 20_000, 50_000]
const MIN_AMOUNT = 2_000
const MAX_AMOUNT = 5_000_000

const formatCop = (n: number) => `$${n.toLocaleString('es-CO')}`

const STEPS = [
  {
    title: 'Eliges cómo donar',
    body: 'La forma recomendada es la llave Bre-B: llega directo y sin comisiones. Si prefieres tarjeta, PSE o Nequi, puedes usar Wompi.',
  },
  {
    title: 'Envías tu aporte',
    body: `Con Bre-B, desde la app de tu banco o billetera envías a la llave ${BREB_KEY} y verificas que el destinatario sea ${BREB_OWNER}. Con Wompi, eliges el monto y te llevamos a su checkout seguro.`,
  },
  {
    title: 'Confirmación',
    body: 'Bre-B te muestra el comprobante al instante en tu app. Con Wompi vuelves a RutSeg a una página que te dice si el pago fue aprobado.',
  },
  {
    title: 'Tu aporte se convierte en RutSeg',
    body: 'Se usa para pagar los servidores (Railway, Vercel, Supabase), la IA de Uchi y el tiempo para crear laboratorios nuevos. RutSeg sigue siendo gratis para todos.',
  },
]

export default function DonatePage() {
  const { addToast } = useToast()
  const [selected, setSelected] = useState<number | null>(10_000)
  const [custom, setCustom] = useState('')
  const [loading, setLoading] = useState(false)

  const customAmount = custom ? Number(custom) : null
  const amount = customAmount ?? selected
  const amountValid = amount !== null && amount >= MIN_AMOUNT && amount <= MAX_AMOUNT

  const copyKey = async () => {
    try {
      await navigator.clipboard.writeText(BREB_KEY)
      addToast('Llave Bre-B copiada')
    } catch {
      addToast('No se pudo copiar. Selecciona la llave y cópiala manualmente.', 'error')
    }
  }

  const donateWithWompi = async () => {
    if (!amountValid || amount === null) return
    setLoading(true)
    try {
      const { checkoutUrl } = await api.post<{ checkoutUrl: string }>('/api/donations/checkout', { amount })
      window.location.href = checkoutUrl
    } catch (e) {
      addToast((e as Error).message, 'error')
      setLoading(false)
    }
  }

  return (
    <StudentShell>
      <header className="dn-hero">
        <PixelHeart size={96} beat />
        <div>
          <p className="st-kicker">Donar</p>
          <h1 className="st-h1">¡Gracias por <span className="dn-accent">pasar por aquí</span>!</h1>
          <p className="st-lead">
            RutSeg es gratis, en español y sin publicidad, y lo sostengo yo solo. Solo entrar a esta página ya significa mucho.
            Si además quieres aportar, aquí te explico paso a paso qué va a pasar.
          </p>
        </div>
      </header>

      <section className="st-section" aria-labelledby="pasos-h">
        <h2 id="pasos-h" className="st-h2 mb-4">Paso a paso</h2>
        <ol className="dn-steps">
          {STEPS.map(({ title, body }, i) => (
            <li key={title}>
              <span className="dn-step-n" aria-hidden="true">{i + 1}</span>
              <div>
                <b>{title}</b>
                <p>{body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <div className="dn-options">
        <section className="st-panel dn-breb" aria-labelledby="breb-h">
          <p className="st-kicker">Opción 1 · <span className="st-good">recomendada, sin comisión</span></p>
          <h2 id="breb-h" className="st-h2">Llave Bre-B</h2>
          <p className="st-muted mt-3">
            Abre la app de tu banco o billetera, busca <b>Enviar con llave Bre-B</b> e ingresa esta llave. Antes de confirmar,
            verifica que aparezca <b>{BREB_OWNER}</b> como destinatario.
          </p>
          <div className="dn-key">
            <span className="select-all">{BREB_KEY}</span>
            <button type="button" onClick={copyKey} className="btn-neon st-btn-sm">Copiar llave</button>
          </div>
          <p className="st-muted text-[0.9rem] m-0">Titular: {BREB_OWNER} · Monto: el que tú quieras</p>
        </section>

        <section className="dn-wompi" aria-labelledby="wompi-h">
          <p className="st-kicker">Opción 2</p>
          <h2 id="wompi-h" className="st-h2">Tarjeta, PSE o Nequi con Wompi</h2>
          <p className="st-muted mt-3">
            Elige un monto y te llevamos al checkout de Wompi. Tus datos de pago los maneja Wompi directamente; RutSeg nunca ve ni guarda tu tarjeta.
          </p>
          <div className="st-chips mt-4" role="group" aria-label="Montos sugeridos">
            {PRESET_AMOUNTS.map(value => (
              <button key={value} type="button" className="st-chip" aria-pressed={!custom && selected === value}
                onClick={() => { setSelected(value); setCustom('') }}>
                {formatCop(value)}
              </button>
            ))}
          </div>
          <div className="st-field">
            <label className="st-label" htmlFor="custom-amount">Otro monto (COP)</label>
            <input id="custom-amount" type="text" inputMode="numeric" placeholder="Ej: 15000" value={custom}
              onChange={e => setCustom(e.target.value.replace(/\D/g, '').slice(0, 7))} className="st-input" aria-describedby="monto-hint" />
            <span id="monto-hint" className={amount !== null && !amountValid ? 'st-error' : 'st-hint'}>
              Mínimo {formatCop(MIN_AMOUNT)} · máximo {formatCop(MAX_AMOUNT)}
            </span>
          </div>
          <div className="st-actions">
            <button type="button" onClick={donateWithWompi} disabled={!amountValid || loading} className="btn-neon st-btn-sm disabled:opacity-40">
              {loading ? 'Abriendo Wompi…' : amountValid && amount !== null ? `Donar ${formatCop(amount)} con Wompi` : 'Donar con Wompi'}
            </button>
          </div>
        </section>
      </div>

      <p className="st-note st-section">
        <b>Transparencia.</b> Las donaciones las recibe {BREB_OWNER} como persona natural para cubrir los costos de RutSeg.
        Son voluntarias, no dan beneficios dentro de la plataforma (puntos, certificados ni ranking) y no son deducibles de impuestos.
      </p>
    </StudentShell>
  )
}
