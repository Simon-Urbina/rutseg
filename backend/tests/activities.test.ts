/**
 * Pruebas de las actividades (sin base de datos).
 * Ejecutar desde backend/:  bun run tests/activities.test.ts
 */
import assert from 'node:assert/strict'
import { checkTerminal, checkInteractive, validateActivityDefinition, publicActivityConfig } from '../src/utils/activities.ts'

let passed = 0
const test = (name: string, fn: () => void) => { fn(); passed++; console.log('ok', name) }

test('terminal: exacto, espacios de más y variantes aceptadas', () => {
  const exp = 'grep "LOGIN_FAILED" auth.log | wc -l'
  assert.equal(checkTerminal(exp, [], 'grep  "LOGIN_FAILED"  auth.log | wc -l').isCorrect, true)
  assert.equal(checkTerminal(exp, ['grep -c LOGIN_FAILED auth.log'], 'grep -c LOGIN_FAILED auth.log').isCorrect, true)
})

test('terminal: pista de "casi" sin revelar el comando', () => {
  const r = checkTerminal('curl -b sesion=ana https://campus.rutseg.lab/api/admin/usuarios', [], 'curl -b sesion=ana https://campus.rutseg.lab/api/usuarios')
  assert.equal(r.isCorrect, false)
  assert.match(r.nearMiss ?? '', /ruta, la URL/)
  assert.doesNotMatch(r.nearMiss ?? '', /admin/)
  assert.equal(checkTerminal('nmap -sV 10.10.10.1', [], 'ls').nearMiss, null)
  assert.match(checkTerminal('nmap -sV 10.10.10.1', [], 'nmap -sS 10.10.10.1').nearMiss ?? '', /opciones/)
})

test('terminal: las opciones en otro orden también valen (prueba en producción del 2026-12-05)', () => {
  assert.equal(checkTerminal('nmap -sV 10.10.10.1', [], 'nmap 10.10.10.1 -sV').isCorrect, true)
  assert.equal(checkTerminal('curl -b sesion=ana https://campus.rutseg.lab/api/admin/usuarios', [], 'curl https://campus.rutseg.lab/api/admin/usuarios -b sesion=ana').isCorrect, true)
  assert.equal(checkTerminal('nmap -p 22,80 -sV 10.10.10.1', [], 'nmap -sV -p 22,80 10.10.10.1').isCorrect, true)
  // El valor de una opción no se puede separar de ella
  assert.equal(checkTerminal('nmap -p 22 10.10.10.1', [], 'nmap -p 10.10.10.1 22').isCorrect, false)
  // En tuberías y redirecciones el orden sí importa
  assert.equal(checkTerminal('grep -c FAIL auth.log | wc -l', [], 'wc -l | grep -c FAIL auth.log').isCorrect, false)
  assert.equal(checkTerminal('grep LOGIN_FAILED auth.log', [], 'grep auth.log LOGIN_FAILED').isCorrect, false)
})

test('code_review', () => {
  const sol = { line: 3, fix: 'b' }
  assert.equal(checkInteractive('code_review', sol, { line: 3, fix: 'b' }).isCorrect, true)
  assert.equal(checkInteractive('code_review', sol, { line: 2, fix: 'b' }).details?.lineOk, false)
  assert.equal(checkInteractive('code_review', sol, { line: 3, fix: 'a' }).details?.lineOk, true)
})

test('code_review con mensajes propios para revisar un texto', () => {
  const sol = { line: 2, fix: 'b', lineFeedback: 'Línea bien, arreglo no.', wrongLineFeedback: 'Esa línea está bien.' }
  assert.equal(checkInteractive('code_review', sol, { line: 1, fix: 'b' }).feedback, 'Esa línea está bien.')
  assert.equal(checkInteractive('code_review', sol, { line: 2, fix: 'a' }).feedback, 'Línea bien, arreglo no.')
  // Sin mensaje propio, se mantiene el de siempre
  assert.match(checkInteractive('code_review', { line: 2, fix: 'b' }, { line: 1, fix: 'b' }).feedback, /no es la vulnerable/)
})

test('classify y order cuentan aciertos', () => {
  const c = checkInteractive('classify', { answers: { a: 'x', b: 'y', c: 'x' } }, { answers: { a: 'x', b: 'x', c: 'x' } })
  assert.equal(c.isCorrect, false); assert.equal(c.details?.right, 2)
  assert.equal(checkInteractive('order', { order: ['1', '2', '3'] }, { order: ['1', '2', '3'] }).isCorrect, true)
  assert.equal(checkInteractive('order', { order: ['1', '2', '3'] }, { order: ['2', '1', '3'] }).details?.right, 1)
})

