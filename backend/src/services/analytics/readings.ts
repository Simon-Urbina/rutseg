/**
 * Lecturas automáticas del panel de analíticas (§6): convierten cifras agregadas en frases
 * que dicen qué pasó, si es malo, para vigilar o bueno, y qué hacer. Módulo puro (sin base de
 * datos) para poder probarlo solo. Uchi analista parte de estas mismas lecturas.
 *
 * Reglas comunes: cifras siempre con su base ("2 de 23 (9 %)"); con menos de LOW_DATA
 * personas la lectura avisa que hay pocos datos y nunca llega a "mal"; con menos de MIN_BASE
 * no se muestra. Los umbrales son una propuesta inicial: ajustarlos aquí.
 */
export type Severity = 'mal' | 'ojo' | 'bien' | 'info'
export type Area = 'llegan' | 'vuelven' | 'terminan' | 'cuesta' | 'curso' | 'otro'
export type Period = 'semana' | 'mes' | 'todo'

export interface Reading {
  id: string
  severity: Severity
  title: string
  what: string
  action?: string
  lowData?: string
  area: Area
  courseId?: string
  facts: Record<string, number | string>
}

export interface Win { eligible: number; retained: number }
export interface CourseInput {
  courseId: string
  title: string
  enrolled: number
  certified: number
  labs: { step: number; title: string; reached: number; stuck: number; stalled: number; avgMinutes: number | null }[]
  questions: { step: number; labTitle: string; order: number; answers: number; errorPercent: number }[]
  activities: { step: number; labTitle: string; title: string; tried: number; succeeded: number }[]
}
export interface ReadingsInput {
  period: Period
  newUsers: { current: number; previous: number | null }
  activation: { cohort: number; activated: number }
  retention: { d1: Win; d7: Win }
  streakEffect: { withStreak: Win; withoutStreak: Win }
  challenge: { answerers: number; answererActiveDays: number; others: number; otherActiveDays: number; days: number }
  forum: { current: number; previous: number | null }
  courses: CourseInput[]
  missing: { labTime: boolean }
}

// ── Umbrales (en %) ────────────────────────────────────────────────────────────
export const D1_BAD = 15, D1_GOOD = 25
export const D7_BAD = 10, D7_GOOD = 20
export const ACTIVATION_BAD = 20, ACTIVATION_GOOD = 40
export const BOTTLENECK_MIN = 3, BOTTLENECK_WATCH = 40, BOTTLENECK_BAD = 60
export const QUESTION_WATCH = 50, QUESTION_BAD = 70, MIN_ANSWERS = 5
export const ACTIVITY_WATCH = 50
export const STALLED_MIN = 3
export const CHALLENGE_GOOD = 1.5
export const LOW_DATA = 30, MIN_BASE = 5

const pct = (n: number, d: number) => (d > 0 ? Math.round((n / d) * 100) : 0)
const ofBase = (n: number, d: number) => `${n} de ${d} (${pct(n, d)} %)`
const lowDataText = (n: number) => `Pocos datos: con ${n} personas, una sola cambia el resultado en ${Math.round(100 / n)} puntos.`
const shortTitle = (t: string) => t.split(':')[0].trim()
const PERIOD_WORDS: Record<Period, { now: string; before: string }> = {
  semana: { now: 'esta semana', before: 'la semana anterior' },
  mes: { now: 'este mes', before: 'el mes anterior' },
  todo: { now: 'en total', before: '' },
}

/** Grado por umbrales "bajo es malo": < bad → mal, < good → ojo, si no → bien. */
function gradeLowIsBad(value: number, bad: number, good: number): Severity {
  return value < bad ? 'mal' : value < good ? 'ojo' : 'bien'
}

/** Aplica la regla de pocos datos: aviso y nunca "mal". */
function withBase(r: Reading, base: number): Reading {
  r.facts.base = base
  if (base < LOW_DATA) {
    r.lowData = lowDataText(base)
    if (r.severity === 'mal') r.severity = 'ojo'
  }
  return r
}

