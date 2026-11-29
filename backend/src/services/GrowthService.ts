import { createHmac, timingSafeEqual } from 'node:crypto'
import { GrowthDAO, type SurveyInterest, type SurveyLevel, type SurveyStudies } from '../daos/GrowthDAO.js'
import { BadRequestError, ConflictError, NotFoundError } from '../utils/errors.js'
import { sendReminderEmail, escapeHtml } from '../utils/email.js'
import { AccessibilityDAO } from '../daos/AccessibilityDAO.js'

const STUDIES: SurveyStudies[] = ['sistemas', 'otra_ingenieria', 'otra_carrera', 'colegio_autodidacta']
const INTERESTS: SurveyInterest[] = ['atacar', 'defender', 'programar', 'no_se']
const LEVELS: SurveyLevel[] = ['nada', 'basico', 'avanzado']

/** XP del reto del día (lo decide la base; aquí solo para mostrarlo). */
export const CHALLENGE_XP = { correct: 20, wrong: 5 } as const

/** Máximo de correos por corrida (Gmail tiene un límite diario de envíos). */
const MAX_EMAILS_PER_RUN = 150

function frontendUrl(): string {
  return (process.env.FRONTEND_URL ?? 'https://rutseg.vercel.app').split(',')[0].trim().replace(/\/$/, '')
}

function unsubscribeToken(userId: string): string {
  const secret = process.env.JWT_SECRET
  if (!secret) throw new Error('JWT_SECRET is required')
  return createHmac('sha256', secret).update(`recordatorios:${userId}`).digest('base64url')
}

export class GrowthService {
  // ── Reto del día ────────────────────────────────────────────────────────────

  static async getChallenge(userId: string) {
    const answer = await GrowthDAO.getTodayAnswer(userId)
    const question = answer ? await GrowthDAO.getQuestion(answer.questionId) : await GrowthDAO.pickQuestion(userId)
    if (!question) return { available: false as const, xp: CHALLENGE_XP }
    const options = await GrowthDAO.getOptions(question.id)
    const base = {
      available: true as const,
      xp: CHALLENGE_XP,
      question: {
        id: question.id,
        text: question.questionText,
        options,
        lab: {
          title: question.labTitle,
          courseTitle: question.courseTitle,
          path: `/courses/${question.courseSlug}/${question.moduleSlug}/${question.labSlug}`,
        },
      },
    }
    if (!answer) return { ...base, answered: false as const }
    return {
      ...base,
      answered: true as const,
      result: {
        selectedOptionId: answer.selectedOptionId,
        isCorrect: answer.isCorrect,
        xpEarned: answer.xp,
        correctOptionId: await GrowthDAO.getCorrectOptionId(question.id),
        explanation: question.explanation,
      },
    }
  }

  static async answerChallenge(userId: string, body: { questionId?: unknown; optionId?: unknown }) {
    if (typeof body.questionId !== 'string' || typeof body.optionId !== 'string')
      throw new BadRequestError('Falta la pregunta o la opción.')
    if (await GrowthDAO.getTodayAnswer(userId)) throw new ConflictError('Ya respondiste el reto de hoy. Vuelve mañana.')
    // Solo vale la pregunta que le tocó hoy (no se puede elegir otra más fácil)
    const today = await GrowthDAO.pickQuestion(userId)
    if (!today || today.id !== body.questionId) throw new BadRequestError('Esa no es la pregunta del reto de hoy.')
    const options = await GrowthDAO.getOptions(today.id)
    if (!options.some(o => o.id === body.optionId)) throw new BadRequestError('La opción no es de esta pregunta.')
    const saved = await GrowthDAO.insertAnswer(userId, today.id, body.optionId)
    if (!saved) throw new ConflictError('Ya respondiste el reto de hoy. Vuelve mañana.')
    return GrowthService.getChallenge(userId)
  }

  // ── Test de perfil ──────────────────────────────────────────────────────────

  static async getSurvey(userId: string) {
    const row = await GrowthDAO.getSurvey(userId)
    return { done: row !== null, answers: row }
  }

  static async saveSurvey(userId: string, body: { studies?: unknown; interest?: unknown; level?: unknown; skipped?: unknown }) {
    if (body.skipped === true) {
      await GrowthDAO.saveSurvey(userId, { studies: null, interest: null, level: null, skipped: true })
      return GrowthService.getSurvey(userId)
    }
    const errors: string[] = []
    if (!STUDIES.includes(body.studies as SurveyStudies)) errors.push('Elige qué estudias.')
    if (!INTERESTS.includes(body.interest as SurveyInterest)) errors.push('Elige qué te interesa.')
    if (!LEVELS.includes(body.level as SurveyLevel)) errors.push('Elige cuánto sabes.')
    if (errors.length) throw new BadRequestError(errors.join(' '))
    await GrowthDAO.saveSurvey(userId, {
      studies: body.studies as SurveyStudies,
      interest: body.interest as SurveyInterest,
      level: body.level as SurveyLevel,
      skipped: false,
    })
    return GrowthService.getSurvey(userId)
  }

