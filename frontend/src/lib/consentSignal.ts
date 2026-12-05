import { useEffect, useState } from 'react'

/**
 * El aviso de la política (ConsentGate) y la celebración de insignias no deben salir a la vez:
 * mientras el aviso esté abierto, o todavía no se sepa si hace falta, la celebración espera.
 */
const EVENT = 'rutseg:consent-pending'
let pending = false

export function setConsentPending(value: boolean) {
  if (pending === value) return
  pending = value
  window.dispatchEvent(new Event(EVENT))
}

export function useConsentPending(): boolean {
  const [value, setValue] = useState(pending)
  useEffect(() => {
    const sync = () => setValue(pending)
    window.addEventListener(EVENT, sync)
    sync()
    return () => window.removeEventListener(EVENT, sync)
  }, [])
  return value
}