function retention(key: 'd1' | 'd7', w: Win): Reading | null {
  if (w.eligible < MIN_BASE) return null
  const p = pct(w.retained, w.eligible)
  const [bad, good] = key === 'd1' ? [D1_BAD, D1_GOOD] : [D7_BAD, D7_GOOD]
  const sev = gradeLowIsBad(p, bad, good)
  const when = key === 'd1' ? 'al día siguiente' : 'en su primera semana'
  const titles: Record<Severity, string> = {
    mal: `Casi nadie vuelve ${when}`, ojo: `Pocos vuelven ${when}`, bien: `La gente vuelve ${when}`, info: '',
  }
  return withBase({
    id: `retention-${key}`, severity: sev, area: 'vuelven', title: titles[sev],
    what: `${ofBase(w.retained, w.eligible)} practicaron ${key === 'd1' ? 'el día siguiente a registrarse' : 'entre el día 2 y el 7 después de registrarse'}. Por debajo de ${bad} % es bajo; desde ${good} % va bien.`,
    action: sev === 'bien' ? undefined : key === 'd1'
      ? 'Activa los recordatorios por correo y muestra el reto del día justo después del primer lab.'
      : 'Haz más visibles la racha y las ligas en el dashboard, y revisa el correo de resumen semanal.',
    facts: { retained: w.retained, eligible: w.eligible, percent: p },
  }, w.eligible)
}

function newUsers(period: Period, n: { current: number; previous: number | null }): Reading {
  const words = PERIOD_WORDS[period]
  if (n.previous === null) {
    return { id: 'new-users', severity: 'info', area: 'llegan', title: `${n.current} personas registradas ${words.now}`,
      what: `Se han registrado ${n.current} personas ${words.now}.`, facts: { current: n.current } }
  }
  const facts = { current: n.current, previous: n.previous }
  if (n.current > n.previous) {
    return { id: 'new-users', severity: 'bien', area: 'llegan', title: 'Llegan más personas',
      what: `${n.current} personas se registraron ${words.now}; ${words.before}, ${n.previous}.`, facts }
  }
  if (n.previous >= 4 && n.current <= n.previous / 2) {
    return { id: 'new-users', severity: 'ojo', area: 'llegan', title: 'Llegan menos personas',
      what: `${n.current} personas se registraron ${words.now}; ${words.before}, ${n.previous}.`,
      action: 'Publica en Instagram o TikTok y revisa en Search Console si las páginas de /aprende traen visitas.', facts }
  }
  return { id: 'new-users', severity: 'info', area: 'llegan', title: 'Llegan personas al mismo ritmo',
    what: `${n.current} personas se registraron ${words.now}; ${words.before}, ${n.previous}.`, facts }
}

function activation(a: { cohort: number; activated: number }): Reading | null {
  if (a.cohort < MIN_BASE) return null
  const p = pct(a.activated, a.cohort)
  const sev = gradeLowIsBad(p, ACTIVATION_BAD, ACTIVATION_GOOD)
  return withBase({
    id: 'activation', severity: sev, area: 'terminan',
    title: sev === 'bien' ? 'Los nuevos aprueban su primer lab' : 'Pocos nuevos aprueban su primer lab',
    what: `${ofBase(a.activated, a.cohort)} de quienes se registraron aprobaron un lab en sus primeros 7 días.`,
    action: sev === 'bien' ? undefined : 'Revisa el primer lab de Fundamentos y la página de bienvenida: es donde se decide si alguien se queda.',
    facts: { activated: a.activated, cohort: a.cohort, percent: p },
  }, a.cohort)
}

