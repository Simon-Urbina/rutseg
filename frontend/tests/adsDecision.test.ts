/**
 * Pruebas de cuándo y cómo se cargan los anuncios de Google AdSense (§13, opción A).
 * Ejecutar desde frontend/:  node --experimental-strip-types tests/adsDecision.test.ts
 */
import assert from 'node:assert/strict'
import { adsDecision } from '../src/lib/adsDecision.ts'

let passed = 0
const test = (name: string, fn: () => void) => { fn(); passed++; console.log('ok', name) }
const anon = { loggedIn: false, ageGroup: null } as const

test('sin elegir o con "Solo esenciales": no hay anuncios', () => {
  assert.equal(adsDecision({ consent: null, path: '/', ...anon }), 'none')
  assert.equal(adsDecision({ consent: 'essential', path: '/', ...anon }), 'none')
  assert.equal(adsDecision({ consent: 'otra-cosa', path: '/', ...anon }), 'none')
})

test('"Aceptar todo" sin sesión: anuncios personalizados', () => {
  assert.equal(adsDecision({ consent: 'all', path: '/cursos', ...anon }), 'personalized')
})

test('el panel de admin nunca carga anuncios', () => {
  assert.equal(adsDecision({ consent: 'all', path: '/admin', ...anon }), 'none')
  assert.equal(adsDecision({ consent: 'all', path: '/admin/foro', loggedIn: true, ageGroup: 'adulto' }), 'none')
  assert.equal(adsDecision({ consent: 'all', path: '/administrar-algo', ...anon }), 'personalized')
})

test('con sesión: adulto personalizados; adolescente o edad sin saber, no personalizados', () => {
  assert.equal(adsDecision({ consent: 'all', path: '/', loggedIn: true, ageGroup: 'adulto' }), 'personalized')
  assert.equal(adsDecision({ consent: 'all', path: '/', loggedIn: true, ageGroup: 'adolescente' }), 'non-personalized')
  assert.equal(adsDecision({ consent: 'all', path: '/', loggedIn: true, ageGroup: null }), 'non-personalized')
})

console.log(`${passed} pruebas pasaron`)
