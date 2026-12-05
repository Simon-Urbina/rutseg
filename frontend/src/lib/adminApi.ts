import { api } from './api'

export interface AdminCourse {
  id: string
  slug: string
  title: string
  description: string | null
  difficulty: 'principiante' | 'intermedio' | 'avanzado'
  standardReference: string | null
  isPublished: boolean
  createdBy: string | null
  createdAt: string
  updatedAt: string
  moduleCount: number
  labCount: number
  totalPoints: number
}

export interface AdminModule {
  id: string
  courseId: string
  slug: string
  title: string
  description: string | null
  position: number
}

export interface AdminLabSummary {
  id: string
  moduleId: string
  slug: string
  title: string
  position: number
  estimatedMinutes: number
  points: number
  isPublished: boolean
}

export interface AdminOption {
  id: string
  questionId: string
  optionOrder: number
  optionText: string
  isCorrect: boolean
}

export interface AdminActivity {
  id: string
  questionId: string
  title: string
  instructionsMarkdown: string
  expectedActionKey: string
  successFeedback: string
  isPublished: boolean
  activityType?: string
  config?: Record<string, unknown>
  solution?: Record<string, unknown>
  acceptedActionKeys?: string[]
  hint?: string | null
}

/** Campos editables de una actividad (terminal o interactiva). */
export interface AdminActivityInput {
  title: string
  instructionsMarkdown: string
  expectedActionKey: string
  successFeedback?: string
  activityType?: string
  config?: Record<string, unknown>
  solution?: Record<string, unknown>
  acceptedActionKeys?: string[]
  hint?: string | null
}

export interface AdminQuestion {
  id: string
  laboratoryId: string
  questionOrder: number
  questionType: 'multiple_choice' | 'activity_response'
  questionText: string
  explanation: string | null
  options: AdminOption[]
  activity: AdminActivity | null
}

export interface AdminLabMeta {
  id: string
  moduleId: string
  slug: string
  title: string
  contentMarkdown: string
  position: number
  estimatedMinutes: number
  points: number
  isPublished: boolean
}

export interface AdminLabDetail extends AdminLabMeta {
  questions: AdminQuestion[]
}

export interface AdminUser {
  id: string
  username: string
  email: string
  bio: string | null
  role: 'user' | 'admin'
  points: number
  createdAt: string
  updatedAt: string
}

export type UserFilter = 'todas' | 'inactivas' | 'admins'
export interface AdminUserListResponse {
  data: (AdminUser & { lastActiveAt: string | null })[]
  total: number
  page: number
  limit: number
  totalPages: number
  filter?: UserFilter
  summary?: { total: number; admins: number; activeThisWeek: number }
}

