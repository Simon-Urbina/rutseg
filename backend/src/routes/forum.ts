import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { ForumController } from '../controllers/ForumController.js'
import { requireAuth, optionalAuth } from '../middleware/auth.js'

const router = new Hono()

// Comentarios con hasta 2 imágenes de 5 MB (el servicio revisa cada una)
const postLimit = bodyLimit({ maxSize: 11 * 1024 * 1024, onError: c => c.json({ error: 'Las imágenes pesan demasiado (máximo 5 MB cada una).' }, 413) })

router.get('/',             optionalAuth, ForumController.listRoots)
router.get('/tags',                       ForumController.tags)
router.get('/me',           requireAuth,  ForumController.myStatus)
router.get('/:id',          optionalAuth, ForumController.getThread)
router.get('/:id/replies',  optionalAuth, ForumController.listReplies)
router.post('/',            requireAuth,  postLimit, ForumController.createComment)
router.post('/:id/replies', requireAuth,  postLimit, ForumController.createReply)
router.post('/:id/report',  requireAuth,  ForumController.report)
router.post('/:id/vote',    requireAuth,  ForumController.vote)
router.post('/:id/accept',  requireAuth,  ForumController.accept)
router.delete('/:id',       requireAuth,  ForumController.deleteComment)

export default router
