/**
 * Pruebas de la lógica de usuarios del panel (§6 paso 3: lista y ficha).
 * Ejecutar desde backend/:  node --experimental-strip-types tests/adminUsers.test.ts
 */
import assert from 'node:assert/strict'
import { parseUserFilter, courseProgress } from '../src/services/admin/users.ts'

let passed = 0
const test = (name: string, fn: () => void) => { fn(); passed++; console.log('ok', name) }
const lab = (step: number, completed: boolean) => ({ step, title: `Lab ${step}`, completed })

test('filtro: valores válidos y cualquier otra cosa es "todas"', () => {
  assert.equal(parseUserFilter('inactivas'), 'inactivas')
  assert.equal(parseUserFilter('admins'), 'admins')
  assert.equal(parseUserFilter('todas'), 'todas')
  assert.equal(parseUserFilter(undefined), 'todas')
  assert.equal(parseUserFilter(''), 'todas')
  assert.equal(parseUserFilter("admins' OR 1=1"), 'todas')
  assert.equal(parseUserFilter(['admins']), 'todas')
})

test('curso a medias: se quedó en el primer lab sin aprobar', () => {
  const p = courseProgress([lab(1, true), lab(3, false), lab(2, true), lab(4, true)], null)
  assert.deepEqual(p, { totalLabs: 4, completedLabs: 3, stuckAt: { step: 3, title: 'Lab 3' }, certifiedAt: null })
})

test('certificado: no se quedó en ningún lab, aunque se haya agregado uno nuevo', () => {
  const p = courseProgress([lab(1, true), lab(2, false)], '2026-11-20T10:00:00Z')
  assert.equal(p.stuckAt, null)
  assert.equal(p.certifiedAt, '2026-11-20T10:00:00Z')
  assert.equal(p.completedLabs, 1)
})

test('todos aprobados sin certificado todavía: sin "se quedó en"', () => {
  assert.equal(courseProgress([lab(1, true), lab(2, true)], null).stuckAt, null)
})

test('curso sin labs publicados', () => {
  assert.deepEqual(courseProgress([], null), { totalLabs: 0, completedLabs: 0, stuckAt: null, certifiedAt: null })
})

console.log(`${passed} pruebas pasaron`)