/** §6: "Cómo va" en la ficha de una persona. */
export interface UserLearning {
  points: number
  completedLabs: number
  streak: { current: number; longest: number }
  lastActiveAt: string | null
  ageGroup: 'adulto' | 'adolescente' | null
  policyVersion: string | null
  profilePublic: boolean
  forumBan: { endsAt: string | null; reason: string } | null
  courses: {
    courseId: string
    slug: string
    title: string
    totalLabs: number
    completedLabs: number
    stuckAt: { step: number; title: string } | null
    certifiedAt: string | null
  }[]
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export type AnalyticsRange = '7d' | '1m' | '1y' | '5y'

export interface AnalyticsKpis {
  totalUsers: number
  newUsersInRange: number
  totalPointsAwarded: number
  labsCompletedInRange: number
}

export interface AnalyticsTimeBucket {
  bucket: string
  count: number
}

export interface AnalyticsPointsBucket {
  bucket: string
  points: number
}

export interface AnalyticsCategoryCount {
  range: string
  count: number
}

export interface AnalyticsDifficultyCount {
  difficulty: 'principiante' | 'intermedio' | 'avanzado'
  count: number
}

export interface AnalyticsAuthMethodCount {
  method: string
  count: number
}

export interface AnalyticsCourseEnrollment {
  courseId: string
  title: string
  enrollments: number
}

export interface AnalyticsQuizScore {
  scorePercent: number
  count: number
}

export interface AnalyticsCourseCompletion {
  courseId: string
  title: string
  enrolledCount: number
  ratePercent: number
}

export interface AnalyticsRetentionRate { eligible: number; retained: number; ratePercent: number }
export interface AnalyticsRetention {
  windows: ({ key: 'd1' | 'd7' | 'd30'; label: string; detail: string } & AnalyticsRetentionRate)[]
  streakEffect: { withStreak: AnalyticsRetentionRate; withoutStreak: AnalyticsRetentionRate }
}

export interface AnalyticsSurvey {
  studies: { value: string; count: number }[]
  interest: { value: string; count: number }[]
  level: { value: string; count: number }[]
  skipped: number
}

export interface AdminAnalytics {
  kpis: AnalyticsKpis
  retention: AnalyticsRetention
  survey?: AnalyticsSurvey
  timeSeries: {
    newUsers: AnalyticsTimeBucket[]
    labsCompleted: AnalyticsTimeBucket[]
    pointsAwarded: AnalyticsPointsBucket[]
    forumComments: AnalyticsTimeBucket[]
  }
  enrollmentsByCourse: AnalyticsCourseEnrollment[]
  quizScoreDistribution: AnalyticsQuizScore[]
  completionRateByCourse: AnalyticsCourseCompletion[]
}

export const adminApi = {
  // Listado — reutiliza los GET públicos, ya devuelven contenido no publicado a un admin
  listCourses: () => api.get<AdminCourse[]>('/api/courses'),
  getCourse: (slug: string) => api.get<AdminCourse>(`/api/courses/${slug}`),
  listModules: (courseSlug: string) => api.get<AdminModule[]>(`/api/courses/${courseSlug}/modules`),
  listLabs: (courseSlug: string, moduleSlug: string) =>
    api.get<AdminLabSummary[]>(`/api/courses/${courseSlug}/modules/${moduleSlug}/labs`),

  // Curso
  // POST /courses devuelve la fila cruda (sin moduleCount/labCount/totalPoints, que solo
  // calcula el listado vía findAllWithStats) — el caller debe rellenarlos con 0 al crear.
  createCourse: (data: { slug: string; title: string; description?: string; difficulty: AdminCourse['difficulty'] }) =>
    api.post<Omit<AdminCourse, 'moduleCount' | 'labCount' | 'totalPoints'>>('/api/admin/courses', data),
  updateCourse: (id: string, data: Partial<{ slug: string; title: string; description: string; difficulty: AdminCourse['difficulty']; isPublished: boolean; standardReference: string }>) =>
    api.put<AdminCourse>(`/api/admin/courses/${id}`, data),
  deleteCourse: (id: string) => api.delete<{ success: boolean }>(`/api/admin/courses/${id}`),

  // Módulo
  createModule: (courseId: string, data: { slug: string; title: string; description?: string; position: number }) =>
    api.post<AdminModule>(`/api/admin/courses/${courseId}/modules`, data),
  updateModule: (id: string, data: Partial<{ slug: string; title: string; description: string; position: number }>) =>
    api.put<AdminModule>(`/api/admin/modules/${id}`, data),
  deleteModule: (id: string) => api.delete<{ success: boolean }>(`/api/admin/modules/${id}`),

  // Laboratorio
  getLabDetail: (id: string) => api.get<AdminLabDetail>(`/api/admin/labs/${id}`),
  getLabEstimatedMinutes: (id: string) => api.get<{ estimatedMinutes: number }>(`/api/admin/labs/${id}/estimated-minutes`),
  createLab: (moduleId: string, data: { slug: string; title: string; contentMarkdown: string; position: number; estimatedMinutes: number; points: number }) =>
    api.post<AdminLabMeta>(`/api/admin/modules/${moduleId}/labs`, data),
  updateLab: (id: string, data: Partial<{ slug: string; title: string; contentMarkdown: string; position: number; estimatedMinutes: number; points: number; isPublished: boolean }>) =>
    api.put<AdminLabMeta>(`/api/admin/labs/${id}`, data),
  deleteLab: (id: string) => api.delete<{ success: boolean }>(`/api/admin/labs/${id}`),

  // Pregunta
  createQuestion: (labId: string, data: { questionOrder: number; questionType: AdminQuestion['questionType']; questionText: string; explanation?: string }) =>
    api.post<Omit<AdminQuestion, 'options' | 'activity'>>(`/api/admin/labs/${labId}/questions`, data),
  updateQuestion: (id: string, data: Partial<{ questionText: string; explanation: string }>) =>
    api.put<Omit<AdminQuestion, 'options' | 'activity'>>(`/api/admin/questions/${id}`, data),
  deleteQuestion: (id: string) => api.delete<{ success: boolean }>(`/api/admin/questions/${id}`),

  // Opción
  createOption: (questionId: string, data: { optionOrder: number; optionText: string; isCorrect: boolean }) =>
    api.post<AdminOption>(`/api/admin/questions/${questionId}/options`, data),
  updateOption: (questionId: string, id: string, data: Partial<{ optionOrder: number; optionText: string; isCorrect: boolean }>) =>
    api.put<AdminOption>(`/api/admin/questions/${questionId}/options/${id}`, data),
  deleteOption: (questionId: string, id: string) =>
    api.delete<{ success: boolean }>(`/api/admin/questions/${questionId}/options/${id}`),

  // Actividad
  createActivity: (questionId: string, data: AdminActivityInput) =>
    api.post<AdminActivity>(`/api/admin/questions/${questionId}/activity`, data),
  updateActivity: (id: string, data: Partial<AdminActivityInput & { isPublished: boolean }>) =>
    api.put<AdminActivity>(`/api/admin/activities/${id}`, data),

  // Usuario
  listUsers: (params: { page?: number; limit?: number; search?: string; filter?: UserFilter } = {}) => {
    const query = new URLSearchParams()
    if (params.page) query.set('page', String(params.page))
    if (params.limit) query.set('limit', String(params.limit))
    if (params.search) query.set('search', params.search)
    if (params.filter && params.filter !== 'todas') query.set('filtro', params.filter)
    const qs = query.toString()
    return api.get<AdminUserListResponse>(`/api/admin/users${qs ? `?${qs}` : ''}`)
  },
  getUser: (id: string) => api.get<AdminUser>(`/api/admin/users/${id}`),
  getUserLearning: (id: string) => api.get<UserLearning>(`/api/admin/users/${id}/learning`),
  updateUser: (id: string, data: Partial<{ username: string; email: string; bio: string | null; role: AdminUser['role'] }>) =>
    api.put<AdminUser>(`/api/admin/users/${id}`, data),
  setUserPassword: (id: string, newPassword: string) =>
    api.post<{ message: string }>(`/api/admin/users/${id}/password`, { newPassword }),
  deleteUser: (id: string) => api.delete<{ success: boolean }>(`/api/admin/users/${id}`),

  // Analíticas
  getAnalytics: (range: AnalyticsRange) => api.get<AdminAnalytics>(`/api/admin/analytics?range=${range}`),
  getFunnelSummary: () => api.get<FunnelSummary>('/api/admin/analytics/funnel'),
  getFunnelCourse: (courseId: string) => api.get<FunnelCourseDetail>(`/api/admin/analytics/funnel/${courseId}`),
  getAnalyticsOverview: (period: OverviewPeriod) => api.get<AnalyticsOverview>(`/api/admin/analytics/overview?period=${period}`),
}

// ── Analíticas que se explican (§6) ─────────────────────────────────────────
export type OverviewPeriod = 'semana' | 'mes' | 'todo'
export type Severity = 'mal' | 'ojo' | 'bien' | 'info'
export interface Reading {
  id: string
  severity: Severity
  title: string
  what: string
  action?: string
  lowData?: string
  area: 'llegan' | 'vuelven' | 'terminan' | 'cuesta' | 'curso' | 'otro'
  courseId?: string
  facts: Record<string, number | string>
}
export interface OverviewTile {
  area: 'llegan' | 'vuelven' | 'terminan' | 'cuesta'
  value: string
  comparison: string | null
  sentence: string
  series: number[]
}
export interface RouteCourse {
  courseId: string
  slug: string
  title: string
  enrolled: number
  certified: number
  worstSeverity: Severity | null
  labs: { step: number; title: string; reached: number; stuck: number; avgMinutes: number | null }[]
}
export interface AnalyticsOverview {
  period: OverviewPeriod
  from: string
  to: string
  previousFrom: string | null
  headline: string
  readings: Reading[]
  tiles: OverviewTile[]
  courses: RouteCourse[]
}
export interface StalledLearner { userId: string; username: string; step: number; lastSeenAt: string | null }

export const ANALYST_UNAVAILABLE = 'Uchi no está disponible ahora. Las lecturas de esta página sí están al día.'

/** Pregunta a Uchi analista (§6). Llama a onChunk con cada trozo de la respuesta; lanza Error con el mensaje para mostrar. */
export async function askAnalyst(
  question: string,
  history: { role: 'user' | 'assistant'; content: string }[],
  period: OverviewPeriod,
  onChunk: (text: string) => void,
  signal?: AbortSignal,
): Promise<void> {
  const base = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'
  let token: string | null = null
  try { token = localStorage.getItem('token') } catch { /* sin almacenamiento */ }
  let res: Response
  try {
    res = await fetch(`${base}/api/admin/analytics/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ question, history, period }),
      signal,
    })
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw err
    throw new Error(ANALYST_UNAVAILABLE)
  }
  if (!res.ok || !res.body) {
    const data = await res.json().catch(() => null) as { error?: string } | null
    throw new Error(data?.error || ANALYST_UNAVAILABLE)
  }
  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() ?? ''
    for (const line of lines) {
      if (!line.startsWith('data: ')) continue
      const payload = line.slice(6).trim()
      if (payload === '[DONE]') continue
      let data: { chunk?: string; error?: string }
      try { data = JSON.parse(payload) } catch { continue /* trozo mal formado: se ignora */ }
      // El chatbot avisa así si el modelo falla a mitad de la respuesta (límite de uso, caída…)
      if (data.error) throw new Error(ANALYST_UNAVAILABLE)
      if (data.chunk) onChunk(data.chunk)
    }
  }
}

// ── Analíticas de abandono (embudo) ─────────────────────────────────────────
export interface FunnelCourseSummary {
  courseId: string
  slug: string
  title: string
  totalLabs: number
  participants: number
  completed: number
  active: number
  inactive: number
  abandoned: number
  worstStep: number | null
  worstLabTitle: string | null
  worstStepCount: number
}

export interface FunnelSummary {
  inactiveAfterDays: number
  totals: { participants: number; completed: number; active: number; inactive: number; abandoned: number }
  courses: FunnelCourseSummary[]
}

export interface FunnelLabRow {
  step: number
  laboratoryId: string
  title: string
  moduleTitle: string
  started: number
  completed: number
  avgAttempts: number | null
  avgBestScore: number | null
  stuckActive: number
  stuckInactive: number
  stuckAbandoned: number
  /** §6: minutos promedio con la pestaña visible (null si aún no hay eventos) */
  avgMinutes?: number | null
}

export interface FunnelQuestionRow {
  questionId: string
  step: number
  labTitle: string
  questionOrder: number
  questionType: 'multiple_choice' | 'activity_response'
  questionText: string
  answers: number
  incorrect: number
  errorPercent: number
}

export interface FunnelActivityRow {
  activityId: string
  step: number
  labTitle: string
  title: string
  usersTried: number
  usersSucceeded: number
  avgActionsPerUser: number
}

export interface FunnelCourseDetail {
  course: { id: string; slug: string; title: string }
  inactiveAfterDays: number
  labs: FunnelLabRow[]
  questions: FunnelQuestionRow[]
  activities: FunnelActivityRow[]
  /** §6: quienes se quedaron y no han vuelto (solo para el admin) */
  stalled?: StalledLearner[]
}
