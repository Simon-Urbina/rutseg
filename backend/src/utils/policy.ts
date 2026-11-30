/**
 * Versión vigente de la política de privacidad y los términos de uso (§13). Al cambiarla,
 * quien ya tiene cuenta ve el aviso para aceptarla al entrar. Debe coincidir con
 * POLICY_VERSION de frontend/src/lib/policies.ts.
 */
export const CURRENT_POLICY_VERSION = '2.1'

export type AgeGroup = 'adulto' | 'adolescente'
export const AGE_GROUPS: readonly AgeGroup[] = ['adulto', 'adolescente']
