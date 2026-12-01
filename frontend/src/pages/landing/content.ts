// Datos de la landing: la ruta de los cursos, las ligas y los logros.
// La ruta sigue el orden de /aprende (build_seo.py); si se publica un curso nuevo,
// se agrega aquí con su estación en el mapa (ver RouteSection).
import { LEAGUE_EMBLEMS } from '../../lib/leagues.ts'

export type Level = 'Principiante' | 'Intermedio' | 'Avanzado'

export interface RouteCourse {
  slug: string
  /** Nombre corto para el mapa (A01, Fundamentos…). */
  short: string
  name: string
  level: Level
  labs: number
}

export interface RouteLeg {
  id: 'base' | 'owasp' | 'cima'
  title: string
  courses: RouteCourse[]
}

export const ROUTE: RouteLeg[] = [
  {
    id: 'base', title: 'Campamento base', courses: [
      { slug: 'fundamentos-ciberseguridad', short: 'Fundamentos', name: 'Fundamentos de Ciberseguridad', level: 'Principiante', labs: 11 },
      { slug: 'etica-legislacion-ciberseguridad', short: 'Ética y ley', name: 'Ética y legislación en ciberseguridad', level: 'Principiante', labs: 10 },
      { slug: 'redes-criptografia', short: 'Redes y cripto', name: 'Seguridad en Redes y Criptografía', level: 'Intermedio', labs: 8 },
    ],
  },
  {
    id: 'owasp', title: 'El Top 10 de OWASP', courses: [
      { slug: 'owasp-a01-control-acceso', short: 'A01', name: 'Control de acceso roto', level: 'Intermedio', labs: 9 },
      { slug: 'owasp-a02-configuracion', short: 'A02', name: 'Configuración de seguridad', level: 'Principiante', labs: 6 },
      { slug: 'owasp-a03-cadena-suministro', short: 'A03', name: 'Cadena de suministro de software', level: 'Avanzado', labs: 7 },
      { slug: 'owasp-a04-fallos-criptograficos', short: 'A04', name: 'Fallos criptográficos', level: 'Intermedio', labs: 6 },
      { slug: 'owasp-a05-inyeccion', short: 'A05', name: 'Inyección', level: 'Intermedio', labs: 7 },
      { slug: 'owasp-a06-diseno-inseguro', short: 'A06', name: 'Diseño inseguro', level: 'Avanzado', labs: 6 },
      { slug: 'owasp-a07-fallos-autenticacion', short: 'A07', name: 'Fallos de autenticación', level: 'Intermedio', labs: 7 },
      { slug: 'owasp-a08-integridad-software', short: 'A08', name: 'Integridad de software y datos', level: 'Avanzado', labs: 6 },
      { slug: 'owasp-a09-logging-alertas', short: 'A09', name: 'Registro y alertas', level: 'Principiante', labs: 6 },
      { slug: 'owasp-a10-condiciones-excepcionales', short: 'A10', name: 'Condiciones excepcionales', level: 'Intermedio', labs: 6 },
    ],
  },
  {
    id: 'cima', title: 'La cima', courses: [
      { slug: 'pentesting-avanzado', short: 'Pentesting avanzado', name: 'Pentesting avanzado y escalada de privilegios', level: 'Avanzado', labs: 11 },
    ],
  },
]

export const ROUTE_COURSES: RouteCourse[] = ROUTE.flatMap(leg => leg.courses)

export interface League {
  animal: string
  place: string
  emblem: string
  /** Degradado del ecosistema (de arriba hacia abajo). El texto va en blanco encima. */
  sky: [string, string]
}

const LEAGUE_ROWS: Omit<League, 'emblem'>[] = [
  { animal: 'Ballena jorobada', place: 'Mar', sky: ['#1C78A8', '#0A3B63'] },
  { animal: 'Cangrejo azul', place: 'Manglar', sky: ['#2E8A6E', '#0F4A3A'] },
  { animal: 'Delfín rosado', place: 'Río', sky: ['#8A6A45', '#4A3018'] },
  { animal: 'Cardenal guajiro', place: 'Desierto', sky: ['#B07A30', '#6A3A0C'] },
  { animal: 'Tití cabeciblanco', place: 'Bosque seco', sky: ['#7A7A32', '#40400E'] },
  { animal: 'Chigüiro', place: 'Llanura', sky: ['#9A8426', '#4E4006'] },
  { animal: 'Jaguar', place: 'Amazonía', sky: ['#2E7A3E', '#0E3E18'] },
  { animal: 'Oso de anteojos', place: 'Bosque andino', sky: ['#4E7A6A', '#1C3A30'] },
  { animal: 'Cóndor', place: 'Nevado', sky: ['#6F88B8', '#2E4470'] },
]

export const LEAGUES: League[] = LEAGUE_ROWS.map((l, i) => ({ ...l, emblem: LEAGUE_EMBLEMS[i + 1] }))

export interface Achievement {
  slug: string
  name: string
  how: string
}

export const ACHIEVEMENTS: Achievement[] = [
  { slug: 'primeros-pasos', name: 'Primeros pasos', how: 'Tu primera actividad' },
  { slug: 'colibri-veloz', name: 'Colibrí veloz', how: '5 actividades' },
  { slug: 'constancia', name: 'Constancia', how: 'Racha de 7 días' },
  { slug: 'destello-dorado', name: 'Destello dorado', how: '100 % en 5 labs' },
  { slug: 'explorador', name: 'Explorador', how: 'Probar 3 cursos' },
  { slug: 'adaptable', name: 'Adaptable', how: '5 tipos de actividad' },
  { slug: 'resistente', name: 'Resistente', how: 'Superar una actividad tras varios intentos' },
  { slug: 'logro-especial', name: 'Logro especial', how: 'Tu primer certificado' },
  { slug: 'guardian', name: 'Guardián', how: '10 insignias' },
  { slug: 'guacharaca-madrugadora', name: 'Guacharaca madrugadora', how: 'Aprobar un lab entre 4 y 8 a. m.' },
  { slug: 'mono-nocturno', name: 'Mono nocturno', how: 'Aprobar un lab de noche' },
  { slug: 'respuesta-util', name: 'Respuesta útil', how: 'Tu respuesta aceptada en el foro' },
]

/** Todas las insignias: las de las ligas más los logros. */
export const BADGE_COUNT = LEAGUES.length + ACHIEVEMENTS.length

/** Insignias que todavía no tienen ilustración (igual que en lib/leagues). */
const WITHOUT_ART = new Set(['guacharaca-madrugadora', 'mono-nocturno', 'respuesta-util'])

/** Miniatura de 192 px de una insignia (public/insignias/mini), para no bajar las de 512 en la landing. */
export function miniBadge(slug: string): string {
  return WITHOUT_ART.has(slug) ? '/insignias/pendiente.svg' : `/insignias/mini/${slug}.webp`
}
