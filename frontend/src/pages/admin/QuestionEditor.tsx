import { useState } from 'react'
import { adminApi, type AdminQuestion, type AdminOption } from '../../lib/adminApi'
import { AdminInput, AdminTextarea, AdminSelect, ErrorBanner } from './AdminFormControls'
import { IconPlus, IconTrash } from './AdminIcons'
import ConfirmDeleteModal from './ConfirmDeleteModal'

interface Props {
  order: number
  labId: string
  question: AdminQuestion | null
  isDark?: boolean
  onSaved: (q: AdminQuestion) => void
  onDeleted: () => void
  /** Mensaje corto después de guardar (lo leen los lectores de pantalla). */
  onStatus?: (message: string) => void
}

type QuestionType = 'multiple_choice' | 'activity_response'
const TYPE_LABEL: Record<QuestionType, string> = { multiple_choice: 'Opción múltiple', activity_response: 'Actividad práctica' }

function Kicker({ children }: { children: React.ReactNode }) {
  return <p className="m-0 text-[0.85rem] font-semibold" style={{ color: 'var(--adm-cyan)' }}>{children}</p>
}

/** Una casilla del quiz: vacía, eligiendo el tipo, nueva, cerrada o abierta para editar. */
export default function QuestionEditor({ order, labId, question, onSaved, onDeleted, onStatus }: Props) {
  const [collapsed, setCollapsed] = useState(!!question)
  const [pickingType, setPickingType] = useState(false)
  const [draftType, setDraftType] = useState<QuestionType | null>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const status = onStatus ?? (() => {})

  if (!question && !pickingType) {
    return (
      <button type="button" onClick={() => setPickingType(true)} className="adm-slot">
        <IconPlus size={13} />
        Agregar la pregunta {order}
      </button>
    )
  }

  if (!question && pickingType && !draftType) {
    return (
      <div className="py-4 px-5 border-l-[3px] border-[var(--adm-cyan)] space-y-3">
        <p className="m-0 font-semibold" style={{ color: 'var(--adm-text)' }}>Pregunta {order}: ¿de qué tipo?</p>
        <div className="flex gap-3 flex-wrap">
          <button type="button" onClick={() => setDraftType('multiple_choice')} className="adm-btn-line">Opción múltiple</button>
          <button type="button" onClick={() => setDraftType('activity_response')} className="adm-btn-line">Actividad práctica</button>
          <button type="button" onClick={() => setPickingType(false)} className="adm-text-btn">Cancelar</button>
        </div>
      </div>
    )
  }

  if (!question && draftType) {
    return (
      <NewQuestionForm
        labId={labId}
        order={order}
        questionType={draftType}
        onCreated={q => { onSaved(q); setPickingType(false); setDraftType(null); status(`Pregunta ${order} creada.`) }}
        onCancel={() => { setDraftType(null); setPickingType(false) }}
      />
    )
  }

  if (question && collapsed) {
    const incomplete = question.questionType === 'multiple_choice' ? question.options.length < 2 || !question.options.some(o => o.isCorrect) : !question.activity
    return (
      <div className="adm-card flex items-center justify-between gap-4 px-5 py-4">
        <div className="min-w-0">
          <Kicker>Pregunta {order} · {TYPE_LABEL[question.questionType as QuestionType]}{incomplete ? ' · incompleta' : ''}</Kicker>
          <p className="m-0 mt-0.5 [overflow-wrap:anywhere]" style={{ color: 'var(--adm-text)' }}>{question.questionText}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button type="button" onClick={() => setCollapsed(false)} className="adm-btn-line" aria-label={`Editar la pregunta ${order}`}>Editar</button>
          <button type="button" onClick={() => setDeleteOpen(true)} className="adm-icon-btn" data-tone="bad" aria-label={`Borrar la pregunta ${order}`}>
            <IconTrash size={13} />
          </button>
        </div>
        <ConfirmDeleteModal
          open={deleteOpen}
          title={`la pregunta ${order}`}
          warningDetail="Se borran sus opciones o su actividad, y las respuestas guardadas."
          onCancel={() => setDeleteOpen(false)}
          onConfirm={async () => { await adminApi.deleteQuestion(question.id); setDeleteOpen(false); onDeleted() }}
        />
      </div>
    )
  }

  return (
    <ExistingQuestionEditor question={question!} order={order} onSaved={onSaved} onStatus={status} onCollapse={() => setCollapsed(true)} />
  )
}

