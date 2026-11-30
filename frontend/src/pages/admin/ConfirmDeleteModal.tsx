import { useId, useRef, useState } from 'react'
import { useDialog } from '../../lib/useDialog'

interface Props {
  open: boolean
  title: string
  warningDetail?: string
  requireTypedSlug?: string
  onCancel: () => void
  onConfirm: () => Promise<void>
}

/** Confirmación de borrado (curso, módulo, lab, pregunta). Para lo grande exige escribir el slug. */
export default function ConfirmDeleteModal({ open, title, warningDetail, requireTypedSlug, onCancel, onConfirm }: Props) {
  const [typed, setTyped] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const panelRef = useRef<HTMLDivElement>(null)
  const ids = { title: useId(), desc: useId(), input: useId() }
  useDialog(panelRef, open, () => { if (!loading) onCancel() })

  if (!open) return null

  const canConfirm = !requireTypedSlug || typed.trim() === requireTypedSlug

  const handleConfirm = async () => {
    setLoading(true)
    setError('')
    try {
      await onConfirm()
      setTyped('')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6" style={{ background: 'rgba(5,10,28,0.72)' }} onClick={onCancel}>
      <div
        ref={panelRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={ids.title}
        aria-describedby={warningDetail ? ids.desc : undefined}
        className="adm-card w-full max-w-md p-6 sm:p-7 border-l-[3px] border-l-[var(--adm-bad)] [overflow-wrap:anywhere]"
        onClick={e => e.stopPropagation()}
      >
        <h2 id={ids.title} className="adm-display text-[1.3rem] font-extrabold m-0 mb-2" style={{ color: 'var(--adm-text)' }}>
          ¿Borrar {title}?
        </h2>
        <p id={ids.desc} className="m-0 mb-4" style={{ color: 'var(--adm-muted)' }}>
          {warningDetail ? `${warningDetail} ` : ''}No se puede deshacer.
        </p>
        {requireTypedSlug && (
          <div className="mb-4">
            <label htmlFor={ids.input} className="block font-semibold" style={{ color: 'var(--adm-text)' }}>
              Escribe <span className="font-mono">{requireTypedSlug}</span> para confirmar
            </label>
            <input id={ids.input} type="text" value={typed} autoComplete="off" onChange={e => setTyped(e.target.value)} className="adm-input" />
          </div>
        )}
        {error && <p role="alert" className="mt-0 mb-4" style={{ color: 'var(--adm-bad)' }}>{error}</p>}
        <div className="flex flex-wrap gap-4 items-center justify-end">
          <button type="button" onClick={onCancel} className="adm-text-btn">Cancelar</button>
          <button type="button" onClick={handleConfirm} disabled={!canConfirm || loading} className="adm-btn-bad-solid">
            {loading ? 'Borrando…' : 'Sí, borrar'}
          </button>
        </div>
      </div>
    </div>
  )
}
