/**
 * Versión vigente de la política de privacidad y los términos de uso (§13). Al subirla, quien ya
 * tiene cuenta ve el aviso de cambios al entrar (components/ConsentGate.tsx). Debe coincidir con
 * CURRENT_POLICY_VERSION de backend/src/utils/policy.ts.
 */
export const POLICY_VERSION = '2.0'
export const POLICY_DATE = '29 de noviembre de 2026'
/**
 * Último ajuste dentro de la misma versión: aclaraciones que no piden aceptar de nuevo. Si un cambio
 * sí debe avisarse, se sube POLICY_VERSION (y CURRENT_POLICY_VERSION del backend) en vez de esto.
 */
export const POLICY_UPDATED = '30 de noviembre de 2026'

/** Lo principal que cambió en esta versión, para el aviso. */
export const POLICY_CHANGES: string[] = [
  'RutSeg es para personas de 14 años o más; de 14 a 17, con autorización de su papá, mamá o tutor.',
  'Cada dato que guardamos, para qué, dónde, por cuánto tiempo y quién lo ve, en una tabla.',
  'Quiénes nos ayudan a operar RutSeg (Supabase, Vercel, Railway, Groq, Google y Wompi) y en qué país están tus datos.',
  'Cómo consultar, corregir o borrar tus datos, y en cuántos días respondemos.',
  'Reglas del foro, qué acredita un certificado y qué pasa si se incumplen los términos.',
]

export type AgeGroup = 'adulto' | 'adolescente'