function NewQuestionForm({
  labId, order, questionType, onCreated, onCancel,
}: { labId: string; order: number; questionType: QuestionType; onCreated: (q: AdminQuestion) => void; onCancel: () => void }) {
  const [questionText, setQuestionText] = useState('')
  const [explanation, setExplanation] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(''); setLoading(true)
    try {
      const question = await adminApi.createQuestion(labId, { questionOrder: order, questionType, questionText, explanation: explanation || undefined })
      onCreated({ ...question, options: [], activity: null })
    } catch (err) { setError((err as Error).message) } finally { setLoading(false) }
  }

  return (
    <form onSubmit={handleSubmit} className="adm-card p-5 space-y-4" aria-label={`Nueva pregunta ${order}`}>
      <Kicker>Pregunta {order} · {TYPE_LABEL[questionType]}</Kicker>
      <AdminInput label="Texto de la pregunta" value={questionText} onChange={setQuestionText} />
      <AdminTextarea label="Explicación" hint="Se muestra después de responder." value={explanation} onChange={setExplanation} rows={2} />
      {error && <ErrorBanner message={error} />}
      <div className="flex items-center gap-4">
        <button type="submit" disabled={loading || !questionText.trim()} className="adm-button">{loading ? 'Creando…' : 'Crear pregunta'}</button>
        <button type="button" onClick={onCancel} className="adm-text-btn">Cancelar</button>
      </div>
    </form>
  )
}

