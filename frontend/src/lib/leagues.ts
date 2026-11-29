// Ligas de "La Ruta": colores de acento por ambiente (solo para marcadores;
// los textos siguen usando los tonos de texto del tema).
export const LEAGUE_ACCENTS: Record<number, string> = {
  1: '#1D6FB8', // Mar — azul océano
  2: '#1F9A9A', // Manglar — agua salobre
  3: '#D4608A', // Río — delfín rosado
  4: '#D9822B', // Desierto — arena de La Guajira
  5: '#A8743A', // Bosque seco — hojarasca
  6: '#E0782F', // Llanura — atardecer del llano
  7: '#2E8B57', // Amazonía — verde selva
  8: '#5B6CC4', // Bosque andino — azul niebla
  9: '#4F8FD8', // Nevado — azul hielo
}

/** Insignia de cada liga (la que se gana al superarla; en la 9, la de la cima). */
export const LEAGUE_EMBLEMS: Record<number, string> = {
  1: 'liga-ballena-jorobada-superada',
  2: 'liga-cangrejo-azul-superada',
  3: 'liga-delfin-rosado-superada',
  4: 'liga-cardenal-guajiro-superada',
  5: 'liga-titi-cabeciblanco-superada',
  6: 'liga-chiguiro-superada',
  7: 'liga-jaguar-superada',
  8: 'liga-oso-de-anteojos-superada',
  9: 'cima-del-nevado',
}

/**
 * Logros que todavía no tienen ilustración: muestran el marcador "en camino".
 * Hoy las 18 insignias tienen la suya; se deja para los logros nuevos que lleguen sin ilustración.
 */
const BADGES_WITHOUT_ART = new Set<string>()

/** Ruta de la ilustración de una insignia (WEBP en /public/insignias/webp, con el nombre del slug). */
export function badgeImage(slug: string): string {
  return BADGES_WITHOUT_ART.has(slug) ? '/insignias/pendiente.svg' : `/insignias/webp/${slug}.webp`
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
