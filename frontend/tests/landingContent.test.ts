/**
 * Pruebas de los datos de la landing (La Ruta, ligas, logros y cifras del hero).
 * Ejecutar desde frontend/:  node --experimental-strip-types tests/landingContent.test.ts
 */
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { ROUTE, ROUTE_COURSES, LEAGUES, ACHIEVEMENTS, BADGE_COUNT, miniBadge } from '../src/pages/landing/content.ts'
import { heroStats } from '../src/pages/landing/heroStats.ts'
import { LEAGUE_EMBLEMS } from '../src/lib/leagues.ts'

let passed = 0
const test = (name: string, fn: () => void) => { fn(); passed++; console.log('ok', name) }
const publicDir = new URL('../public/', import.meta.url)

test('la ruta tiene los 14 cursos, sin repetir, y cada uno tiene su página en /aprende', () => {
  assert.equal(ROUTE_COURSES.length, 14)
  assert.equal(new Set(ROUTE_COURSES.map(c => c.slug)).size, 14)
  for (const c of ROUTE_COURSES) assert.ok(existsSync(new URL(`aprende/${c.slug}/index.html`, publicDir)), c.slug)
})

test('la ruta va de la base a la cima en tres tramos', () => {
  assert.deepEqual(ROUTE.map(g => g.id), ['base', 'owasp', 'cima'])
  assert.deepEqual(ROUTE[1].courses.map(c => c.short), ['A01', 'A02', 'A03', 'A04', 'A05', 'A06', 'A07', 'A08', 'A09', 'A10'])
  assert.equal(ROUTE[2].courses[0].slug, 'pentesting-avanzado')
})

test('las 9 ligas van del mar al nevado con el emblema de cada una', () => {
  assert.equal(LEAGUES.length, 9)
  assert.equal(LEAGUES[0].place, 'Mar')
  assert.equal(LEAGUES[8].place, 'Nevado')
  LEAGUES.forEach((l, i) => assert.equal(l.emblem, LEAGUE_EMBLEMS[i + 1]))
})

test('los logros más las ligas son todas las insignias, y las que tienen ilustración tienen miniatura', () => {
  assert.equal(ACHIEVEMENTS.length, 12)
  assert.equal(BADGE_COUNT, 21)
  for (const slug of [...ACHIEVEMENTS.map(a => a.slug), ...LEAGUES.map(l => l.emblem)]) {
    const src = miniBadge(slug)
    assert.ok(existsSync(new URL(src.slice(1), publicDir)), src)
  }
  assert.equal(miniBadge('mono-nocturno'), '/insignias/pendiente.svg')
})

test('las cifras del hero usan las del servidor cuando llegan', () => {
  const s = heroStats({ courseCount: 15, labCount: 120 })
  assert.deepEqual(s.map(x => x.value), ['15', '120', '9', '21'])
  assert.deepEqual(s.map(x => x.label), ['cursos', 'laboratorios', 'ligas semanales', 'insignias'])
})

test('sin servidor, las cifras salen de la ruta y nunca quedan en guion', () => {
  const labs = ROUTE_COURSES.reduce((n, c) => n + c.labs, 0)
  assert.deepEqual(heroStats(null).map(x => x.value), ['14', String(labs), '9', '21'])
  assert.deepEqual(heroStats({ courseCount: 0, labCount: 0 }).map(x => x.value), ['14', String(labs), '9', '21'])
})

test('un número es singular cuando vale 1', () => {
  assert.deepEqual(heroStats({ courseCount: 1, labCount: 1 }).slice(0, 2).map(x => x.label), ['curso', 'laboratorio'])
})

console.log(`\n${passed} pruebas pasaron`)
