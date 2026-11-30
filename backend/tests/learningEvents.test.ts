/**
 * Pruebas de la validación de eventos que manda el navegador (§6).
 * Ejecutar desde backend/:  node --experimental-strip-types tests/learningEvents.test.ts
 */
import assert from 'node:assert/strict'
import { parseEventBatch, MAX_BATCH } from '../src/utils/learningEvents.ts'

let passed = 0
const test = (name: string, fn: () => void) => { fn(); passed++; console.log('ok', name) }

const LAB = '11111111-2222-4333-8444-555555555555'
const ACT = '66666666-7777-4888-9999-aaaaaaaaaaaa'

test('acepta los tres tipos válidos', () => {
  const r = parseEventBatch({ events: [
    { type: 'lab_time', laboratoryId: LAB, seconds: 120 },
    { type: 'terminal_opened', activityId: ACT },
    { type: 'uchi_question', page: 'lab', laboratoryId: LAB },
  ] })
  assert.equal(r.events.length, 3)
  assert.equal(r.dropped, 0)
})

test('un lote de 25 se corta en 20', () => {
  const events = Array.from({ length: 25 }, () => ({ type: 'terminal_opened', activityId: ACT }))
  const r = parseEventBatch({ events })
  assert.equal(MAX_BATCH, 20)
  assert.equal(r.events.length, 20)
  assert.equal(r.dropped, 5)
})

test('descarta tipos desconocidos y hint_shown (lo registra el servidor)', () => {
  const r = parseEventBatch({ events: [{ type: 'course_enrolled', laboratoryId: LAB }, { type: 'hint_shown', activityId: ACT }, { type: 'x' }] })
  assert.equal(r.events.length, 0)
  assert.equal(r.dropped, 3)
})

test('lab_time: segundos fuera de rango o no numéricos se descartan; 3600 se acepta', () => {
  const mk = (seconds: unknown) => ({ type: 'lab_time', laboratoryId: LAB, seconds })
  const r = parseEventBatch({ events: [mk(-5), mk(0), mk(3601), mk('abc'), mk(3600), mk(12.7)] })
  assert.deepEqual(r.events.map(e => (e as { seconds: number }).seconds), [3600, 12])
  assert.equal(r.dropped, 4)
})

test('uuid inválido se descarta', () => {
  const r = parseEventBatch({ events: [{ type: 'lab_time', laboratoryId: 'no-es-uuid', seconds: 10 }, { type: 'terminal_opened', activityId: '123' }] })
  assert.equal(r.events.length, 0)
})

test('uchi_question nunca guarda texto y recorta la página', () => {
  const r = parseEventBatch({ events: [{ type: 'uchi_question', page: 'x'.repeat(100), text: 'mi pregunta secreta', message: 'hola' }] })
  assert.equal(r.events.length, 1)
  const e = r.events[0] as Record<string, unknown>
  assert.equal(JSON.stringify(e).includes('secreta'), false)
  assert.deepEqual(Object.keys(e).sort(), ['page', 'type'])
  assert.equal((e.page as string).length, 60)
})

test('cuerpo raro no rompe', () => {
  for (const body of [null, undefined, 'hola', 42, { events: 'no' }, { events: [null, 3, 'x'] }]) {
    const r = parseEventBatch(body)
    assert.equal(r.events.length, 0)
  }
})

console.log(`${passed} pruebas pasaron`)
