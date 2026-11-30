import { AdminFunnelDAO, INACTIVE_AFTER_DAYS } from '../daos/AdminFunnelDAO.js'
import { CourseDAO } from '../daos/CourseDAO.js'
import { AdminOverviewDAO } from '../daos/AdminOverviewDAO.js'
import { BadRequestError, NotFoundError } from '../utils/errors.js'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Analíticas de abandono: en qué lab se quedan los estudiantes y qué les cuesta más. */
export class AdminFunnelService {
  static async getSummary() {
    const courses = await AdminFunnelDAO.getSummary()
    const totals = courses.reduce(
      (acc, c) => ({
        participants: acc.participants + c.participants,
        completed: acc.completed + c.completed,
        active: acc.active + c.active,
        inactive: acc.inactive + c.inactive,
        abandoned: acc.abandoned + c.abandoned,
      }),
      { participants: 0, completed: 0, active: 0, inactive: 0, abandoned: 0 },
    )
    return { inactiveAfterDays: INACTIVE_AFTER_DAYS, totals, courses }
  }

  static async getCourseDetail(courseId: string) {
    if (!UUID_RE.test(courseId)) throw new BadRequestError('ID de curso inválido.')
    const course = await CourseDAO.findById(courseId)
    if (!course) throw new NotFoundError('Curso no encontrado.')
    // Secuencial a propósito: el pool de conexiones es compartido (ver AdminAnalyticsService).
    const labs = await AdminFunnelDAO.getLabFunnel(courseId)
    const questions = await AdminFunnelDAO.getQuestionErrors(courseId)
    const activities = await AdminFunnelDAO.getActivityFunnel(courseId)
    // §6: minutos promedio por lab (eventos lab_time) y quiénes se quedaron sin volver (solo para el admin)
    const times = new Map((await AdminOverviewDAO.getLabTimes(courseId)).map(t => [t.laboratoryId, t.avgMinutes]))
    const stalled = await AdminOverviewDAO.getStalled(courseId)
    return {
      course: { id: course.id, slug: course.slug, title: course.title },
      inactiveAfterDays: INACTIVE_AFTER_DAYS,
      labs: labs.map(l => ({ ...l, avgMinutes: times.get(l.laboratoryId) ?? null })),
      stalled,
      questions,
      activities,
    }
  }
}
