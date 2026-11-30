import { QuestionActivityDAO } from '../daos/QuestionActivityDAO.js'
import { ActivityActionLogDAO } from '../daos/ActivityActionLogDAO.js'
import { LearningEventDAO } from '../daos/LearningEventDAO.js'
import { UserActivityProgressDAO } from '../daos/UserActivityProgressDAO.js'
import { NotFoundError } from '../utils/errors.js'
import { generateActivityResponse } from '../utils/response.js'
import { checkInteractive, checkTerminal, type ActivityType } from '../utils/activities.js'

/** Después de cuántos intentos fallidos se muestra la pista de la actividad. */
const HINT_AFTER_FAILS = 2

export class ActivityService {
  static async attempt(
    userId: string,
    activityId: string,
    actionPayload: Record<string, unknown>,
  ) {
    const activity = await QuestionActivityDAO.findById(activityId)
    if (!activity || !activity.isPublished)
      throw new NotFoundError('Actividad no encontrada.')

    // Si ya fue completada, retornar la respuesta almacenada sin registrar otro intento
    const existing = await UserActivityProgressDAO.find(userId, activityId)
    if (existing?.status === 'completed') {
      return {
        isCorrect: true,
        feedback: activity.successFeedback,
        generatedResponse: existing.generatedResponse,
        alreadyCompleted: true,
        nearMiss: null,
        hint: null,
        details: null,
      }
    }

    const type = (activity.activityType || 'terminal') as ActivityType
    let isCorrect: boolean
    let feedback: string
    let nearMiss: string | null = null
    let details: Record<string, unknown> | null = null

    if (type === 'terminal') {
      // Acepta la acción bajo 'action' o 'command'. Ignora espacios de más y
      // acepta las variantes válidas registradas en accepted_action_keys.
      const submitted = String(
        actionPayload.action ?? actionPayload.command ?? Object.values(actionPayload)[0] ?? '',
      ).slice(0, 1000)
      const r = checkTerminal(activity.expectedActionKey, activity.acceptedActionKeys ?? [], submitted)
      isCorrect = r.isCorrect
      nearMiss = r.nearMiss
      feedback = isCorrect ? activity.successFeedback : nearMiss ?? 'Ese no es el comando que pide la actividad. Revisa las instrucciones.'
    } else {
      const r = checkInteractive(type, activity.solution, actionPayload)
      isCorrect = r.isCorrect
      details = r.details ?? null
      // Al acertar se juntan la explicación propia del intento (p. ej. "es un IDOR") y el mensaje de éxito
      feedback = isCorrect
        ? [r.feedback, activity.successFeedback].filter(Boolean).join(' ')
        : r.feedback || 'Todavía no. Revisa y vuelve a intentarlo.'
    }

    const generatedResponse = isCorrect ? generateActivityResponse(userId, activityId) : null

    // Insertar log → el trigger de la BD hace upsert en user_activity_progress automáticamente
    await ActivityActionLogDAO.create({
      userId,
      activityId,
      actionPayload,
      isCorrect,
      feedback,
      generatedResponse,
    })

    // La pista aparece cuando ya se falló dos veces (contando este intento)
    let hint: string | null = null
    if (!isCorrect && activity.hint) {
      const fails = await ActivityActionLogDAO.countFailed(userId, activityId)
      if (fails >= HINT_AFTER_FAILS) hint = activity.hint
      // §6: se registra solo la primera vez que aparece, para contar cuántas personas la necesitaron
      if (fails === HINT_AFTER_FAILS) await LearningEventDAO.recordHintShown(userId, activityId)
    }

    return { isCorrect, feedback, generatedResponse, alreadyCompleted: false, nearMiss, hint, details }
  }
}
