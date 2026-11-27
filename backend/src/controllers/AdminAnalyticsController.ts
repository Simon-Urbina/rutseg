import type { Context } from 'hono'
import { AdminAnalyticsService } from '../services/AdminAnalyticsService.js'
import { AdminFunnelService } from '../services/AdminFunnelService.js'

export class AdminAnalyticsController {
  static async get(c: Context) {
    const range = c.req.query('range')
    return c.json(await AdminAnalyticsService.getAnalytics(range))
  }

  static async getFunnelSummary(c: Context) {
    return c.json(await AdminFunnelService.getSummary())
  }

  static async getFunnelCourse(c: Context) {
    return c.json(await AdminFunnelService.getCourseDetail(c.req.param('courseId')!))
  }
}
