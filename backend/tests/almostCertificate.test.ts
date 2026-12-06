/**
 * Correo "te falta 1 lab para el certificado" (§10, 2026-12-05): contenido sin enviar nada.
 * Ejecutar desde backend/:  bun run tests/almostCertificate.test.ts
 */
import assert from 'node:assert/strict'
import { almostCertificateEmail } from '../src/services/GrowthService.ts'

let passed = 0
const test = (name: string, fn: () => void) => { fn(); passed++; console.log('ok', name) }
const base = {
  username: 'ana', courseTitle: 'OWASP A03: Inyección', labCount: 8, labTitle: 'SQL injection en un login',
  labPath: '/courses/owasp-a03/m1/sqli-1', currentStreak: 0, activeToday: false,
}

test('dice cuántos lleva, cuál falta y lleva directo a ese lab', () => {
  const e = almostCertificateEmail(base, 'https://rutseg.vercel.app')
  assert.equal(e.subject, 'Te falta 1 lab para tu certificado de OWASP A03: Inyección')
  assert.match(e.paragraphs[0], /7 de los 8 laboratorios/)
  assert.match(e.paragraphs[1], /SQL injection en un login/)
  assert.equal(e.cta.href, 'https://rutseg.vercel.app/courses/owasp-a03/m1/sqli-1')
  assert.equal(e.paragraphs.length, 2)
})

test('si la racha está en peligro, el mismo correo la menciona', () => {
  const e = almostCertificateEmail({ ...base, currentStreak: 5 }, 'https://x')
  assert.match(e.paragraphs[2], /racha de <strong>5 días<\/strong>/)
  assert.equal(almostCertificateEmail({ ...base, currentStreak: 5, activeToday: true }, 'https://x').paragraphs.length, 2)
})

test('escapa el nombre, el curso y el lab', () => {
  const e = almostCertificateEmail({ ...base, username: '<b>x</b>', labTitle: 'A & B' }, 'https://x')
  assert.ok(!e.paragraphs[0].includes('<b>x</b>'))
  assert.match(e.paragraphs[1], /A &amp; B/)
  assert.match(e.cta.label, /A &amp; B/)
})

console.log(`${passed} pruebas pasaron`)
