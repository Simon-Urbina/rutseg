/** Test de perfil (§10): opciones y la ruta que se recomienda según el interés y el nivel. */
export type Studies = 'sistemas' | 'otra_ingenieria' | 'otra_carrera' | 'colegio_autodidacta'
export type Interest = 'atacar' | 'defender' | 'programar' | 'no_se'
export type Level = 'nada' | 'basico' | 'avanzado'

export const STUDIES: { id: Studies; label: string }[] = [
  { id: 'sistemas', label: 'Ingeniería de sistemas o de software' },
  { id: 'otra_ingenieria', label: 'Otra ingeniería' },
  { id: 'otra_carrera', label: 'Otra carrera' },
  { id: 'colegio_autodidacta', label: 'Estoy en el colegio o aprendo por mi cuenta' },
]
export const INTERESTS: { id: Interest; label: string }[] = [
  { id: 'atacar', label: 'Atacar: pentesting y hacking ético' },
  { id: 'defender', label: 'Defender: redes, monitoreo y respuesta' },
  { id: 'programar', label: 'Programar seguro' },
  { id: 'no_se', label: 'Aún no sé' },
]
export const LEVELS: { id: Level; label: string }[] = [
  { id: 'nada', label: 'Nada todavía' },
  { id: 'basico', label: 'Lo básico (redes, Linux o web)' },
  { id: 'avanzado', label: 'Ya hice labs o CTF' },
]

export const COURSES: Record<string, string> = {
  'fundamentos-ciberseguridad': 'Fundamentos de Ciberseguridad',
  'redes-criptografia': 'Seguridad en Redes y Criptografía',
  'pentesting-avanzado': 'Pentesting Avanzado y Escalada de Privilegios',
  'owasp-a01-control-acceso': 'OWASP A01: Control de Acceso Roto',
  'owasp-a05-inyeccion': 'OWASP A05: Inyección',
  'owasp-a06-diseno-inseguro': 'OWASP A06: Diseño Inseguro',
  'owasp-a09-logging-alertas': 'OWASP A09: Fallos de Registro y Alertas de Seguridad',
}

/** Primer curso y el que sigue, según lo que le interesa y cuánto sabe. */
export function recommend(interest: Interest, level: Level): { first: string; then: string; why: string } {
  if (level === 'nada') {
    const then = { atacar: 'owasp-a05-inyeccion', defender: 'redes-criptografia', programar: 'owasp-a05-inyeccion', no_se: 'owasp-a01-control-acceso' }[interest]
    return { first: 'fundamentos-ciberseguridad', then, why: 'Fundamentos te da la base: ética y ley, cómo hablan la web y la red, y tus primeras herramientas.' }
  }
  const table: Record<Interest, [string, string, string]> = {
    atacar: level === 'avanzado'
      ? ['pentesting-avanzado', 'owasp-a01-control-acceso', 'Escalada de privilegios, post-explotación y Active Directory, siempre con autorización.']
      : ['owasp-a05-inyeccion', 'owasp-a01-control-acceso', 'La inyección y el control de acceso roto son lo que más se encuentra en un pentest web.'],
    defender: level === 'avanzado'
      ? ['owasp-a09-logging-alertas', 'redes-criptografia', 'Registros que sirven, alertas a tiempo y cómo responder.']
      : ['redes-criptografia', 'owasp-a09-logging-alertas', 'Para defender primero hay que leer el tráfico y entender TLS y el cifrado.'],
    programar: level === 'avanzado'
      ? ['owasp-a06-diseno-inseguro', 'owasp-a05-inyeccion', 'Modelado de amenazas y diseño seguro, antes de escribir el código.']
      : ['owasp-a05-inyeccion', 'owasp-a06-diseno-inseguro', 'Consultas parametrizadas, validación y escape: lo primero que todo programador debe dominar.'],
    no_se: ['owasp-a01-control-acceso', 'fundamentos-ciberseguridad', 'El riesgo #1 del OWASP Top 10:2025 es un buen punto para ver si te gusta el lado web.'],
  }
  const [first, then, why] = table[interest]
  return { first, then, why }
}
