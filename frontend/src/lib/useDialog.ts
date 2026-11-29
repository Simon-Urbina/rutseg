import { useEffect, useRef, type RefObject } from 'react'

const FOCUSABLE = [
  'a[href]', 'button:not([disabled])', 'input:not([disabled]):not([type="hidden"])', 'select:not([disabled])',
  'textarea:not([disabled])', '[tabindex]:not([tabindex="-1"])', '[contenteditable="true"]',
].join(',')

function focusables(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE))
    .filter(el => el.getAttribute('aria-hidden') !== 'true' && !el.closest('[inert]') && el.getClientRects().length > 0)
}

/**
 * Comportamiento de diálogo modal para teclado y lector de pantalla (WCAG 2.1.2, 2.4.3):
 * al abrir, el foco entra al diálogo (al contenedor, para que se anuncie su título);
 * Tab y Shift+Tab no salen de él; Escape lo cierra; al cerrar, el foco vuelve a donde estaba.
 *
 * El contenedor debe tener role="dialog" (o "alertdialog"), aria-modal y aria-labelledby.
 * `initialFocus` sirve cuando lo natural es escribir de una vez (la terminal).
 */
export function useDialog(
  ref: RefObject<HTMLElement | null>,
  open: boolean,
  onClose?: () => void,
  initialFocus?: RefObject<HTMLElement | null>,
) {
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useEffect(() => {
    if (!open) return
    const node = ref.current
    if (!node) return
    const previous = document.activeElement as HTMLElement | null
    if (!node.hasAttribute('tabindex')) node.setAttribute('tabindex', '-1')
    ;(initialFocus?.current ?? node).focus({ preventScroll: true })

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && closeRef.current) {
        e.stopPropagation()
        closeRef.current()
        return
      }
      if (e.key !== 'Tab') return
      const items = focusables(node)
      if (items.length === 0) { e.preventDefault(); node.focus(); return }
      const first = items[0], last = items[items.length - 1]
      const active = document.activeElement
      if (e.shiftKey && (active === first || active === node || !node.contains(active))) {
        e.preventDefault(); last.focus()
      } else if (!e.shiftKey && (active === last || !node.contains(active))) {
        e.preventDefault(); first.focus()
      }
    }
    document.addEventListener('keydown', onKey, true)
    return () => {
      document.removeEventListener('keydown', onKey, true)
      if (previous && document.contains(previous)) previous.focus({ preventScroll: true })
    }
  }, [open, ref, initialFocus])
}
