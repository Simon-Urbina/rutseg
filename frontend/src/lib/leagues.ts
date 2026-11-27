// Ligas de "La Ruta": colores de acento por piso térmico (solo para marcadores;
// los textos siguen usando los tonos de texto del tema).
export const LEAGUE_ACCENTS: Record<number, string> = {
  1: '#E0782F', // Llanura — atardecer del llano
  2: '#1F8AA8', // Manglar — agua
  3: '#2E8B57', // Selva — verde selva
  4: '#B5532E', // Cafetal — tierra cafetera
  5: '#5B6CC4', // Bosque de niebla — azul niebla
  6: '#7E5BA8', // Páramo — lila del páramo
  7: '#3D7DD8', // Nevado — azul hielo
}

/** Emblema (SVG en /public/insignias) de la insignia de cada liga. */
export const LEAGUE_EMBLEMS: Record<number, string> = {
  1: 'liga-chiguiro-superada',
  2: 'liga-cangrejo-azul-superada',
  3: 'liga-guacamaya-superada',
  4: 'liga-colibri-superada',
  5: 'liga-oso-de-anteojos-superada',
  6: 'liga-frailejon-superada',
  7: 'cima-del-nevado',
}

/** Ruta del emblema de una insignia (el archivo se llama como su slug). */
export function badgeImage(slug: string): string {
  return `/insignias/${slug}.svg`
}

/** Estilo de un emblema que todavía no se ha ganado. */
export const LOCKED_EMBLEM_STYLE = { filter: 'grayscale(1)', opacity: 0.4 } as const

export function leagueAccent(tier: number | undefined | null): string {
  return LEAGUE_ACCENTS[tier ?? 1] ?? LEAGUE_ACCENTS[1]
}

export const OUTCOME_LABELS: Record<string, string> = {
  promoted: 'Subiste',
  stayed: 'Te mantuviste',
  demoted: 'Bajaste',
  summit: 'Cima 🏔️',
}
