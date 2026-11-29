import { Hono } from 'hono'
import { UserController } from '../controllers/UserController.js'
import { GrowthController } from '../controllers/GrowthController.js'
import { requireAuth, optionalAuth } from '../middleware/auth.js'

const router = new Hono()

router.get('/me', requireAuth, UserController.getMyProfile)
router.put('/me', requireAuth, UserController.updateProfile)
router.post('/me/password', requireAuth, UserController.changePassword)
router.post('/me/link-google', requireAuth, UserController.linkGoogle)
router.post('/me/avatar', requireAuth, UserController.updateAvatar)
router.get('/me/daily', requireAuth, UserController.getDailyProgress)
router.put('/me/daily-goal', requireAuth, UserController.setDailyGoal)
// §10 Crecimiento: reto del día, test de perfil y recordatorios por correo
router.get('/me/challenge', requireAuth, GrowthController.getChallenge)
router.post('/me/challenge', requireAuth, GrowthController.answerChallenge)
router.get('/me/survey', requireAuth, GrowthController.getSurvey)
router.put('/me/survey', requireAuth, GrowthController.saveSurvey)
router.put('/me/email-reminders', requireAuth, GrowthController.setEmailReminders)
router.post('/unsubscribe', GrowthController.unsubscribe)
router.get('/:username', optionalAuth, UserController.getPublicProfile)

export default router