function courseReadings(c: CourseInput): Reading[] {
  const out: Reading[] = []
  const name = shortTitle(c.title)

  // Cuello de botella: el lab donde más gente se queda
  const worst = [...c.labs]
    .filter(l => l.reached >= MIN_BASE && l.stuck >= BOTTLENECK_MIN && pct(l.stuck, l.reached) >= BOTTLENECK_WATCH)
    .sort((a, b) => b.stuck - a.stuck || a.step - b.step)[0]
  if (worst) {
    const p = pct(worst.stuck, worst.reached)
    const hardest = c.questions.filter(q => q.step === worst.step && q.answers >= MIN_ANSWERS).sort((a, b) => b.errorPercent - a.errorPercent)[0]
    const time = worst.avgMinutes !== null ? ` En promedio pasan ${Math.round(worst.avgMinutes)} min en este lab.` : ''
    out.push(withBase({
      id: `bottleneck:${c.courseId}`, severity: p >= BOTTLENECK_BAD ? 'mal' : 'ojo', area: 'curso', courseId: c.courseId,
      title: `${name} pierde gente en el lab ${worst.step}`,
      what: `De ${worst.reached} personas que llegaron a "${worst.title}", ${worst.stuck} se quedaron ahí (${p} %).${time}`,
      action: hardest
        ? `Revisa la pregunta ${hardest.order} de ese lab: la falla el ${Math.round(hardest.errorPercent)} %.`
        : 'Revisa la explicación y la actividad de ese lab: es donde la gente se detiene.',
      facts: { step: worst.step, reached: worst.reached, stuck: worst.stuck, percent: p },
    }, worst.reached))
  }

  // Personas que se quedaron y no han vuelto
  const stalled = c.labs.reduce((s, l) => s + l.stalled, 0)
  if (stalled >= STALLED_MIN) {
    out.push({
      id: `stalled:${c.courseId}`, severity: 'ojo', area: 'curso', courseId: c.courseId,
      title: `${stalled} personas no han vuelto a ${name}`,
      what: `Se quedaron en un lab de ${name} y llevan más de una semana sin entrar.`,
      action: 'Mira quiénes son en La Ruta de este curso y escríbeles; un correo de "te falta poco" ayudaría.',
      facts: { stalled },
    })
  }

  // Preguntas que más fallan
  for (const q of c.questions) {
    if (q.answers < MIN_ANSWERS || q.errorPercent < QUESTION_WATCH) continue
    const wrong = Math.round((q.answers * q.errorPercent) / 100)
    out.push(withBase({
      id: `hard-question:${c.courseId}:${q.step}:${q.order}`, severity: q.errorPercent >= QUESTION_BAD ? 'mal' : 'ojo',
      area: 'cuesta', courseId: c.courseId,
      title: `Una pregunta de ${name} se falla mucho`,
      what: `La pregunta ${q.order} de "${q.labTitle}" se falla en ${wrong} de ${q.answers} respuestas (${Math.round(q.errorPercent)} %).`,
      action: 'Revisa la redacción, las opciones y la explicación; si la lección no lo cubre, agrégalo.',
      facts: { step: q.step, order: q.order, answers: q.answers, errorPercent: Math.round(q.errorPercent) },
    }, q.answers))
  }

  // Actividades con poco éxito
  for (const a of c.activities) {
    if (a.tried < MIN_BASE || pct(a.succeeded, a.tried) >= ACTIVITY_WATCH) continue
    out.push(withBase({
      id: `hard-activity:${c.courseId}:${a.step}:${a.title}`, severity: 'ojo', area: 'cuesta', courseId: c.courseId,
      title: `Una actividad de ${name} cuesta mucho`,
      what: `"${a.title}" (lab ${a.step}) la logran ${ofBase(a.succeeded, a.tried)} de quienes la intentan.`,
      action: 'Revisa las instrucciones y la pista: quizá piden algo que la lección no mostró.',
      facts: { step: a.step, tried: a.tried, succeeded: a.succeeded },
    }, a.tried))
  }

  // Terminación (solo informa)
  if (c.enrolled >= MIN_BASE) {
    out.push(withBase({
      id: `completion:${c.courseId}`, severity: 'info', area: 'terminan', courseId: c.courseId,
      title: `${name}: ${c.certified} certificados`,
      what: `${ofBase(c.certified, c.enrolled)} de los inscritos terminaron el curso.`,
      facts: { certified: c.certified, enrolled: c.enrolled },
    }, c.enrolled))
  }
  return out
}

