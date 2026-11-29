import { Hono } from 'hono'
import { ForumController } from '../controllers/ForumController.js'
import { requireAuth, optionalAuth } from '../middleware/auth.js'

const router = new Hono()

router.get('/',             optionalAuth, ForumController.listRoots)
router.get('/tags',                       ForumController.tags)
router.get('/me',           requireAuth,  ForumController.myStatus)
router.get('/:id/replies',  optionalAuth, ForumController.listReplies)
router.post('/',            requireAuth,  ForumController.createComment)
router.post('/:id/replies', requireAuth,  ForumController.createReply)
router.post('/:id/report',  requireAuth,  ForumController.report)
router.delete('/:id',       requireAuth,  ForumController.deleteComment)

export default router
