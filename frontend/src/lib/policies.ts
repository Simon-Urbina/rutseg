/**
 * Versión vigente de la política de privacidad y los términos de uso (§13). Al subirla, quien ya
 * tiene cuenta ve el aviso de cambios al entrar (components/ConsentGate.tsx). Debe coincidir con
 * CURRENT_POLICY_VERSION de backend/src/utils/policy.ts.
 */
export const POLICY_VERSION = '2.1'
export const POLICY_DATE = '30 de noviembre de 2026'

/** Lo principal que cambió en esta versión, para el aviso. */
export const POLICY_CHANGES: string[] = [
  'Si eliges "Aceptar todo" en el aviso de cookies, verás anuncios de Google AdSense, que ayudan a sostener RutSeg y pueden usar cookies de publicidad. Con "Solo esenciales" no hay anuncios.',
  'A quienes tienen entre 14 y 17 años se les muestran solo anuncios no personalizados, y en el panel de administración no hay anuncios.',
  'Puedes cambiar tu elección de cookies cuando quieras desde la política de privacidad.',
  'Para mejorar los cursos anotamos cuánto tiempo pasas en cada lab, si abres la terminal o ves una pista y si le preguntas algo a Uchi, sin guardar lo que le escribes.',
]

export type AgeGroup = 'adulto' | 'adolescente'
