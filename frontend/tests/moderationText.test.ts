/**
 * Pruebas de los textos de moderación del panel (foro y accesibilidad, §6 paso 3).
 * Ejecutar desde frontend/:  node --experimental-strip-types tests/moderationText.test.ts
 */
import assert from 'node:assert/strict'
import { forumTitle, a11yTitle, banLabel, banDone, banState } from '../src/pages/admin/moderation/text.ts'

let passed = 0
const test = (name: string, fn: () => void) => { fn(); passed++; console.log('ok', name) }

test('título del foro', () => {
  assert.equal(forumTitle(0), 'Nada por revisar en el foro')
  assert.equal(forumTitle(1), '1 comentario espera revisión')
  assert.equal(forumTitle(2), '2 comentarios esperan revisión')
})

test('título de accesibilidad', () => {
  assert.equal(a11yTitle(0), 'Nada por resolver en accesibilidad')
  assert.equal(a11yTitle(1), '1 barrera por resolver')
  assert.equal(a11yTitle(3), '3 barreras por resolver')
})

test('botón de baneo según la duración', () => {
  assert.equal(banLabel(1), 'Banear 1 día')
  assert.equal(banLabel(7), 'Banear 7 días')
  assert.equal(banLabel(null), 'Banear para siempre')
})

test('mensaje después de banear', () => {
  assert.equal(banDone('ana', 7), 'ana no puede publicar en el foro por 7 días.')
  assert.equal(banDone('ana', 1), 'ana no puede publicar en el foro por 1 día.')
  assert.equal(banDone('ana', null), 'ana no puede publicar en el foro para siempre.')
})

test('estado de un baneo', () => {
  const now = new Date('2026-11-30T12:00:00Z')
  assert.equal(banState({ endsAt: null, liftedAt: null }, now), 'vigente')
  assert.equal(banState({ endsAt: '2026-12-05T00:00:00Z', liftedAt: null }, now), 'vigente')
  assert.equal(banState({ endsAt: '2026-11-20T00:00:00Z', liftedAt: null }, now), 'termino')
  assert.equal(banState({ endsAt: null, liftedAt: '2026-11-25T00:00:00Z' }, now), 'levantado')
})

console.log(`${passed} pruebas pasaron`)