function challenge(ch: ReadingsInput['challenge']): Reading | null {
  if (ch.answerers < MIN_BASE || ch.others < MIN_BASE || ch.days <= 0) return null
  const a = ch.answererActiveDays / (ch.answerers * ch.days)
  const b = ch.otherActiveDays / (ch.others * ch.days)
  const ratio = b > 0 ? a / b : 0
  const good = b > 0 && ratio >= CHALLENGE_GOOD
  return withBase({
    id: 'challenge-effect', severity: good ? 'bien' : 'info', area: 'vuelven',
    title: good ? 'El reto del día trae a la gente de vuelta' : 'El reto del día no cambia mucho cuánto vuelven',
    what: `Quienes responden el reto practicaron ${Math.round(a * ch.days * 10) / 10} de cada ${ch.days} días; quienes no, ${Math.round(b * ch.days * 10) / 10}.`,
    action: good ? 'Vale la pena anunciarlo en redes.' : undefined,
    facts: { answerers: ch.answerers, others: ch.others, ratio: Math.round(ratio * 10) / 10 },
  }, ch.answerers + ch.others)
}

function streak(s: ReadingsInput['streakEffect']): Reading | null {
  const { withStreak: w, withoutStreak: o } = s
  if (w.eligible < MIN_BASE || o.eligible < MIN_BASE) return null
  const pw = pct(w.retained, w.eligible), po = pct(o.retained, o.eligible)
  return withBase({
    id: 'streak-effect', severity: pw >= po * 1.5 && pw > po ? 'bien' : 'info', area: 'vuelven',
    title: pw > po ? 'Quien hace racha al empezar se queda más' : 'Las rachas aún no marcan diferencia',
    what: `Al mes siguen practicando ${ofBase(w.retained, w.eligible)} de quienes hicieron racha su primera semana, y ${ofBase(o.retained, o.eligible)} del resto.`,
    facts: { withStreak: pw, withoutStreak: po },
  }, w.eligible + o.eligible)
}

function forum(period: Period, f: { current: number; previous: number | null }): Reading | null {
  if (f.current === 0 && !f.previous) return null
  const words = PERIOD_WORDS[period]
  return {
    id: 'forum', severity: 'info', area: 'otro', title: `${f.current} comentarios en el foro`,
    what: f.previous === null ? `Se han escrito ${f.current} comentarios ${words.now}.` : `${f.current} comentarios ${words.now}; ${words.before}, ${f.previous}.`,
    facts: { current: f.current, previous: f.previous ?? '' },
  }
}

const RANK: Record<Severity, number> = { mal: 0, ojo: 1, bien: 2, info: 3 }
const baseOf = (r: Reading) => (typeof r.facts.base === 'number' ? r.facts.base : 0)

export function buildReadings(input: ReadingsInput): Reading[] {
  const all: (Reading | null)[] = [
    newUsers(input.period, input.newUsers),
    activation(input.activation),
    retention('d1', input.retention.d1),
    retention('d7', input.retention.d7),
    challenge(input.challenge),
    streak(input.streakEffect),
    forum(input.period, input.forum),
    ...input.courses.flatMap(courseReadings),
  ]
  if (input.missing.labTime) {
    all.push({ id: 'missing-data', severity: 'info', area: 'otro', title: 'Aún no medimos el tiempo dentro de los labs',
      what: 'El registro empezó hace poco: cuando haya datos, las lecturas dirán en qué labs se demora más la gente.', facts: {} })
  }
  return all.filter((r): r is Reading => r !== null)
    .sort((a, b) => RANK[a.severity] - RANK[b.severity] || baseOf(b) - baseOf(a))
}

export function headline(readings: Reading[], hasData: boolean): string {
  if (!hasData) return 'Todavía no hay datos de este periodo'
  const urgent = readings.find(r => r.severity === 'mal' || r.severity === 'ojo')
  return urgent ? urgent.title : 'Todo va estable en este periodo'
}
