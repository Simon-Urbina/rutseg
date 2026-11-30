/**
 * §13, opción A: los anuncios de Google AdSense solo se cargan si la persona eligió "Aceptar todo"
 * en el aviso de cookies, nunca en el panel de admin, y a quien tiene entre 14 y 17 años (o cuya
 * edad aún no sabemos con la sesión abierta) se le piden anuncios no personalizados.
 * Puro, para probarlo con node.
 */
export const ADS_CLIENT = 'ca-pub-2711938359379025'
/** Dónde guarda el aviso de cookies la elección ('all' | 'essential') y el evento que avisa que cambió. */
export const CONSENT_KEY = 'cookie_consent'
export const CONSENT_EVENT = 'rutseg:cookie-consent'

export type AdsMode = 'none' | 'personalized' | 'non-personalized'

export function adsDecision(input: {
  consent: string | null
  path: string
  loggedIn: boolean
  ageGroup: 'adulto' | 'adolescente' | null
}): AdsMode {
  if (input.consent !== 'all') return 'none'
  if (input.path === '/admin' || input.path.startsWith('/admin/')) return 'none'
  if (input.loggedIn && input.ageGroup !== 'adulto') return 'non-personalized'
  return 'personalized'
}
