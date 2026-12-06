import { Hono } from 'hono'
import { UserController } from '../controllers/UserController.js'
import { GrowthController } from '../controllers/GrowthController.js'
import { AccessibilityController } from '../controllers/AccessibilityController.js'
import { ConsentController } from '../controllers/ConsentController.js'
import { requireAuth, optionalAuth } from '../middleware/auth.js'

const router = new Hono()

router.get('/me', requireAuth, UserController.getMyProfile)
router.put('/me', requireAuth, UserController.updateProfile)
router.post('/me/password', requireAuth, UserController.changePassword)
router.post('/me/link-google', requireAuth, UserController.linkGoogle)
router.post('/me/avatar', requireAuth, UserController.updateAvatar)
router.get('/me/daily', requireAuth, UserController.getDailyProgress)
router.get('/me/next-lab', requireAuth, UserController.getNextLab)
router.put('/me/daily-goal', requireAuth, UserController.setDailyGoal)
// §10 Crecimiento: reto del día, test de perfil y recordatorios por correo
router.get('/me/challenge', requireAuth, GrowthController.getChallenge)
router.post('/me/challenge', requireAuth, GrowthController.answerChallenge)
router.get('/me/survey', requireAuth, GrowthController.getSurvey)
router.put('/me/survey', requireAuth, GrowthController.saveSurvey)
router.put('/me/email-reminders', requireAuth, GrowthController.setEmailReminders)
// §11 Preferencias del menú Accesibilidad guardadas en el perfil
router.get('/me/accessibility', requireAuth, AccessibilityController.getPrefs)
router.put('/me/accessibility', requireAuth, AccessibilityController.savePrefs)
// §13 Aceptación de la política vigente y edad (14+; de 14 a 17 con autorización)
router.get('/me/consent', requireAuth, ConsentController.status)
router.post('/me/consent', requireAuth, ConsentController.accept)
router.post('/unsubscribe', GrowthController.unsubscribe)
// Miniatura de la foto de perfil (solo perfiles públicos); va antes de /:username
router.get('/:username/avatar', UserController.getAvatar)
router.get('/:username', optionalAuth, UserController.getPublicProfile)

export default router
