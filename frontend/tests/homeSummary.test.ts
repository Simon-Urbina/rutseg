/**
 * Pruebas del resumen de lo urgente del inicio del panel (§6, paso 2).
 * Ejecutar desde frontend/:  node --experimental-strip-types tests/homeSummary.test.ts
 */
import assert from 'node:assert/strict'
import { urgentItems, homeTitle, ago, excerpt, type Check, type ForumReportLite, type A11yReportLite } from '../src/pages/admin/home/summary.ts'

let passed = 0
const test = (name: string, fn: () => void) => { fn(); passed++; console.log('ok', name) }

const ok = <T>(data: T): Check<T> => ({ status: 'ok', data })
const none = ok<ForumReportLite[]>([])
const noneA = ok<A11yReportLite[]>([])
const forum3 = ok<ForumReportLite[]>([
  { commentId: 'c1', hiddenAt: null, reports: [{ createdAt: '2026-11-02T10:00:00Z' }] },
  { commentId: 'c2', hiddenAt: '2026-11-03T10:00:00Z', reports: [{ createdAt: '2026-11-03T09:00:00Z' }, { createdAt: '2026-11-01T08:00:00Z' }] },
  { commentId: 'c3', hiddenAt: null, reports: [{ createdAt: '2026-11-04T10:00:00Z' }] },
])
const a11y2 = ok<A11yReportLite[]>([
  { id: 'a1', description: 'Viejo', page: '/a', createdAt: '2026-11-01T10:00:00Z' },
  { id: 'a2', description: 'Nuevo', page: null, createdAt: '2026-11-05T10:00:00Z' },
])

test('sin reportes en los dos: nada por atender', () => {
  assert.deepEqual(urgentItems(none, noneA), [])
  assert.equal(homeTitle(none, noneA), 'Nada por atender hoy')
})

test('foro: cuenta comentarios, el reporte más viejo y los ocultos', () => {
  assert.deepEqual(urgentItems(forum3, noneA), [{ kind: 'foro', count: 3, oldestAt: '2026-11-01T08:00:00Z', hidden: 1 }])
})

test('accesibilidad: trae el reporte más reciente', () => {
  const [item] = urgentItems(none, a11y2)
  assert.equal(item.kind, 'accesibilidad')
  if (item.kind === 'accesibilidad') { assert.equal(item.count, 2); assert.equal(item.latest.id, 'a2') }
})

test('título cuenta las cosas por atender, foro primero', () => {
  assert.equal(homeTitle(forum3, a11y2), 'Hay 2 cosas por atender')
  assert.equal(homeTitle(forum3, noneA), 'Hay 1 cosa por atender')
  assert.deepEqual(urgentItems(forum3, a11y2).map(i => i.kind), ['foro', 'accesibilidad'])
})

test('error en una revisión y nada pendiente: no dice que todo está en calma', () => {
  const items = urgentItems(none, { status: 'error' })
  assert.deepEqual(items, [{ kind: 'accesibilidad-error' }])
  assert.equal(homeTitle(none, { status: 'error' }), 'No se pudo revisar todo lo pendiente')
})

test('error en accesibilidad con foro pendiente: cuenta lo pendiente y muestra el error', () => {
  const foro2 = ok<ForumReportLite[]>(forum3.status === 'ok' ? forum3.data.slice(0, 2) : [])
  assert.equal(homeTitle(foro2, { status: 'error' }), 'Hay 1 cosa por atender')
  assert.deepEqual(urgentItems(foro2, { status: 'error' }).map(i => i.kind), ['foro', 'accesibilidad-error'])
})

test('cargando y nada pendiente todavía: revisando', () => {
  assert.equal(homeTitle({ status: 'loading' }, noneA), 'Revisando lo pendiente…')
  assert.equal(homeTitle(none, { status: 'loading' }), 'Revisando lo pendiente…')
  assert.deepEqual(urgentItems({ status: 'loading' }, noneA), [])
})

test('ago: singular y plural en español', () => {
  const now = new Date('2026-11-30T12:00:00Z')
  const back = (ms: number) => new Date(now.getTime() - ms).toISOString()
  assert.equal(ago(back(30_000), now), 'hace un momento')
  assert.equal(ago(back(60_000), now), 'hace 1 minuto')
  assert.equal(ago(back(5 * 60_000), now), 'hace 5 minutos')
  assert.equal(ago(back(3_600_000), now), 'hace 1 hora')
  assert.equal(ago(back(5 * 3_600_000), now), 'hace 5 horas')
  assert.equal(ago(back(86_400_000), now), 'hace 1 día')
  assert.equal(ago(back(3 * 86_400_000), now), 'hace 3 días')
})

test('excerpt: recorta en palabra y añade puntos suspensivos', () => {
  const long = 'palabra '.repeat(25).trim()
  const e = excerpt(long)
  assert.ok(e.length <= 81, `largo ${e.length}`)
  assert.ok(e.endsWith('…'))
  assert.ok(!e.slice(0, -1).endsWith(' '))
  assert.equal(excerpt('Corto'), 'Corto')
})

console.log(`${passed} pruebas pasaron`)
