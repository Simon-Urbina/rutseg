/**
 * Pruebas del periodo del resumen de analíticas (§6).
 * Ejecutar desde backend/:  node --experimental-strip-types tests/overview.test.ts
 */
import assert from 'node:assert/strict'
import { resolvePeriod } from '../src/services/analytics/period.ts'

let passed = 0
const test = (name: string, fn: () => void) => { fn(); passed++; console.log('ok', name) }
const now = new Date('2026-11-30T17:00:00Z')

test('semana: 7 días y los 7 anteriores', () => {
  const r = resolvePeriod('semana', now)
  assert.equal(r!.from.toISOString(), '2026-11-23T17:00:00.000Z')
  assert.equal(r!.previousFrom!.toISOString(), '2026-11-16T17:00:00.000Z')
})
test('mes: 30 días', () => {
  assert.equal(resolvePeriod('mes', now)!.from.toISOString(), '2026-10-31T17:00:00.000Z')
})
test('todo: sin periodo anterior', () => {
  assert.equal(resolvePeriod('todo', now)!.previousFrom, null)
})
test('periodo inválido → null (el servicio responde 400)', () => {
  assert.equal(resolvePeriod('7d', now), null)
  assert.equal(resolvePeriod(undefined, now), null)
})
console.log(`${passed} pruebas pasaron`)
