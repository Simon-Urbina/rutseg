/**
 * Pruebas de los arreglos de seguridad del 2026-12-05: IP real detrás de Railway y límite de tamaño del cuerpo.
 * Ejecutar desde backend/:  bun run tests/security.test.ts
 */
import assert from 'node:assert/strict'
import { Hono } from 'hono'
import { clientIpFrom } from '../src/middleware/rateLimit.ts'
import { apiBodyLimit, bodyLimitFor, MAX_API_BODY, MAX_AVATAR_BODY, MAX_FORUM_POST_BODY } from '../src/middleware/bodyLimits.ts'

let passed = 0
const test = async (name: string, fn: () => void | Promise<void>) => { await fn(); passed++; console.log('ok', name) }

await test('la IP sale de X-Real-IP (Railway la sobrescribe) aunque el cliente mande X-Forwarded-For', () => {
  const h = (n: string) => ({ 'x-real-ip': '181.50.1.2', 'x-forwarded-for': '10.0.0.7, 181.50.1.2' } as Record<string, string>)[n]
  assert.equal(clientIpFrom(h, () => '100.64.0.9'), '181.50.1.2')
})

await test('sin X-Real-IP usa el primer valor de X-Forwarded-For y, si no hay, el socket', () => {
  assert.equal(clientIpFrom(n => (n === 'x-forwarded-for' ? '181.50.1.2, 100.64.0.1' : undefined), () => 'x'), '181.50.1.2')
  assert.equal(clientIpFrom(() => undefined, () => '127.0.0.1'), '127.0.0.1')
})

await test('cada ruta tiene su límite', () => {
  assert.equal(bodyLimitFor('POST', '/api/auth/login'), MAX_API_BODY)
  assert.equal(bodyLimitFor('POST', '/api/users/me/avatar'), MAX_AVATAR_BODY)
  assert.equal(bodyLimitFor('POST', '/api/forum'), MAX_FORUM_POST_BODY)
  assert.equal(bodyLimitFor('POST', '/api/forum/abc-123/replies'), MAX_FORUM_POST_BODY)
  assert.equal(bodyLimitFor('POST', '/api/forum/abc-123/report'), MAX_API_BODY)
  assert.equal(bodyLimitFor('GET', '/api/courses'), null)
})

await test('un login de 4 MB se rechaza con 413 antes de llegar a la ruta', async () => {
  const app = new Hono()
  let reached = false
  app.use('/api/*', apiBodyLimit)
  app.post('/api/auth/login', async c => { reached = true; await c.req.json(); return c.json({ ok: true }) })
  const big = JSON.stringify({ email: 'x@example.invalid', password: 'x', pad: 'a'.repeat(4 * 1024 * 1024) })
  const res = await app.request('/api/auth/login', { method: 'POST', body: big, headers: { 'Content-Type': 'application/json', 'Content-Length': String(big.length) } })
  assert.equal(res.status, 413)
  assert.equal(reached, false)
  const small = await app.request('/api/auth/login', { method: 'POST', body: '{"email":"a@b.co"}', headers: { 'Content-Type': 'application/json' } })
  assert.equal(small.status, 200)
})

console.log(`${passed} pruebas pasaron`)