function ExistingQuestionEditor({
  question, order, onSaved, onStatus, onCollapse,
}: { question: AdminQuestion; order: number; onSaved: (q: AdminQuestion) => void; onStatus: (m: string) => void; onCollapse: () => void }) {
  const [questionText, setQuestionText] = useState(question.questionText)
  const [explanation, setExplanation] = useState(question.explanation ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleSaveText = async () => {
    setSaving(true); setError('')
    try {
      const updated = await adminApi.updateQuestion(question.id, { questionText, explanation })
      onSaved({ ...question, ...updated, options: question.options, activity: question.activity })
      onStatus(`Pregunta ${order} guardada.`)
    } catch (err) { setError((err as Error).message) } finally { setSaving(false) }
  }

  return (
    <div className="adm-card p-5 space-y-4" role="group" aria-label={`Pregunta ${order}`}>
      <div className="flex items-center justify-between gap-3">
        <Kicker>Pregunta {order} · {TYPE_LABEL[question.questionType as QuestionType]}</Kicker>
        <button type="button" onClick={onCollapse} className="adm-text-btn">Cerrar</button>
      </div>
      <AdminInput label="Texto de la pregunta" value={questionText} onChange={setQuestionText} />
      <AdminTextarea label="Explicación" hint="Se muestra después de responder." value={explanation} onChange={setExplanation} rows={2} />
      {error && <ErrorBanner message={error} />}
      <button type="button" onClick={handleSaveText} disabled={saving} className="adm-btn-line">{saving ? 'Guardando…' : 'Guardar texto'}</button>

      <div className="pt-4 border-t border-[var(--adm-line)]">
        {question.questionType === 'multiple_choice' ? (
          <OptionsEditor question={question} onChanged={opts => onSaved({ ...question, options: opts })} />
        ) : (
          <ActivityEditor question={question} onStatus={onStatus} onChanged={activity => onSaved({ ...question, activity })} />
        )}
      </div>
    </div>
  )
}

/** Avisa si la opción correcta se puede adivinar por ser mucho más larga que las demás. */
function lengthWarning(options: AdminOption[]): string | null {
  const right = options.find(o => o.isCorrect)
  const wrong = options.filter(o => !o.isCorrect)
  if (!right || wrong.length === 0) return null
  const longestWrong = Math.max(...wrong.map(o => o.optionText.trim().length))
  const avgWrong = wrong.reduce((n, o) => n + o.optionText.trim().length, 0) / wrong.length
  const len = right.optionText.trim().length
  if (len > longestWrong && len > avgWrong * 1.3)
    return `La opción correcta es la más larga (${len} caracteres contra ${Math.round(avgWrong)} de promedio). Los estudiantes pueden adivinarla: alarga las incorrectas o acorta la correcta.`
  return null
}

function OptionsEditor({ question, onChanged }: { question: AdminQuestion; onChanged: (options: AdminOption[]) => void }) {
  const [error, setError] = useState('')

  const handleAdd = async () => {
    setError('')
    try {
      const option = await adminApi.createOption(question.id, {
        optionOrder: question.options.length + 1, optionText: 'Nueva opción', isCorrect: question.options.length === 0,
      })
      onChanged([...question.options, option])
    } catch (err) { setError((err as Error).message) }
  }

  const handleTextChange = (id: string, text: string) => {
    onChanged(question.options.map(o => o.id === id ? { ...o, optionText: text } : o))
  }

  const handleTextBlur = async (option: AdminOption) => {
    try { await adminApi.updateOption(question.id, option.id, { optionText: option.optionText }) }
    catch (err) { setError((err as Error).message) }
  }

  const handleMarkCorrect = async (id: string) => {
    setError('')
    try {
      await adminApi.updateOption(question.id, id, { isCorrect: true })
      onChanged(question.options.map(o => ({ ...o, isCorrect: o.id === id })))
    } catch (err) { setError((err as Error).message) }
  }

  const handleDelete = async (id: string) => {
    setError('')
    try {
      await adminApi.deleteOption(question.id, id)
      onChanged(question.options.filter(o => o.id !== id))
    } catch (err) { setError((err as Error).message) }
  }

  const warning = lengthWarning(question.options)
  return (
    <fieldset className="border-0 p-0 m-0 space-y-3">
      <legend className="font-semibold mb-1" style={{ color: 'var(--adm-text)' }}>Opciones</legend>
      <p className="m-0 text-[0.85rem]" style={{ color: 'var(--adm-muted)' }}>Marca con el círculo la correcta. Los cambios del texto se guardan al salir del campo.</p>
      {error && <ErrorBanner message={error} />}
      {question.options.map((option, i) => (
        <div key={option.id} className="flex items-center gap-3">
          <button type="button" onClick={() => handleMarkCorrect(option.id)} className="adm-correct" aria-pressed={option.isCorrect}
            aria-label={`La opción ${i + 1} es la correcta`}>
            {option.isCorrect && <span aria-hidden="true">✓</span>}
          </button>
          <input value={option.optionText} onChange={e => handleTextChange(option.id, e.target.value)} onBlur={() => handleTextBlur(option)}
            aria-label={`Texto de la opción ${i + 1}${option.isCorrect ? ' (correcta)' : ''}`} className="adm-input !mt-0 flex-1 min-w-0" />
          <button type="button" onClick={() => handleDelete(option.id)} disabled={question.options.length <= 2} className="adm-icon-btn" data-tone="bad"
            aria-label={`Borrar la opción ${i + 1}`} title={question.options.length <= 2 ? 'Una pregunta necesita al menos 2 opciones' : undefined}>
            <IconTrash size={13} />
          </button>
        </div>
      ))}
      {warning && <p className="adm-note m-0 text-[0.9rem]" data-severity="ojo" style={{ color: 'var(--adm-text)' }}>{warning}</p>}
      <button type="button" onClick={handleAdd} className="adm-text-btn inline-flex items-center gap-2 no-underline">
        <IconPlus size={12} /> Agregar opción
      </button>
    </fieldset>
  )
}

/** Plantillas de configuración por tipo (el admin las ajusta). */
const ACTIVITY_TEMPLATES: Record<string, { config: unknown; solution: unknown }> = {
  code_review: {
    config: { language: 'javascript', code: "const id = req.query.id\nconst sql = 'SELECT * FROM users WHERE id = ' + id\ndb.query(sql)", fixes: [{ id: 'a', text: 'Usar una consulta parametrizada' }, { id: 'b', text: 'Quitar las comillas del id' }] },
    solution: { line: 2, fix: 'a' },
  },
  classify: {
    config: { buckets: [{ id: 'si', label: 'Se registra' }, { id: 'no', label: 'Nunca se registra' }], items: [{ id: 'i1', text: 'Intento de login fallido' }, { id: 'i2', text: 'Contraseña del usuario' }, { id: 'i3', text: 'Cambio de rol de un usuario' }] },
    solution: { answers: { i1: 'si', i2: 'no', i3: 'si' } },
  },
  order: {
    config: { steps: [{ id: 's1', text: 'ClientHello' }, { id: 's2', text: 'ServerHello y certificado' }, { id: 's3', text: 'Intercambio de claves' }, { id: 's4', text: 'Finished' }] },
    solution: { order: ['s1', 's2', 's3', 's4'] },
  },
  http: {
    config: { host: 'https://campus.rutseg.lab', request: { method: 'GET', path: '/api/facturas/1001', headers: { Cookie: 'sesion=ana' }, body: '' } },
    solution: { routes: [{ when: { method: 'GET', path: '/api/facturas/1001' }, response: { status: 200, body: '{"id":1001,"dueña":"ana"}' } }, { when: { method: 'GET', pathRegex: '^/api/facturas/\\d+$' }, response: { status: 200, body: '{"id":1002,"dueño":"luis"}' }, success: true, feedback: 'El servidor no verifica de quién es la factura: es un IDOR.' }], fallback: { status: 404, body: 'Not Found' } },
  },
  log: {
    config: { columns: ['hora', 'ip', 'evento'], rows: [['10:00:01', '203.0.113.7', 'LOGIN_FAILED'], ['10:00:02', '203.0.113.7', 'LOGIN_FAILED'], ['10:00:05', '198.51.100.4', 'LOGIN_OK']], answerLabel: '¿Qué IP está haciendo fuerza bruta?' },
    solution: { answer: '203.0.113.7', mode: 'ci' },
  },
  packets: {
    config: {
      answerLabel: '¿Qué contraseña viaja en claro?',
      packets: [
        { no: 1, time: '0.000', src: '10.10.10.5', dst: '10.10.10.1', proto: 'TCP', len: 74, sport: 51544, dport: 21, info: '51544 → 21 [SYN]' },
        { no: 2, time: '0.120', src: '10.10.10.5', dst: '10.10.10.1', proto: 'FTP', len: 80, sport: 51544, dport: 21, info: 'Request: PASS clave123',
          layers: [{ title: 'File Transfer Protocol (FTP)', fields: [['Comando', 'PASS'], ['Argumento', 'clave123']] }], payload: 'PASS clave123\\r\\n' },
      ],
    },
    solution: { answer: 'clave123', mode: 'exact' },
  },
  memory: {
    config: {
      arch: 'x86 (32 bits)', fill: 'A', marker: 'BBBB', max: 96, start: 16, baseAddress: 'bffff680',
      regions: [
        { id: 'buffer', label: 'buffer[64]', size: 64 },
        { id: 'ebp', label: 'EBP guardado', size: 4, original: 'bffff6e8' },
        { id: 'ret', label: 'Dirección de retorno (EIP)', size: 4, original: '08049196', target: true },
        { id: 'args', label: 'Argumentos', size: 8 },
      ],
    },
    solution: { offset: 68 },
  },
}

const TYPE_OPTIONS = [
  { value: 'terminal', label: 'Terminal (comando)' },
  { value: 'code_review', label: 'Revisión de código' },
  { value: 'classify', label: 'Clasificar tarjetas' },
  { value: 'order', label: 'Ordenar pasos' },
  { value: 'http', label: 'Editor de peticiones HTTP' },
  { value: 'log', label: 'Análisis de logs' },
  { value: 'packets', label: 'Visor de paquetes' },
  { value: 'memory', label: 'Visualizador de memoria (pila)' },
]

const pretty = (v: unknown) => JSON.stringify(v ?? {}, null, 2)

function ActivityEditor({
  question, onChanged, onStatus,
}: { question: AdminQuestion; onChanged: (activity: AdminQuestion['activity']) => void; onStatus: (m: string) => void }) {
  const activity = question.activity
  const [title, setTitle] = useState(activity?.title ?? '')
  const [instructionsMarkdown, setInstructionsMarkdown] = useState(activity?.instructionsMarkdown ?? '')
  const [activityType, setActivityType] = useState(activity?.activityType ?? 'terminal')
  const [expectedActionKey, setExpectedActionKey] = useState(activity?.expectedActionKey ?? '')
  const [accepted, setAccepted] = useState((activity?.acceptedActionKeys ?? []).join('\n'))
  const [hint, setHint] = useState(activity?.hint ?? '')
  const [configText, setConfigText] = useState(pretty(activity?.config))
  const [solutionText, setSolutionText] = useState(pretty(activity?.solution))
  const [terminalOutput, setTerminalOutput] = useState(typeof activity?.config?.output === 'string' ? activity.config.output : '')
  const [successFeedback, setSuccessFeedback] = useState(activity?.successFeedback ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const isTerminal = activityType === 'terminal'

  const useTemplate = () => {
    const t = ACTIVITY_TEMPLATES[activityType]
    if (!t) return
    setConfigText(pretty(t.config))
    setSolutionText(pretty(t.solution))
  }

  const handleSave = async () => {
    setSaving(true); setError('')
    try {
      let config: Record<string, unknown> = isTerminal && terminalOutput.trim() ? { output: terminalOutput.replace(/\s+$/, '') } : {}
      let solution: Record<string, unknown> = {}
      if (!isTerminal) {
        try { config = JSON.parse(configText); solution = JSON.parse(solutionText) }
        catch { throw new Error('La configuración o la solución no son JSON válido.') }
      }
      const data = {
        title, instructionsMarkdown, successFeedback: successFeedback || undefined,
        activityType,
        expectedActionKey: isTerminal ? expectedActionKey : activityType,
        acceptedActionKeys: isTerminal ? accepted.split('\n').map(l => l.trim()).filter(Boolean) : [],
        hint: hint.trim() || null,
        config, solution,
      }
      if (activity) {
        const updated = await adminApi.updateActivity(activity.id, data)
        onChanged({ ...activity, ...updated })
        onStatus('Actividad guardada.')
      } else {
        const created = await adminApi.createActivity(question.id, data)
        onChanged(created)
        onStatus('Actividad creada.')
      }
    } catch (err) { setError((err as Error).message) } finally { setSaving(false) }
  }

  return (
    <div className="space-y-4">
      <p className="m-0 font-semibold" style={{ color: 'var(--adm-text)' }}>Actividad práctica</p>
      <AdminSelect label="Tipo de actividad" value={activityType} onChange={setActivityType} options={TYPE_OPTIONS} />
      <AdminInput label="Título de la actividad" value={title} onChange={setTitle} />
      <AdminTextarea label="Instrucciones" hint="Admite Markdown, igual que el contenido del laboratorio." value={instructionsMarkdown} onChange={setInstructionsMarkdown} rows={5} mono />
      {isTerminal ? (
        <>
          <AdminInput label="Comando esperado" value={expectedActionKey} onChange={setExpectedActionKey} placeholder="nmap -sV 10.10.10.1" />
          <AdminTextarea label="Otros comandos válidos" hint="Uno por línea. Por ejemplo, el mismo comando con las opciones en otro orden." value={accepted} onChange={setAccepted} rows={3} mono />
          <AdminTextarea label="Salida simulada del comando (opcional)" hint="Lo que muestra la terminal cuando el comando es correcto. Si queda vacía, solo se muestra el mensaje de éxito." value={terminalOutput} onChange={setTerminalOutput} rows={6} mono />
        </>
      ) : (
        <>
          <button type="button" onClick={useTemplate} className="adm-btn-line">Cargar la plantilla de este tipo</button>
          <AdminTextarea label="Configuración (JSON)" hint="La ve el estudiante." value={configText} onChange={setConfigText} rows={8} mono />
          <AdminTextarea label="Solución (JSON, privada)" hint="Nunca se envía al navegador: solo el servidor la usa para validar." value={solutionText} onChange={setSolutionText} rows={6} mono />
        </>
      )}
      <AdminInput label="Pista" hint="Aparece después de 2 intentos fallidos." value={hint} onChange={setHint} placeholder="Revisa qué parte de la URL identifica el recurso." />
      <AdminInput label="Mensaje de éxito" value={successFeedback} onChange={setSuccessFeedback} placeholder="Correcto: …" />
      {error && <ErrorBanner message={error} />}
      <button type="button" onClick={handleSave} disabled={saving} className="adm-button">{saving ? 'Guardando…' : activity ? 'Guardar actividad' : 'Crear actividad'}</button>
    </div>
  )
}
