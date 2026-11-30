/**
 * Pruebas del contexto que el backend le manda a Uchi analista (§6).
 * Ejecutar desde backend/:  node --experimental-strip-types tests/analystContext.test.ts
 */
import assert from 'node:assert/strict'
import { buildAnalystContext, validateQuestion, analystConfig, ANALYST_UNAVAILABLE } from '../src/services/analytics/analystContext.ts'

let passed = 0
const test = (name: string, fn: () => void) => { fn(); passed++; console.log('ok', name) }

const overview = {
  period: 'semana', from: '', to: '', previousFrom: null,
  headline: 'Casi nadie vuelve al día siguiente',
  readings: [{ id: 'retention-d1', severity: 'ojo', title: 'Casi nadie vuelve', what: '2 de 23 (9 %)', area: 'vuelven',
    lowData: 'Pocos datos', courseId: 'c1', facts: { retained: 2, eligible: 23 }, username: 'laura', email: 'l@x.co' }],
  tiles: [{ area: 'vuelven', value: '9 %', comparison: 'al día siguiente', sentence: 's', series: [1, 2] }],
  courses: [{ courseId: 'c1', slug: 'a01', title: 'A01', enrolled: 8, certified: 1, worstSeverity: 'ojo', labs: [] }],
  stalled: [{ userId: 'u1', username: 'pedro' }],
} as never

function keysDeep(v: unknown, out: string[] = []): string[] {
  if (Array.isArray(v)) v.forEach(x => keysDeep(x, out))
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { out.push(k); keysDeep(x, out) }
  return out
}

test('el contexto no lleva nada que identifique a una persona', () => {
  const ctx = buildAnalystContext(overview)
  const keys = keysDeep(ctx)
  for (const k of ['username', 'email', 'userId', 'stalled', 'courseId', 'courses', 'series']) assert.equal(keys.includes(k), false, k)
  assert.equal(JSON.stringify(ctx).includes('pedro'), false)
  assert.equal(JSON.stringify(ctx).includes('laura'), false)
})

test('lleva periodo, titular, lecturas y cifras', () => {
  const ctx = buildAnalystContext(overview)
  assert.equal(ctx.period, 'semana')
  assert.equal(ctx.readings[0].what, '2 de 23 (9 %)')
  assert.equal(ctx.readings[0].lowData, 'Pocos datos')
  assert.deepEqual(ctx.tiles[0], { area: 'vuelven', value: '9 %', comparison: 'al día siguiente' })
})

test('pregunta vacía o de más de 500 caracteres no vale', () => {
  assert.equal(validateQuestion('   '), null)
  assert.equal(validateQuestion('x'.repeat(501)), null)
  assert.equal(validateQuestion('  ¿por qué?  '), '¿por qué?')
})

test('sin secreto o sin URL del chatbot, Uchi no está disponible', () => {
  assert.equal(analystConfig({}), null)
  assert.equal(analystConfig({ ANALYST_SECRET: 's' }), null)
  assert.equal(analystConfig({ CHATBOT_URL: 'https://x.up.railway.app' }), null)
  assert.deepEqual(analystConfig({ ANALYST_SECRET: 's', CHATBOT_URL: 'https://x.up.railway.app/' }), { url: 'https://x.up.railway.app/admin/analyst/stream', secret: 's' })
  assert.equal(ANALYST_UNAVAILABLE, 'Uchi no está disponible ahora. Las lecturas de esta página sí están al día.')
})

console.log(`${passed} pruebas pasaron`)
