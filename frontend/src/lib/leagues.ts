// Ligas de "La Ruta": colores de acento por piso térmico (solo para marcadores;
// los textos siguen usando los tonos de texto del tema).
export const LEAGUE_ACCENTS: Record<number, string> = {
  1: '#C99A2E', // Llanura — sabana dorada
  2: '#1F8A70', // Manglar — verde agua
  3: '#2E7D32', // Selva — verde selva
  4: '#8D5A3B', // Cafetal — café
  5: '#5E8C8A', // Bosque de niebla — verde gris
  6: '#9A8F3C', // Páramo — ocre de frailejón
  7: '#5B8DB8', // Nevado — azul hielo
}

/** Ícono provisional de cada logro (hasta que existan las ilustraciones). */
export const ACHIEVEMENT_ICONS: Record<string, string> = {
  'primer-laboratorio': '🧪',
  'meta-cumplida': '🎯',
  'racha-7': '🔥',
  'racha-30': '🔥',
  'racha-100': '🔥',
  'primer-curso': '🎓',
  'owasp-top10-completo': '🛡️',
}

export function leagueAccent(tier: number | undefined | null): string {
  return LEAGUE_ACCENTS[tier ?? 1] ?? LEAGUE_ACCENTS[1]
}

export const OUTCOME_LABELS: Record<string, string> = {
  promoted: 'Subiste',
  stayed: 'Te mantuviste',
  demoted: 'Bajaste',
  summit: 'Cima 🏔️',
}
