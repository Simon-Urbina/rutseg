/**
 * Actividades prácticas: además de la terminal, siete tipos interactivos.
 *
 * Cada actividad guarda:
 *   - config   → lo que ve el estudiante (se envía al navegador).
 *   - solution → lo que se usa para validar (NUNCA sale del backend).
 *
 * Formas por tipo (el editor del admin y las migraciones deben respetarlas):
 *
 *   terminal     config   { output? }   salida simulada que se muestra al acertar
 *                (se valida con expected_action_key y accepted_action_keys)
 *   code_review  config   { language, code, fixes: [{ id, text }], lineLabel?, fixLabel?, wrap? }
 *                solution { line, fix, lineFeedback?, wrongLineFeedback? }
 *                (lineLabel, fixLabel y wrap sirven para revisar un texto, como una carta o un informe)
 *   classify     config   { buckets: [{ id, label }], items: [{ id, text }] }
 *                solution { answers: { [itemId]: bucketId } }
 *   order        config   { steps: [{ id, text }] }            (se barajan al enviarse)
 *                solution { order: [stepId, ...] }
 *   http         config   { host, request: { method, path, headers, body }, methods? }
 *                solution { routes: [{ when, response, success?, feedback? }], fallback }
 *                  when = { method?, path?, pathRegex?, header?: { name, equals?, regex? }, bodyIncludes?, bodyRegex? }
 *   log          config   { columns: [..], rows: [[..]], answerLabel }
 *                solution { answer, accept?: [..], mode?: 'exact' | 'ci' | 'number' }
 *   packets      config   { packets: [{ no, time, src, dst, proto, len, info, layers?: [{ title, fields: [[k, v]] }], payload? }], answerLabel }
 *                solution { answer, accept?: [..], mode? }        (igual que log)
 *   memory       config   { arch?, regions: [{ id, label, size, original? }], max, fill?, marker?, goal? }
 *                solution { offset }   relleno exacto para que el marcador caiga justo en la región objetivo
 */

export const ACTIVITY_TYPES = ['terminal', 'code_review', 'classify', 'order', 'http', 'log', 'packets', 'memory'] as const
export type ActivityType = (typeof ACTIVITY_TYPES)[number]

type Json = Record<string, unknown>

export interface CheckResult {
  isCorrect: boolean
  feedback: string
  /** Datos que el estudiante puede ver aunque falle (p. ej. la respuesta HTTP simulada). */
  details?: Json
}

const isObj = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v)
const str = (v: unknown, max = 4000) => (typeof v === 'string' ? v.slice(0, max) : '')
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])

function idTextList(v: unknown): { id: string; text: string }[] {
  return list(v).filter(isObj).map(x => ({ id: str(x.id, 60), text: str(x.text, 600) })).filter(x => x.id && x.text)
}

// ─── Definición (validada al crear o editar desde el admin) ──────────────────

