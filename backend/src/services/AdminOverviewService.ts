import { AdminOverviewDAO } from '../daos/AdminOverviewDAO.js'
import { AdminAnalyticsDAO } from '../daos/AdminAnalyticsDAO.js'
import { AdminFunnelDAO } from '../daos/AdminFunnelDAO.js'
import { BadRequestError } from '../utils/errors.js'
import { buildReadings, headline, type CourseInput, type Period, type Reading, type Severity, type Win } from './analytics/readings.js'
import { resolvePeriod } from './analytics/period.js'

/**
 * Resumen de analíticas que se explica (§6): lecturas, las cuatro preguntas y la ruta de
 * cada curso. Las cifras de llegada y de práctica son del periodo; las de los cursos y la
 * retención miran a todas las personas (un curso se recorre en semanas, no en un periodo).
 */
const DAY = 24 * 60 * 60 * 1000
const TIMEOUT_MS = 20_000

export interface Tile {
  area: 'llegan' | 'vuelven' | 'terminan' | 'cuesta'
  value: string
  comparison: string | null
  sentence: string
  series: number[]
}
export interface RouteCourse {
  courseId: string
  slug: string
  title: string
  enrolled: number
  certified: number
  worstSeverity: Severity | null
  labs: { step: number; title: string; reached: number; stuck: number; avgMinutes: number | null }[]
}
export interface Overview {
  period: Period
  from: string
  to: string
  previousFrom: string | null
  headline: string
  readings: Reading[]
  tiles: Tile[]
  courses: RouteCourse[]
}

const sumWin = (rows: { key: string; streak: boolean; eligible: number; retained: number }[], key: string, streak?: boolean): Win =>
  rows.filter(r => r.key === key && (streak === undefined || r.streak === streak))
    .reduce((a, r) => ({ eligible: a.eligible + r.eligible, retained: a.retained + r.retained }), { eligible: 0, retained: 0 })
const pct = (n: number, d: number) => (d > 0 ? Math.round((n / d) * 100) : 0)
const RANK: Record<Severity, number> = { mal: 0, ojo: 1, bien: 2, info: 3 }