  // ── Recordatorios por correo ────────────────────────────────────────────────

  static unsubscribeLinks(userId: string, apiOrigin: string) {
    const q = `u=${encodeURIComponent(userId)}&t=${unsubscribeToken(userId)}`
    return {
      page: `${frontendUrl()}/baja?${q}`,
      api: `${apiOrigin}/api/users/unsubscribe?${q}`,
    }
  }

  /** Baja con el enlace firmado del correo (no necesita sesión). */
  static async unsubscribe(userId: unknown, token: unknown) {
    if (typeof userId !== 'string' || typeof token !== 'string') throw new BadRequestError('Enlace incompleto.')
    const expected = Buffer.from(unsubscribeToken(userId))
    const given = Buffer.from(token)
    if (expected.length !== given.length || !timingSafeEqual(expected, given)) throw new BadRequestError('El enlace no es válido.')
    if (!(await GrowthDAO.setEmailReminders(userId, false))) throw new NotFoundError('La cuenta no existe.')
    return { unsubscribed: true }
  }

  static async setEmailReminders(userId: string, on: unknown) {
    if (typeof on !== 'boolean') throw new BadRequestError('emailReminders debe ser true o false.')
    await GrowthDAO.setEmailReminders(userId, on)
    return { emailReminders: on }
  }

  /** Lo llama el workflow diario de GitHub Actions. Envía y registra cada correo (sin repetir). */
  static async sendReminders(kind: 'racha' | 'semanal', apiOrigin: string) {
    const { day, weekStart } = await GrowthDAO.today()
    const ref = kind === 'racha' ? day : weekStart
    const candidates = await GrowthDAO.getReminderCandidates(kind, ref, MAX_EMAILS_PER_RUN)
    let sent = 0
    const failed: string[] = []
    for (const u of candidates) {
      const links = GrowthService.unsubscribeLinks(u.id, apiOrigin)
      const name = escapeHtml(u.username)
      const next = u.nextLab
      const cta = next
        ? { href: `${frontendUrl()}${next.path}`, label: `Seguir con «${escapeHtml(next.title)}» →` }
        : { href: `${frontendUrl()}/dashboard`, label: 'Ir a RutSeg →' }
      try {
        if (kind === 'racha') {
          await sendReminderEmail({
            to: u.email,
            subject: `Tu racha de ${u.currentStreak} días sigue viva hasta la medianoche`,
            title: `Llevas ${u.currentStreak} días seguidos`,
            subtitle: '// racha en peligro',
            paragraphs: [
              `Hola <strong style="color:#0A1545">${name}</strong>, hoy todavía no has practicado en RutSeg.`,
              `Con el reto del día (2 minutos) o una actividad cualquiera mantienes tu racha. El día se cierra a la medianoche, hora de Colombia.`,
            ],
            cta,
            unsubscribePageUrl: links.page,
            unsubscribeApiUrl: links.api,
          })
        } else {
          await sendReminderEmail({
            to: u.email,
            subject: `Tu semana en RutSeg: ${u.weeklyXp} XP`,
            title: 'Tu resumen de la semana',
            subtitle: '// semana en la ruta',
            paragraphs: [
              `Hola <strong style="color:#0A1545">${name}</strong>, esta semana ganaste <strong>${u.weeklyXp} XP</strong>` +
                (u.leagueName ? ` en la Liga ${escapeHtml(u.leagueName)}` : '') + '.',
              u.currentStreak > 0
                ? `Tu racha va en <strong>${u.currentStreak} ${u.currentStreak === 1 ? 'día' : 'días'}</strong>.`
                : 'Esta semana puedes empezar una racha nueva con el reto del día.',
              next ? `Lo que sigue en tu ruta: <strong>${escapeHtml(next.title)}</strong>.` : 'Inscríbete en un curso para seguir tu ruta.',
            ],
            cta,
            unsubscribePageUrl: links.page,
            unsubscribeApiUrl: links.api,
          })
        }
        await GrowthDAO.logEmail(u.id, kind, ref)
        sent++
      } catch (err) {
        failed.push(u.id)
        console.error(`[recordatorios] no se pudo enviar ${kind} a ${u.id}:`, (err as Error).message)
      }
    }
    // Limpieza diaria que promete la política de privacidad (§13): reportes de accesibilidad
    // resueltos hace más de un año
    const purged = kind === 'racha' ? await AccessibilityDAO.purgeResolved().catch(() => 0) : 0
    return { kind, ref, candidates: candidates.length, sent, failed: failed.length, purgedA11yReports: purged }
  }
}
