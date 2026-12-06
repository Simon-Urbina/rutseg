import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../lib/api'
import { StudentShell } from './student/ui'
import PixelHeart from '../components/PixelHeart'

type WompiStatus = 'APPROVED' | 'PENDING' | 'DECLINED' | 'VOIDED' | 'ERROR'

const MESSAGES: Record<WompiStatus | 'UNKNOWN', { title: string; body: string; ok: boolean }> = {
  APPROVED: { title: '¡Donación recibida!', body: 'Muchas gracias por apoyar RutSeg. Tu aporte ayuda a mantener la plataforma gratis para todos.', ok: true },
  PENDING:  { title: 'Tu pago está en proceso', body: 'Wompi todavía está confirmando la transacción (pasa a veces con PSE). Te llegará el resultado por correo.', ok: true },
  DECLINED: { title: 'El pago no se completó', body: 'Tu banco o Wompi rechazó la transacción y no se hizo ningún cobro. Puedes intentarlo de nuevo o usar la llave Bre-B.', ok: false },
  VOIDED:   { title: 'El pago fue anulado', body: 'La transacción se anuló y no se hizo ningún cobro.', ok: false },
  ERROR:    { title: 'Hubo un error con el pago', body: 'No se hizo ningún cobro. Puedes intentarlo de nuevo o usar la llave Bre-B.', ok: false },
  UNKNOWN:  { title: 'No pudimos confirmar tu donación', body: 'Si Wompi te mostró el pago como aprobado, revisa el correo que te enviaron: ese es tu comprobante.', ok: false },
}

export default function DonationResultPage() {
  const [params] = useSearchParams()
  const transactionId = params.get('id')

  const [status, setStatus] = useState<WompiStatus | 'UNKNOWN' | null>(transactionId ? null : 'UNKNOWN')
  const [amountCop, setAmountCop] = useState<number | null>(null)

  useEffect(() => {
    if (!transactionId) return
    api.get<{ status: WompiStatus; amountCop: number }>(`/api/donations/status/${encodeURIComponent(transactionId)}`)
      .then(res => {
        setStatus(res.status in MESSAGES ? res.status : 'UNKNOWN')
        setAmountCop(res.amountCop)
      })
      .catch(() => setStatus('UNKNOWN'))
  }, [transactionId])

  const msg = status ? MESSAGES[status] : null

  return (
    <StudentShell>
      <div className="st-narrow mx-auto text-center" role="status" aria-live="polite">
        {!msg ? (
          <p className="st-empty">Consultando tu donación…</p>
        ) : (
          <>
            <div className="mb-6 flex justify-center" style={{ opacity: msg.ok ? 1 : 0.45, filter: msg.ok ? undefined : 'grayscale(0.6)' }}>
              <PixelHeart size={104} beat={status === 'APPROVED'} />
            </div>
            <p className="st-kicker">Donaciones</p>
            <h1 className="st-h1 mx-auto">{msg.title}</h1>
            {status === 'APPROVED' && amountCop !== null && (
              <p className="font-mono text-[1rem] mb-3" style={{ color: 'var(--ex-gold)' }}>${amountCop.toLocaleString('es-CO')} COP</p>
            )}
            <p className="st-lead mx-auto">{msg.body}</p>
            <div className="st-actions justify-center">
              {!msg.ok && <Link to="/donar" className="btn-neon st-btn-sm">Volver a donaciones</Link>}
              <Link to="/" className="btn-ghost-light st-btn-sm">Ir al inicio</Link>
            </div>
          </>
        )}
      </div>
    </StudentShell>
  )
}
