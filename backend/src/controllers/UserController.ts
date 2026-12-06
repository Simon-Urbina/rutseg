import type { Context } from 'hono'
import { UserService } from '../services/UserService.js'
import type { TokenPayload } from '../types.js'

export class UserController {
  static async getMyProfile(c: Context) {
    const user = c.get('user') as TokenPayload
    return c.json(await UserService.getMyProfile(user.id))
  }

  static async updateProfile(c: Context) {
    const user = c.get('user') as TokenPayload
    const body = await c.req.json()
    const patch: { username?: string; email?: string; bio?: string | null; profilePublic?: unknown } = {}
    if (body.username !== undefined) patch.username = body.username
    if (body.email !== undefined) patch.email = body.email
    if (body.bio !== undefined) patch.bio = body.bio
    if (body.profilePublic !== undefined) patch.profilePublic = body.profilePublic
    return c.json(await UserService.updateProfile(user.id, patch))
  }

  static async changePassword(c: Context) {
    const user = c.get('user') as TokenPayload
    const { currentPassword, newPassword } = await c.req.json()
    await UserService.changePassword(user.id, { currentPassword, newPassword })
    return c.json({ message: 'Contraseña actualizada.' })
  }

  static async linkGoogle(c: Context) {
    const user = c.get('user') as TokenPayload
    const { idToken } = await c.req.json()
    if (!idToken) return c.json({ error: 'idToken es requerido.' }, 400)
    return c.json(await UserService.linkGoogleAccount(user.id, idToken))
  }

  static async updateAvatar(c: Context) {
    const user = c.get('user') as TokenPayload
    const body = await c.req.parseBody()
    const file = body['avatar'] as File | undefined
    if (!file) return c.json({ error: 'No se envió ningún archivo con el campo "avatar".' }, 400)
    const buffer = Buffer.from(await file.arrayBuffer())
    await UserService.updateAvatar(user.id, { buffer, mimetype: file.type, size: file.size })
    return c.json({ message: 'Foto de perfil actualizada.' })
  }

  static async getNextLab(c: Context) {
    const user = c.get('user') as TokenPayload
    return c.json(await UserService.getNextLab(user.id))
  }

  static async getDailyProgress(c: Context) {
    const user = c.get('user') as TokenPayload
    return c.json(await UserService.getDailyProgress(user.id))
  }

  static async setDailyGoal(c: Context) {
    const user = c.get('user') as TokenPayload
    const { dailyGoalXp } = await c.req.json()
    return c.json(await UserService.setDailyGoal(user.id, dailyGoalXp))
  }

  static async getPublicProfile(c: Context) {
    const { username } = c.req.param()
    const viewer = c.get('user') as TokenPayload | undefined
    return c.json(await UserService.getPublicProfile(username, viewer?.id))
  }

  static async getAvatar(c: Context) {
    const thumb = await UserService.getAvatarThumb(c.req.param('username') ?? '')
    return c.body(new Uint8Array(thumb), 200, {
      'Content-Type': 'image/webp',
      // La URL lleva ?v=<versión>: si cambia la foto cambia la URL, así que se puede guardar un día
      'Cache-Control': 'public, max-age=86400',
    })
  }

  static async getRanking(c: Context) {
    const page = Math.max(1, Number(c.req.query('page') ?? 1))
    const limit = Math.min(100, Math.max(1, Number(c.req.query('limit') ?? 20)))
    return c.json(await UserService.getRanking(page, limit))
  }
}
