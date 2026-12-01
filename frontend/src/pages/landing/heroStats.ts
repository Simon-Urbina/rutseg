import { BADGE_COUNT, LEAGUES, ROUTE_COURSES } from './content.ts'

export interface ServerStats {
  courseCount: number
  labCount: number
}

export interface HeroStat {
  value: string
  label: string
}

const ROUTE_LABS = ROUTE_COURSES.reduce((n, c) => n + c.labs, 0)

/**
 * Las cuatro cifras del hero. Cursos y labs vienen de /api/stats; si el servidor no
 * responde (o responde en cero) se usan los de la ruta, así nunca se ve un guion.
 */
export function heroStats(server: ServerStats | null): HeroStat[] {
  const courses = server && server.courseCount > 0 ? server.courseCount : ROUTE_COURSES.length
  const labs = server && server.labCount > 0 ? server.labCount : ROUTE_LABS
  return [
    { value: String(courses), label: courses === 1 ? 'curso' : 'cursos' },
    { value: String(labs), label: labs === 1 ? 'laboratorio' : 'laboratorios' },
    { value: String(LEAGUES.length), label: 'ligas semanales' },
    { value: String(BADGE_COUNT), label: 'insignias' },
  ]
}
