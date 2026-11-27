import { Hono } from 'hono'
import { UserController } from '../controllers/UserController.js'
import { requireAuth, optionalAuth } from '../middleware/auth.js'

const router = new Hono()

router.get('/me', requireAuth, UserController.getMyProfile)
router.put('/me', requireAuth, UserController.updateProfile)
router.post('/me/password', requireAuth, UserController.changePassword)
router.post('/me/link-google', requireAuth, UserController.linkGoogle)
router.post('/me/avatar', requireAuth, UserController.updateAvatar)
router.get('/me/daily', requireAuth, UserController.getDailyProgress)
router.put('/me/daily-goal', requireAuth, UserController.setDailyGoal)
router.get('/:username', optionalAuth, UserController.getPublicProfile)

export default router
