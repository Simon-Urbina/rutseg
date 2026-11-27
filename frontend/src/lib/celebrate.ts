/** Avisa que el usuario acaba de ganar XP (quiz, actividad, lab), para revisar
 * si ganó una insignia y celebrarla sin esperar a cambiar de página. */
export const PROGRESS_EVENT = 'rutseg:progress'

export function notifyProgress(): void {
  window.dispatchEvent(new Event(PROGRESS_EVENT))
}