export function validateActivityDefinition(type: string, config: unknown, solution: unknown): string[] {
  if (!ACTIVITY_TYPES.includes(type as ActivityType)) return [`Tipo de actividad desconocido: ${type}.`]
  if (type === 'terminal') return []
  if (!isObj(config) || !isObj(solution)) return ['La configuración y la solución deben ser objetos JSON.']
  const errors: string[] = []

  if (type === 'code_review') {
    const lines = str(config.code, 20000).split('\n').length
    const fixes = idTextList(config.fixes)
    if (!str(config.code)) errors.push('Falta el código (config.code).')
    if (fixes.length < 2) errors.push('Pon al menos 2 arreglos posibles (config.fixes).')
    const line = Number(solution.line)
    if (!Number.isInteger(line) || line < 1 || line > lines) errors.push(`solution.line debe ser un número de línea entre 1 y ${lines}.`)
    if (!fixes.some(f => f.id === solution.fix)) errors.push('solution.fix debe ser el id de uno de los arreglos.')
  }

  if (type === 'classify') {
    const buckets = list(config.buckets).filter(isObj).map(b => str(b.id))
    const items = idTextList(config.items)
    const answers = isObj(solution.answers) ? solution.answers : {}
    if (buckets.length < 2) errors.push('Pon al menos 2 categorías (config.buckets).')
    if (items.length < 3) errors.push('Pon al menos 3 tarjetas para clasificar (config.items).')
    for (const it of items) if (!buckets.includes(str(answers[it.id]))) errors.push(`Falta la categoría correcta de la tarjeta "${it.id}".`)
  }

  if (type === 'order') {
    const steps = idTextList(config.steps).map(s => s.id)
    const order = list(solution.order).map(x => str(x))
    if (steps.length < 3) errors.push('Pon al menos 3 pasos (config.steps).')
    if (order.length !== steps.length || !steps.every(s => order.includes(s))) errors.push('solution.order debe tener cada paso exactamente una vez.')
  }

  if (type === 'http') {
    if (!isObj(config.request) || !str(config.request.path)) errors.push('Falta la petición inicial (config.request con method y path).')
    const routes = list(solution.routes).filter(isObj)
    if (routes.length === 0) errors.push('Pon al menos una ruta simulada (solution.routes).')
    if (!routes.some(r => r.success === true)) errors.push('Al menos una ruta debe marcar success: true.')
    if (!isObj(solution.fallback)) errors.push('Falta la respuesta por defecto (solution.fallback).')
    for (const r of routes) {
      for (const key of ['pathRegex', 'bodyRegex'] as const) {
        const re = isObj(r.when) ? str(r.when[key]) : ''
        if (re) { try { new RegExp(re) } catch { errors.push(`${key} inválida: ${re}`) } }
      }
    }
  }

  if (type === 'log') {
    if (list(config.columns).length === 0 || list(config.rows).length === 0) errors.push('Faltan las columnas o las filas del log.')
    if (!str(solution.answer)) errors.push('Falta la respuesta correcta (solution.answer).')
  }

  if (type === 'packets') {
    const packets = list(config.packets).filter(isObj)
    if (packets.length < 2) errors.push('Pon al menos 2 paquetes (config.packets).')
    if (packets.some(p => !str(p.proto) || !str(p.src) || !str(p.dst))) errors.push('Cada paquete necesita proto, src y dst.')
    if (!str(solution.answer)) errors.push('Falta la respuesta correcta (solution.answer).')
  }

  if (type === 'memory') {
    const regions = list(config.regions).filter(isObj)
    const total = regions.reduce((n, r) => n + (Number(r.size) || 0), 0)
    const max = Number(config.max)
    const offset = Number(solution.offset)
    if (regions.length < 2 || regions.some(r => !str(r.id) || !(Number(r.size) > 0))) errors.push('Pon al menos 2 regiones con id y tamaño (config.regions).')
    if (!Number.isInteger(max) || max < 1 || max > 512) errors.push('config.max debe ser un entero entre 1 y 512.')
    if (!Number.isInteger(offset) || offset < 0 || offset > max) errors.push('solution.offset debe ser un entero entre 0 y config.max.')
    if (total > 0 && offset + markerLength(config) > total) errors.push('Con ese offset el marcador cae fuera de las regiones definidas.')
  }
  return errors
}

// ─── Lo que se envía al navegador ────────────────────────────────────────────

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Config pública: los pasos de "ordenar" y las tarjetas de "clasificar" van barajados. */
export function publicActivityConfig(type: string, config: unknown): Json {
  if (!isObj(config)) return {}
  if (type === 'order') return { ...config, steps: shuffle(idTextList(config.steps)) }
  if (type === 'classify') return { ...config, items: shuffle(idTextList(config.items)) }
  return config
}

// ─── Validación de un intento ────────────────────────────────────────────────

const norm = (s: string) => s.trim().replace(/\s+/g, ' ')

/**
 * Partes de un comando simple: las opciones (con su valor pegado, si lo tiene) y los argumentos sueltos en orden.
 * `pairLast`: si una opción seguida del último token se queda con él como valor ("-b sesion=ana" al final)
 * o si ese último token es un argumento suelto ("-sV 10.10.10.1").
 */
function commandParts(cmd: string, pairLast: boolean): { tool: string; options: string[]; positional: string[] } {
  const [tool, ...rest] = cmd.split(' ')
  const options: string[] = []
  const positional: string[] = []
  for (let i = 0; i < rest.length; i++) {
    const t = rest[i]
    if (t.startsWith('-')) {
      const next = rest[i + 1]
      const isLast = i + 1 === rest.length - 1
      if (next !== undefined && !next.startsWith('-') && (!isLast || pairLast)) { options.push(`${t} ${next}`); i++ }
      else options.push(t)
    } else positional.push(t)
  }
  return { tool, options: options.sort(), positional }
}

