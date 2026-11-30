import type { Context } from 'hono'
import { AdminAnalyticsService } from '../services/AdminAnalyticsService.js'
import { AdminFunnelService } from '../services/AdminFunnelService.js'
import { AdminOverviewService } from '../services/AdminOverviewService.js'

export class AdminAnalyticsController {
  static async get(c: Context) {
    const range = c.req.query('range')
    return c.json(await AdminAnalyticsService.getAnalytics(range))
  }

  /** §6: resumen que se explica (lecturas, cuatro preguntas y la ruta de cada curso). */
  static async getOverview(c: Context) {
    return c.json(await AdminOverviewService.getOverview(c.req.query('period')))
  }

  static async getFunnelSummary(c: Context) {
    return c.json(await AdminFunnelService.getSummary())
  }

  static async getFunnelCourse(c: Context) {
    return c.json(await AdminFunnelService.getCourseDetail(c.req.param('courseId')!))
  }
}
