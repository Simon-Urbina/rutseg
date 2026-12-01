// Textos compartidos de las páginas de estudiante.

export const LEVEL: Record<'principiante' | 'intermedio' | 'avanzado', string> = {
  principiante: 'Principiante',
  intermedio: 'Intermedio',
  avanzado: 'Avanzado',
}

export const plural = (n: number, one: string, many: string) => `${n.toLocaleString('es-CO')} ${n === 1 ? one : many}`
