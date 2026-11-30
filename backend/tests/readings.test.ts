/**
 * Pruebas de las lecturas automáticas del panel (§6).
 * Ejecutar desde backend/:  node --experimental-strip-types tests/readings.test.ts
 */
import assert from 'node:assert/strict'
import { buildReadings, headline, type ReadingsInput, type CourseInput } from '../src/services/analytics/readings.ts'

let passed = 0
const test = (name: string, fn: () => void) => { fn(); passed++; console.log('ok', name) }

const course = (over: Partial<CourseInput> = {}): CourseInput => ({
  courseId: 'c1', title: 'OWASP A01: Control de acceso roto', enrolled: 8, certified: 1,
  labs: [
    { step: 1, title: 'Lab uno', reached: 8, stuck: 1, stalled: 0, avgMinutes: null },
    { step: 2, title: 'Lab dos', reached: 7, stuck: 0, stalled: 0, avgMinutes: null },
    { step: 3, title: 'IDOR en el Campus', reached: 7, stuck: 4, stalled: 4, avgMinutes: null },
    { step: 4, title: 'Lab cuatro', reached: 3, stuck: 1, stalled: 0, avgMinutes: null },
  ],
  questions: [], activities: [], ...over,
})

const base = (over: Partial<ReadingsInput> = {}): ReadingsInput => ({
  period: 'semana',
  newUsers: { current: 3, previous: 1 },
  activation: { cohort: 0, activated: 0 },
  retention: { d1: { eligible: 0, retained: 0 }, d7: { eligible: 0, retained: 0 } },
  streakEffect: { withStreak: { eligible: 0, retained: 0 }, withoutStreak: { eligible: 0, retained: 0 } },
  challenge: { answerers: 0, answererActiveDays: 0, others: 0, otherActiveDays: 0, days: 7 },
  forum: { current: 0, previous: 0 },
  courses: [],
  missing: { labTime: false },
  ...over,
})
const find = (rs: ReturnType<typeof buildReadings>, id: string) => rs.find(r => r.id === id)

test('D1 2 de 23: sería "mal", pero con pocos datos queda en "ojo" y lo dice', () => {
  const r = find(buildReadings(base({ retention: { d1: { eligible: 23, retained: 2 }, d7: { eligible: 0, retained: 0 } } })), 'retention-d1')!
  assert.equal(r.severity, 'ojo')
  assert.match(r.what, /2 de 23/)
  assert.match(r.what, /9 %/)
  assert.equal(r.lowData, 'Pocos datos: con 23 personas, una sola cambia el resultado en 4 puntos.')
  assert.ok(r.action)
})

test('D1 10 de 40: "mal" sin aviso de pocos datos', () => {
  const r = find(buildReadings(base({ retention: { d1: { eligible: 40, retained: 4 }, d7: { eligible: 0, retained: 0 } } })), 'retention-d1')!
  assert.equal(r.severity, 'mal')
  assert.equal(r.lowData, undefined)
})

test('con menos de 5 personas no hay lectura de D1', () => {
  assert.equal(find(buildReadings(base({ retention: { d1: { eligible: 4, retained: 0 }, d7: { eligible: 0, retained: 0 } } })), 'retention-d1'), undefined)
})

test('periodo "todo": registros sin comparar', () => {
  const r = find(buildReadings(base({ period: 'todo', newUsers: { current: 23, previous: null } })), 'new-users')!
  assert.doesNotMatch(r.what, /antes|subió|bajó/)
  assert.equal(r.severity, 'info')
})

test('registros que suben son "bien"; que caen a la mitad (antes ≥ 4) son "ojo"', () => {
  assert.equal(find(buildReadings(base({ newUsers: { current: 3, previous: 1 } })), 'new-users')!.severity, 'bien')
  assert.equal(find(buildReadings(base({ newUsers: { current: 2, previous: 6 } })), 'new-users')!.severity, 'ojo')
})

test('cuello de botella: 4 de 7 se quedaron en el lab 3', () => {
  const r = buildReadings(base({ courses: [course()] })).find(r => r.id === 'bottleneck:c1')!
  assert.equal(r.severity, 'ojo')
  assert.equal(r.facts.stuck, 4)
  assert.match(r.title, /lab 3/)
  assert.equal(r.courseId, 'c1')
})

test('una pregunta con 4 respuestas no se evalúa', () => {
  const c = course({ questions: [{ step: 3, labTitle: 'IDOR', order: 4, answers: 4, errorPercent: 100 }] })
  assert.equal(buildReadings(base({ courses: [c] })).some(r => r.id.startsWith('hard-question')), false)
})

test('una pregunta con 8 respuestas y 62 % de error es "ojo"', () => {
  const c = course({ questions: [{ step: 3, labTitle: 'IDOR', order: 4, answers: 8, errorPercent: 62.5 }] })
  const r = buildReadings(base({ courses: [c] })).find(r => r.id.startsWith('hard-question'))!
  assert.equal(r.severity, 'ojo')
  assert.match(r.what, /pregunta 4/)
})

test('si falta medir el tiempo en los labs, hay una lectura "info"', () => {
  const r = find(buildReadings(base({ missing: { labTime: true } })), 'missing-data')!
  assert.equal(r.severity, 'info')
})

test('orden: mal → ojo → bien → info, y en empate la de mayor base primero', () => {
  const rs = buildReadings(base({
    retention: { d1: { eligible: 40, retained: 4 }, d7: { eligible: 40, retained: 2 } },
    newUsers: { current: 3, previous: 1 },
    missing: { labTime: true },
    courses: [course()],
  }))
  const rank = { mal: 0, ojo: 1, bien: 2, info: 3 }
  for (let i = 1; i < rs.length; i++) assert.ok(rank[rs[i - 1].severity] <= rank[rs[i].severity], `orden roto en ${rs[i].id}`)
  assert.equal(rs[0].severity, 'mal')
})

test('ninguna frase lleva signos de exclamación', () => {
  const rs = buildReadings(base({ retention: { d1: { eligible: 40, retained: 4 }, d7: { eligible: 40, retained: 2 } }, courses: [course()], missing: { labTime: true } }))
  for (const r of rs) for (const t of [r.title, r.what, r.action ?? '', r.lowData ?? '']) assert.doesNotMatch(t, /[!¡]/)
})

test('titular', () => {
  assert.equal(headline([], false), 'Todavía no hay datos de este periodo')
  assert.equal(headline([{ id: 'x', severity: 'bien', title: 'El reto trae gente', what: '', area: 'otro', facts: {} }], true), 'Todo va estable en este periodo')
  const rs = buildReadings(base({ retention: { d1: { eligible: 40, retained: 4 }, d7: { eligible: 0, retained: 0 } } }))
  assert.equal(headline(rs, true), rs[0].title)
})

console.log(`${passed} pruebas pasaron`)
