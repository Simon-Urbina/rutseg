import { useCallback, useEffect, useRef, useState } from 'react'

/** Mensaje corto después de una acción: lo leen los lectores de pantalla y se borra solo. */
export function useStatusMessage(): [string, (message: string) => void] {
  const [message, setMessage] = useState('')
  const timer = useRef<number | undefined>(undefined)
  const show = useCallback((m: string) => {
    setMessage(m)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setMessage(''), 4000)
  }, [])
  useEffect(() => () => window.clearTimeout(timer.current), [])
  return [message, show]
}
