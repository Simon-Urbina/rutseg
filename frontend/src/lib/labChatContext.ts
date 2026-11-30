// Contexto del laboratorio abierto, para que Uchi responda con base en la lección real.
// LabPage lo publica al cargar el lab y lo borra al salir; ChatWidget lo lee al enviar.
// Nunca incluye respuestas correctas ni explicaciones (el frontend no las tiene antes de responder).

export interface LabChatContext {
  /** Para el evento de analíticas uchi_question (§6); no se manda a Uchi. */
  laboratoryId?: string
  courseSlug?: string
  moduleSlug?: string
  labSlug?: string
  labTitle: string
  lessonMarkdown: string
  questions: {
    order: number
    type: 'multiple_choice' | 'activity_response'
    text: string
    options: string[]
    activityTitle?: string
    activityInstructions?: string
  }[]
}

let current: LabChatContext | null = null

export function setLabChatContext(ctx: LabChatContext | null) {
  current = ctx
}

/** Devuelve el contexto solo si corresponde al lab de la URL actual. */
export function getLabChatContext(courseSlug?: string, moduleSlug?: string, labSlug?: string): LabChatContext | null {
  if (!current) return null
  if (current.courseSlug !== courseSlug || current.moduleSlug !== moduleSlug || current.labSlug !== labSlug) return null
  return current
}
