/** Textos compartidos de las páginas de contenido del panel. */
export const DIFFICULTIES = [
  { value: 'principiante', label: 'Principiante' },
  { value: 'intermedio', label: 'Intermedio' },
  { value: 'avanzado', label: 'Avanzado' },
]

export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