async function build(rawPeriod: string | undefined): Promise<Overview> {
  const resolved = resolvePeriod(rawPeriod)
  if (!resolved) throw new BadRequestError('Periodo inválido. Usa semana, mes o todo.')
  const { period, from, to, previousFrom, days } = resolved
  // Secuencial a propósito: el pool de conexiones es compartido (ver AdminAnalyticsService).
  const current = await AdminOverviewDAO.getPeriodCounts(from, to)
  const previous = previousFrom ? await AdminOverviewDAO.getPeriodCounts(previousFrom, from) : null
  const activation = await AdminOverviewDAO.getActivation(from, to)
  const challengeFrom = period === 'todo' ? new Date(to.getTime() - 30 * DAY) : from
  const challenge = await AdminOverviewDAO.getChallengeEffect(challengeFrom, to)
  const retention = await AdminAnalyticsDAO.getRetention()
  const series = await AdminOverviewDAO.getDailySeries(period === 'todo' ? new Date(to.getTime() - 365 * DAY) : from, to, period === 'todo' ? 'month' : 'day')
  const missingLabTime = !(await AdminOverviewDAO.hasLabTimeData())
  const summary = await AdminFunnelDAO.getSummary()

  const courses: CourseInput[] = []
  const routes: RouteCourse[] = []
  for (const s of summary) {
    const labs = await AdminFunnelDAO.getLabFunnel(s.courseId)
    const times = new Map((await AdminOverviewDAO.getLabTimes(s.courseId)).map(t => [t.laboratoryId, t.avgMinutes]))
    const questions = s.participants > 0 ? await AdminFunnelDAO.getQuestionErrors(s.courseId) : []
    const activities = s.participants > 0 ? await AdminFunnelDAO.getActivityFunnel(s.courseId) : []
    const labRows = labs.map(l => ({
      step: l.step, title: l.title, reached: l.started,
      stuck: l.stuckActive + l.stuckInactive + l.stuckAbandoned,
      stalled: l.stuckInactive + l.stuckAbandoned,
      avgMinutes: times.get(l.laboratoryId) ?? null,
    }))
    courses.push({
      courseId: s.courseId, title: s.title, enrolled: s.participants, certified: s.completed, labs: labRows,
      questions: questions.map(q => ({ step: q.step, labTitle: q.labTitle, order: q.questionOrder, answers: q.answers, errorPercent: q.errorPercent })),
      activities: activities.map(a => ({ step: a.step, labTitle: a.labTitle, title: a.title, tried: a.usersTried, succeeded: a.usersSucceeded })),
    })
    routes.push({
      courseId: s.courseId, slug: s.slug, title: s.title, enrolled: s.participants, certified: s.completed, worstSeverity: null,
      labs: labRows.map(({ stalled: _stalled, ...l }) => l),
    })
  }

  const readings = buildReadings({
    period,
    newUsers: { current: current.newUsers, previous: previous ? previous.newUsers : null },
    activation,
    retention: { d1: sumWin(retention, 'd1'), d7: sumWin(retention, 'd7') },
    streakEffect: { withStreak: sumWin(retention, 'd30', true), withoutStreak: sumWin(retention, 'd30', false) },
    challenge: { ...challenge, days: period === 'todo' ? 30 : days },
    forum: { current: current.forumComments, previous: previous ? previous.forumComments : null },
    courses,
    missing: { labTime: missingLabTime },
  })
  for (const r of routes) {
    const own = readings.filter(x => x.courseId === r.courseId && x.severity !== 'info')
    r.worstSeverity = own.length ? own.reduce((a, b) => (RANK[b.severity] < RANK[a.severity] ? b : a)).severity : null
  }
  routes.sort((a, b) => (RANK[a.worstSeverity ?? 'info'] - RANK[b.worstSeverity ?? 'info']) || b.enrolled - a.enrolled)

  const find = (id: string) => readings.find(r => r.id === id)
  const d1 = sumWin(retention, 'd1')
  const enrolled = courses.reduce((s, c) => s + c.enrolled, 0)
  const certified = courses.reduce((s, c) => s + c.certified, 0)
  const hardest = readings.find(r => r.id.startsWith('hard-question'))
  const hardestCourse = hardest ? routes.find(c => c.courseId === hardest.courseId) : undefined
  const tiles: Tile[] = [
    { area: 'llegan', value: String(current.newUsers), comparison: previous ? `antes ${previous.newUsers}` : null,
      sentence: find('new-users')?.title ?? '', series: series.map(p => p.newUsers) },
    { area: 'vuelven', value: d1.eligible >= 5 ? `${pct(d1.retained, d1.eligible)} %` : '—', comparison: 'al día siguiente',
      sentence: find('retention-d1')?.title ?? 'Aún no hay suficientes personas para medirlo', series: [] },
    { area: 'terminan', value: String(certified), comparison: enrolled > 0 ? `certificados · ${pct(certified, enrolled)} % de inscritos` : 'certificados',
      sentence: find('activation')?.title ?? 'Labs aprobados en el periodo', series: series.map(p => p.labsCompleted) },
    { area: 'cuesta', value: hardest ? `${hardest.facts.errorPercent} %` : '—',
      comparison: hardest && hardestCourse ? `de error · ${hardestCourse.title.split(':')[0]}, P${hardest.facts.order}` : null,
      sentence: hardest ? hardest.title : 'Ninguna pregunta se sale del resto', series: [] },
  ]

  return {
    period, from: from.toISOString(), to: to.toISOString(), previousFrom: previousFrom ? previousFrom.toISOString() : null,
    headline: headline(readings, current.newUsers + current.labsCompleted > 0 || enrolled > 0),
    readings, tiles, courses: routes,
  }
}

export class AdminOverviewService {
  static async getOverview(rawPeriod: string | undefined): Promise<Overview> {
    let timer: ReturnType<typeof setTimeout>
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('El resumen de analíticas tardó demasiado. Intenta de nuevo.')), TIMEOUT_MS)
    })
    return Promise.race([build(rawPeriod), timeout]).finally(() => clearTimeout(timer))
  }
}