test('http: responde la ruta simulada y marca el éxito', () => {
  const sol = {
    routes: [
      { when: { method: 'GET', path: '/api/facturas/1001' }, response: { status: 200, body: 'tu factura' } },
      { when: { method: 'GET', pathRegex: '^/api/facturas/10(0[2-9]|[1-9]\\d)$' }, response: { status: 200, body: 'factura de otra persona' }, success: true },
    ],
    fallback: { status: 404, body: 'No existe' },
  }
  const own = checkInteractive('http', sol, { method: 'get', path: '/api/facturas/1001' })
  assert.equal(own.isCorrect, false); assert.equal((own.details?.response as any).body, 'tu factura')
  assert.equal(checkInteractive('http', sol, { method: 'GET', path: '/api/facturas/1002' }).isCorrect, true)
  assert.equal((checkInteractive('http', sol, { method: 'GET', path: '/x' }).details?.response as any).status, 404)
  const hdr = { routes: [{ when: { header: { name: 'X-Forwarded-For', regex: '^127\\.0\\.0\\.1$' } }, response: { status: 200, body: 'ok' }, success: true }], fallback: { status: 403, body: 'no' } }
  assert.equal(checkInteractive('http', hdr, { method: 'GET', path: '/', headers: { 'x-forwarded-for': '127.0.0.1' } }).isCorrect, true)
})

test('http: bodyRegex con el cuerpo codificado como formulario', () => {
  const sol = { routes: [{ when: { method: 'POST', path: '/login', bodyRegex: "'\\s*(or\\s|--|#)" }, response: { status: 200, body: 'Bienvenido' }, success: true }], fallback: { status: 401, body: 'No' } }
  assert.equal(checkInteractive('http', sol, { method: 'POST', path: '/login', body: "usuario=admin'--&clave=x" }).isCorrect, true)
  assert.equal(checkInteractive('http', sol, { method: 'POST', path: '/login', body: 'usuario=admin%27+OR+1%3D1&clave=x' }).isCorrect, true)
  assert.equal(checkInteractive('http', sol, { method: 'POST', path: '/login', body: 'usuario=admin&clave=1234' }).isCorrect, false)
})

test('log: número y texto sin importar mayúsculas', () => {
  assert.equal(checkInteractive('log', { answer: '14', mode: 'number' }, { answer: ' 14 ' }).isCorrect, true)
  assert.equal(checkInteractive('log', { answer: '203.0.113.7', accept: [] }, { answer: '203.0.113.7' }).isCorrect, true)
  assert.equal(checkInteractive('log', { answer: '14', mode: 'number' }, { answer: '' }).isCorrect, false)
})

test('definición: detecta errores y baraja lo público', () => {
  assert.deepEqual(validateActivityDefinition('terminal', {}, {}), [])
  assert.ok(validateActivityDefinition('order', { steps: [{ id: 'a', text: 'A' }] }, { order: ['a'] }).length > 0)
  assert.ok(validateActivityDefinition('code_review', { code: 'a\nb', fixes: [{ id: 'x', text: 'X' }, { id: 'y', text: 'Y' }] }, { line: 9, fix: 'x' }).length > 0)
  assert.deepEqual(validateActivityDefinition('classify', { buckets: [{ id: 'x' }, { id: 'y' }], items: [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }, { id: 'c', text: 'C' }] }, { answers: { a: 'x', b: 'y', c: 'x' } }), [])
  const pub = publicActivityConfig('order', { steps: [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }] }) as any
  assert.equal(pub.steps.length, 2)
})

test('packets: responde con lo que se encontró en la captura', () => {
  const sol = { answer: 'S3cr3t0!', mode: 'exact' }
  assert.equal(checkInteractive('packets', sol, { answer: ' S3cr3t0! ' }).isCorrect, true)
  assert.equal(checkInteractive('packets', sol, { answer: 's3cr3t0!' }).isCorrect, false)
  assert.equal(validateActivityDefinition('packets', { packets: [{ proto: 'TCP', src: 'a', dst: 'b' }] }, {}).length, 2)
})

test('memory: acierta solo con el relleno exacto', () => {
  const config = { regions: [{ id: 'buf', size: 64 }, { id: 'ebp', size: 4 }, { id: 'eip', size: 4 }], max: 80, marker: 'BBBB' }
  const sol = { offset: 68 }
  assert.deepEqual(validateActivityDefinition('memory', config, sol), [])
  assert.equal(validateActivityDefinition('memory', config, { offset: 70 }).length, 1)
  assert.equal(checkInteractive('memory', sol, { padding: 68 }).isCorrect, true)
  assert.equal(checkInteractive('memory', sol, { padding: 64 }).details?.direction, 'short')
  assert.equal(checkInteractive('memory', sol, { padding: 72 }).details?.direction, 'long')
})

console.log(`${passed} pruebas pasaron`)
