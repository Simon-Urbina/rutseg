/**
 * Pruebas de los textos de la lista y la ficha de usuarios (§6 paso 3).
 * Ejecutar desde frontend/:  node --experimental-strip-types tests/usersText.test.ts
 */
import assert from 'node:assert/strict'
import { lastSeen, isStale, ageLabel, banLine, usersTitle } from '../src/pages/admin/users/text.ts'

let passed = 0
const test = (name: string, fn: () => void) => { fn(); passed++; console.log('ok', name) }
// 30 de noviembre de 2026, 3 p. m. en Colombia
const now = new Date('2026-11-30T20:00:00Z')

test('última vez, por días de Colombia', () => {
  assert.equal(lastSeen(null, now), 'nunca')
  assert.equal(lastSeen('2026-11-30T14:00:00Z', now), 'hoy')
  assert.equal(lastSeen('2026-11-30T04:59:59Z', now), 'ayer')          // 29-nov 11:59 p. m. en Colombia
  assert.equal(lastSeen('2026-11-27T12:00:00Z', now), 'hace 3 días')
  assert.equal(lastSeen('2026-10-02T12:00:00Z', now), 'hace 59 días')
  assert.equal(lastSeen('2026-09-10T04:59:59Z', now), 'hace 2 meses')
  assert.equal(lastSeen('2025-11-30T12:00:00Z', now), 'hace 12 meses')
})

test('sin volver: 7 días o más, o nunca', () => {
  assert.equal(isStale(null, now), true)
  assert.equal(isStale('2026-11-24T21:00:00Z', now), false)
  assert.equal(isStale('2026-11-23T19:00:00Z', now), true)
})

test('rango de edad', () => {
  assert.equal(ageLabel('adulto'), '18 años o más')
  assert.equal(ageLabel('adolescente'), 'Entre 14 y 17 años')
  assert.equal(ageLabel(null), 'Edad sin responder')
})

test('baneo del foro', () => {
  assert.equal(banLine(null), 'Baneado del foro para siempre')
  assert.equal(banLine('2026-12-07T15:00:00Z'), 'Baneado del foro hasta el 7 de dic')
})

test('título de la lista', () => {
  assert.equal(usersTitle(23), '23 personas en RutSeg')
  assert.equal(usersTitle(1), '1 persona en RutSeg')
  assert.equal(usersTitle(0), 'Todavía no hay personas en RutSeg')
})

console.log(`${passed} pruebas pasaron`)
