import { Hono } from 'hono'
import { GrowthController } from '../controllers/GrowthController.js'

// Tareas programadas (GitHub Actions), protegidas con la cabecera x-cron-secret
const router = new Hono()

router.post('/reminders', GrowthController.sendReminders)

export default router