/** El mismo comando con las opciones en otro orden ("nmap 10.10.10.1 -sV" = "nmap -sV 10.10.10.1").
 * Solo para comandos simples: con tuberías, redirecciones o varios comandos el orden sí importa. */
function sameCommandReordered(a: string, b: string): boolean {
  if (/[|<>;&`$]/.test(a) || /[|<>;&`$]/.test(b)) return false
  const key = (p: ReturnType<typeof commandParts>) => JSON.stringify(p)
  for (const pa of [false, true]) for (const pb of [false, true]) {
    if (key(commandParts(a, pa)) === key(commandParts(b, pb))) return true
  }
  return false
}

export function checkTerminal(expected: string, accepted: string[], submitted: string): { isCorrect: boolean; nearMiss: string | null } {
  const sub = norm(submitted)
  const valid = [expected, ...accepted].map(norm)
  if (valid.includes(sub) || valid.some(v => sameCommandReordered(v, sub))) return { isCorrect: true, nearMiss: null }
  const [subCmd, ...subArgs] = sub.split(' ')
  const best = valid.find(v => v.split(' ')[0] === subCmd)
  if (!best) return { isCorrect: false, nearMiss: null }
  // Misma herramienta: decimos qué revisar sin revelar el comando.
  const missing = best.split(' ').slice(1).filter(t => !subArgs.includes(t))
  const extra = subArgs.filter(t => !best.split(' ').includes(t))
  const off = [...missing, ...extra]
  let what = 'los argumentos'
  if (off.some(t => /^https?:\/\/|\//.test(t) || /\.[a-z]{2,4}$/i.test(t))) what = 'la ruta, la URL o el archivo'
  else if (off.length > 0 && off.every(t => t.startsWith('-'))) what = 'las opciones (algún flag sobra o falta)'
  return { isCorrect: false, nearMiss: `Vas bien: \`${subCmd}\` es la herramienta correcta. Revisa ${what}.` }
}

function checkCodeReview(solution: Json, payload: Json): CheckResult {
  const line = Number(payload.line)
  const fix = str(payload.fix, 60)
  const lineOk = line === Number(solution.line)
  const fixOk = fix === solution.fix
  if (lineOk && fixOk) return { isCorrect: true, feedback: '' }
  if (!lineOk) return { isCorrect: false, feedback: str(solution.wrongLineFeedback) || 'Esa línea no es la vulnerable. Busca dónde entra un dato del usuario sin control.', details: { lineOk: false } }
  return {
    isCorrect: false,
    feedback: str(solution.lineFeedback) || 'Encontraste la línea vulnerable, pero ese arreglo no la corrige del todo. Prueba con otro.',
    details: { lineOk: true },
  }
}

function checkClassify(solution: Json, payload: Json): CheckResult {
  const answers = isObj(solution.answers) ? solution.answers : {}
  const given = isObj(payload.answers) ? payload.answers : {}
  const ids = Object.keys(answers)
  const right = ids.filter(id => given[id] === answers[id]).length
  if (right === ids.length) return { isCorrect: true, feedback: '' }
  return { isCorrect: false, feedback: `${right} de ${ids.length} tarjetas están en la categoría correcta.`, details: { right, total: ids.length } }
}

function checkOrder(solution: Json, payload: Json): CheckResult {
  const order = list(solution.order).map(x => str(x))
  const given = list(payload.order).map(x => str(x))
  const right = order.filter((id, i) => given[i] === id).length
  if (right === order.length && given.length === order.length) return { isCorrect: true, feedback: '' }
  return { isCorrect: false, feedback: `${right} de ${order.length} pasos están en su lugar.`, details: { right, total: order.length } }
}

interface HttpReq { method: string; path: string; headers: Record<string, string>; body: string }

function readRequest(payload: Json): HttpReq {
  const headers: Record<string, string> = {}
  if (isObj(payload.headers)) {
    for (const [k, v] of Object.entries(payload.headers).slice(0, 30)) headers[k.toLowerCase().slice(0, 100)] = str(v, 1000)
  }
  return { method: str(payload.method, 10).toUpperCase() || 'GET', path: str(payload.path, 500) || '/', headers, body: str(payload.body, 4000) }
}

function routeMatches(when: Json, req: HttpReq): boolean {
  if (when.method && str(when.method).toUpperCase() !== req.method) return false
  if (when.path && str(when.path) !== req.path) return false
  if (when.pathRegex && !new RegExp(str(when.pathRegex)).test(req.path)) return false
  if (isObj(when.header)) {
    const value = req.headers[str(when.header.name).toLowerCase()]
    if (value === undefined) return false
    if (when.header.equals !== undefined && value !== str(when.header.equals)) return false
    if (when.header.regex && !new RegExp(str(when.header.regex), 'i').test(value)) return false
  }
  if (when.bodyIncludes && !req.body.includes(str(when.bodyIncludes))) return false
  // El cuerpo se compara también decodificado (un formulario manda %27 en vez de ')
  if (when.bodyRegex) {
    let decoded = req.body
    try { decoded = decodeURIComponent(req.body.replace(/\+/g, ' ')) } catch { /* se usa tal cual */ }
    const re = new RegExp(str(when.bodyRegex), 'i')
    if (!re.test(req.body) && !re.test(decoded)) return false
  }
  return true
}

function checkHttp(solution: Json, payload: Json): CheckResult {
  const req = readRequest(payload)
  const route = list(solution.routes).filter(isObj).find(r => routeMatches(isObj(r.when) ? r.when : {}, req))
  const response = (route && isObj(route.response) ? route.response : isObj(solution.fallback) ? solution.fallback : { status: 404, body: 'Not Found' }) as Json
  const success = route?.success === true
  return {
    isCorrect: success,
    feedback: route ? str(route.feedback) : '',
    details: { response: { status: Number(response.status) || 200, headers: isObj(response.headers) ? response.headers : {}, body: str(response.body, 8000) } },
  }
}

function checkLog(solution: Json, payload: Json): CheckResult {
  const mode = str(solution.mode) || 'ci'
  const given = norm(str(payload.answer, 200))
  const valid = [str(solution.answer), ...list(solution.accept).map(x => str(x))].map(norm)
  const same = (a: string, b: string) =>
    mode === 'number' ? Number(a.replace(',', '.')) === Number(b.replace(',', '.')) && a !== '' :
    mode === 'exact' ? a === b : a.toLowerCase() === b.toLowerCase()
  if (valid.some(v => same(given, v))) return { isCorrect: true, feedback: '' }
  return { isCorrect: false, feedback: 'Esa no es la respuesta. Usa los filtros y la agrupación para revisar el log otra vez.' }
}

const markerLength = (config: Json) => Math.max(1, str(config.marker, 16).length || 4)

/**
 * Visualizador de memoria: el estudiante elige cuántos bytes de relleno escribe
 * antes del marcador. Acierta si el marcador cae justo sobre la región objetivo.
 */
function checkMemory(solution: Json, payload: Json): CheckResult {
  const offset = Number(solution.offset)
  const given = Number(payload.padding)
  if (!Number.isInteger(given) || given < 0) return { isCorrect: false, feedback: 'Mueve el deslizador para elegir cuántos bytes de relleno envías.' }
  if (given === offset) return { isCorrect: true, feedback: '', details: { padding: given } }
  return {
    isCorrect: false,
    feedback: given < offset
      ? 'El marcador todavía no llega completo a la dirección de retorno: falta relleno.'
      : 'Te pasaste: parte del relleno ya pisó la dirección de retorno antes que el marcador.',
    details: { padding: given, direction: given < offset ? 'short' : 'long' },
  }
}

export function checkInteractive(type: ActivityType, solution: unknown, payload: Json): CheckResult {
  const sol = isObj(solution) ? solution : {}
  switch (type) {
    case 'code_review': return checkCodeReview(sol, payload)
    case 'classify': return checkClassify(sol, payload)
    case 'order': return checkOrder(sol, payload)
    case 'http': return checkHttp(sol, payload)
    case 'log': return checkLog(sol, payload)
    case 'packets': {
      const r = checkLog(sol, payload)
      return r.isCorrect ? r : { ...r, feedback: 'Esa no es la respuesta. Filtra la captura (por ejemplo, http o arp) y abre los paquetes para ver su detalle.' }
    }
    case 'memory': return checkMemory(sol, payload)
    default: return { isCorrect: false, feedback: 'Tipo de actividad no soportado.' }
  }
}
