import { useState } from 'react'
import { adminApi, type AdminQuestion, type AdminOption } from '../../lib/adminApi'
import { AdminInput, AdminTextarea, AdminSelect, ErrorBanner } from './AdminFormControls'
import { IconPlus, IconTrash, IconCheck } from './AdminIcons'
import ConfirmDeleteModal from './ConfirmDeleteModal'

interface Props {
  order: number
  labId: string
  question: AdminQuestion | null
  isDark: boolean
  onSaved: (q: AdminQuestion) => void
  onDeleted: () => void
}

type QuestionType = 'multiple_choice' | 'activity_response'

export default function QuestionEditor({ order, labId, question, isDark, onSaved, onDeleted }: Props) {
  const [collapsed, setCollapsed] = useState(!!question)
  const [pickingType, setPickingType] = useState(false)
  const [draftType, setDraftType] = useState<QuestionType | null>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)

  const boxStyle = {
    background: isDark ? 'rgba(13,27,70,0.85)' : '#f8faff',
    border: '1px solid rgba(26,63,150,0.14)',
  }
  const hudStyle = {
    background: isDark ? 'rgba(13,27,70,0.85)' : '#f8faff',
    '--hud-border': isDark ? 'rgba(26,63,150,0.30)' : 'rgba(26,63,150,0.22)',
    '--hud-border-hover': isDark ? 'rgba(26,63,150,0.30)' : 'rgba(26,63,150,0.22)',
  } as React.CSSProperties

  if (!question && !pickingType) {
    return (
      <button
        onClick={() => setPickingType(true)}
        className="w-full flex items-center justify-center gap-2 px-5 py-6 rounded-xl text-[0.875rem] font-medium transition-all"
        style={{ ...boxStyle, color: isDark ? '#7B9FE8' : '#1A3F96', borderStyle: 'dashed' }}
      >
        <IconPlus size={13} />
        Agregar pregunta {order}
      </button>
    )
  }

  if (!question && pickingType && !draftType) {
    return (
      <div className="hud-panel hud-static p-6 space-y-4" style={hudStyle}>
        <p className="font-mono text-[0.625rem] tracking-[0.18em] uppercase" style={{ color: isDark ? '#7B9FE8' : '#1A3F96' }}>
          Pregunta {order} — elige el tipo
        </p>
        <div className="flex gap-3 flex-wrap">
          <button onClick={() => setDraftType('multiple_choice')} className="btn-ghost-light px-5 py-3 rounded-xl text-[0.875rem]">
            Opción múltiple
          </button>
          <button onClick={() => setDraftType('activity_response')} className="btn-ghost-light px-5 py-3 rounded-xl text-[0.875rem]">
            Actividad práctica
          </button>
        </div>
        <button onClick={() => setPickingType(false)} className="text-[0.8125rem] underline" style={{ color: '#4A70CC' }}>
          Cancelar
        </button>
      </div>
    )
  }

  if (!question && draftType) {
    return (
      <NewQuestionForm
        labId={labId}
        order={order}
        questionType={draftType}
        isDark={isDark}
        onCreated={q => { onSaved(q); setPickingType(false); setDraftType(null) }}
        onCancel={() => { setDraftType(null); setPickingType(false) }}
      />
    )
  }

  if (question && collapsed) {
    return (
      <div className="hud-panel hud-static flex items-center justify-between gap-4 p-5" style={hudStyle}>
        <div>
          <p className="font-mono text-[0.625rem] tracking-[0.18em] uppercase mb-1" style={{ color: isDark ? '#7B9FE8' : '#1A3F96' }}>
            Pregunta {order} · {question.questionType === 'multiple_choice' ? 'Opción múltiple' : 'Actividad práctica'}
          </p>
          <p className="text-[0.875rem]" style={{ color: isDark ? '#C8D5EE' : '#0A1545' }}>{question.questionText}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button onClick={() => setCollapsed(false)} className="btn-ghost-light px-4 py-2 rounded-lg text-[0.8125rem]">
            Editar
          </button>
          <button
            onClick={() => setDeleteOpen(true)}
            className="flex items-center justify-center w-9 h-9 rounded-lg"
            style={{ color: '#c65b5b', background: 'rgba(198,91,91,0.08)', border: '1px solid rgba(198,91,91,0.25)' }}
          >
            <IconTrash size={13} />
          </button>
        </div>
        <ConfirmDeleteModal
          open={deleteOpen}
          title={`la pregunta ${order}`}
          onCancel={() => setDeleteOpen(false)}
          onConfirm={async () => { await adminApi.deleteQuestion(question.id); onDeleted() }}
        />
      </div>
    )
  }

  return (
    <ExistingQuestionEditor question={question!} order={order} isDark={isDark} onSaved={onSaved} onCollapse={() => setCollapsed(true)} />
  )
}

function NewQuestionForm({
  labId, order, questionType, isDark, onCreated, onCancel,
}: {
  labId: string; order: number; questionType: QuestionType; isDark: boolean
  onCreated: (q: AdminQuestion) => void; onCancel: () => void
}) {
  const [questionText, setQuestionText] = useState('')
  const [explanation, setExplanation] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const question = await adminApi.createQuestion(labId, {
        questionOrder: order, questionType, questionText, explanation: explanation || undefined,
      })
      onCreated({ ...question, options: [], activity: null })
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="hud-panel hud-static p-6 space-y-4" style={{
      background: isDark ? 'rgba(13,27,70,0.85)' : '#f8faff',
      '--hud-border': isDark ? 'rgba(26,63,150,0.30)' : 'rgba(26,63,150,0.22)',
      '--hud-border-hover': isDark ? 'rgba(26,63,150,0.30)' : 'rgba(26,63,150,0.22)',
    } as React.CSSProperties}>
      <p className="font-mono text-[0.625rem] tracking-[0.18em] uppercase" style={{ color: isDark ? '#7B9FE8' : '#1A3F96' }}>
        Pregunta {order} — {questionType === 'multiple_choice' ? 'Opción múltiple' : 'Actividad práctica'}
      </p>
      <AdminInput label="Texto de la pregunta" value={questionText} onChange={setQuestionText} isDark={isDark} />
      <AdminTextarea label="Explicación (se muestra tras responder)" value={explanation} onChange={setExplanation} isDark={isDark} rows={2} />
      {error && <ErrorBanner message={error} isDark={isDark} />}
      <div className="flex items-center gap-3">
        <button type="submit" disabled={loading} className="btn-neon px-5 py-2.5 rounded-xl text-[0.8125rem] disabled:opacity-50">
          {loading ? 'Creando…' : 'Crear pregunta'}
        </button>
        <button type="button" onClick={onCancel} className="text-[0.8125rem] underline" style={{ color: '#4A70CC' }}>
          Cancelar
        </button>
      </div>
    </form>
  )
}

function ExistingQuestionEditor({
  question, order, isDark, onSaved, onCollapse,
}: { question: AdminQuestion; order: number; isDark: boolean; onSaved: (q: AdminQuestion) => void; onCollapse: () => void }) {
  const [questionText, setQuestionText] = useState(question.questionText)
  const [explanation, setExplanation] = useState(question.explanation ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleSaveText = async () => {
    setSaving(true)
    setError('')
    try {
      const updated = await adminApi.updateQuestion(question.id, { questionText, explanation })
      onSaved({ ...question, ...updated, options: question.options, activity: question.activity })
    } catch (err: any) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="hud-panel hud-static p-6 space-y-5" style={{
      background: isDark ? 'rgba(13,27,70,0.85)' : '#f8faff',
      '--hud-border': isDark ? 'rgba(26,63,150,0.30)' : 'rgba(26,63,150,0.22)',
      '--hud-border-hover': isDark ? 'rgba(26,63,150,0.30)' : 'rgba(26,63,150,0.22)',
    } as React.CSSProperties}>
      <div className="flex items-center justify-between">
        <p className="font-mono text-[0.625rem] tracking-[0.18em] uppercase" style={{ color: isDark ? '#7B9FE8' : '#1A3F96' }}>
          Pregunta {order} · {question.questionType === 'multiple_choice' ? 'Opción múltiple' : 'Actividad práctica'}
        </p>
        <button onClick={onCollapse} className="text-[0.8125rem] underline" style={{ color: '#4A70CC' }}>
          Cerrar
        </button>
      </div>

      <AdminInput label="Texto de la pregunta" value={questionText} onChange={setQuestionText} isDark={isDark} />
      <AdminTextarea label="Explicación" value={explanation} onChange={setExplanation} isDark={isDark} rows={2} />
      {error && <ErrorBanner message={error} isDark={isDark} />}
      <button onClick={handleSaveText} disabled={saving} className="btn-ghost-light px-5 py-2 rounded-xl text-[0.8125rem] disabled:opacity-50">
        {saving ? 'Guardando…' : 'Guardar texto'}
      </button>

      {question.questionType === 'multiple_choice' ? (
        <OptionsEditor question={question} isDark={isDark} onChanged={opts => onSaved({ ...question, options: opts })} />
      ) : (
        <ActivityEditor question={question} isDark={isDark} onChanged={activity => onSaved({ ...question, activity })} />
      )}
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

function OptionsEditor({
  question, isDark, onChanged,
}: { question: AdminQuestion; isDark: boolean; onChanged: (options: AdminOption[]) => void }) {
  const [error, setError] = useState('')

  const handleAdd = async () => {
    setError('')
    try {
      const option = await adminApi.createOption(question.id, {
        optionOrder: question.options.length + 1, optionText: 'Nueva opción', isCorrect: question.options.length === 0,
      })
      onChanged([...question.options, option])
    } catch (err: any) {
      setError(err.message)
    }
  }

  const handleTextChange = (id: string, text: string) => {
    onChanged(question.options.map(o => o.id === id ? { ...o, optionText: text } : o))
  }

  const handleTextBlur = async (option: AdminOption) => {
    try {
      await adminApi.updateOption(question.id, option.id, { optionText: option.optionText })
    } catch (err: any) {
      setError(err.message)
    }
  }

  const handleMarkCorrect = async (id: string) => {
    setError('')
    try {
      await adminApi.updateOption(question.id, id, { isCorrect: true })
      onChanged(question.options.map(o => ({ ...o, isCorrect: o.id === id })))
    } catch (err: any) {
      setError(err.message)
    }
  }

  const handleDelete = async (id: string) => {
    setError('')
    try {
      await adminApi.deleteOption(question.id, id)
      onChanged(question.options.filter(o => o.id !== id))
    } catch (err: any) {
      setError(err.message)
    }
  }

  return (
    <div className="space-y-3 pt-2" style={{ borderTop: `1px solid ${isDark ? 'rgba(26,63,150,0.14)' : 'rgba(26,63,150,0.10)'}` }}>
      <p className="font-mono text-[0.625rem] tracking-[0.18em] uppercase" style={{ color: isDark ? '#7B9FE8' : '#1A3F96' }}>
        Opciones — marca la correcta
      </p>
      {error && <ErrorBanner message={error} isDark={isDark} />}
      {question.options.map(option => (
        <div key={option.id} className="flex items-center gap-3">
          <button
            onClick={() => handleMarkCorrect(option.id)}
            aria-label="Marcar como correcta"
            className="flex items-center justify-center w-6 h-6 rounded-full shrink-0 transition-colors"
            style={{
              border: `2px solid ${option.isCorrect ? '#52ad70' : 'rgba(26,63,150,0.35)'}`,
              color: '#52ad70',
              background: option.isCorrect ? 'rgba(82,173,112,0.12)' : 'transparent',
            }}
          >
            {option.isCorrect && <IconCheck size={12} />}
          </button>
          <input
            value={option.optionText}
            onChange={e => handleTextChange(option.id, e.target.value)}
            onBlur={() => handleTextBlur(option)}
            className="tech-input flex-1 min-w-0 px-4 py-2 text-[0.875rem]"
            style={{ background: isDark ? 'rgba(6,13,31,0.5)' : '#ffffff', color: isDark ? '#C8D5EE' : '#0A1545' }}
          />
          <button
            onClick={() => handleDelete(option.id)}
            disabled={question.options.length <= 2}
            className="flex items-center justify-center w-9 h-9 rounded-lg shrink-0 disabled:opacity-30 disabled:cursor-not-allowed"
            style={{ color: '#c65b5b', background: 'rgba(198,91,91,0.08)', border: '1px solid rgba(198,91,91,0.25)' }}
          >
            <IconTrash size={13} />
          </button>
        </div>
      ))}
      {lengthWarning(question.options) && (
        <p className="text-[0.75rem] rounded-lg px-3 py-2" style={{ color: isDark ? '#F5C500' : '#7A6400', background: 'rgba(245,197,0,0.08)', border: '1px solid rgba(245,197,0,0.3)' }}>
          {lengthWarning(question.options)}
        </p>
      )}
      <button onClick={handleAdd} className="flex items-center gap-2 text-[0.8125rem] font-medium" style={{ color: isDark ? '#7B9FE8' : '#1A3F96' }}>
        <IconPlus size={12} />
        Agregar opción
      </button>
    </div>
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
  question, isDark, onChanged,
}: { question: AdminQuestion; isDark: boolean; onChanged: (activity: AdminQuestion['activity']) => void }) {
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
    setSaving(true)
    setError('')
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
      } else {
        const created = await adminApi.createActivity(question.id, data)
        onChanged(created)
      }
    } catch (err: any) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4 pt-2" style={{ borderTop: `1px solid ${isDark ? 'rgba(26,63,150,0.14)' : 'rgba(26,63,150,0.10)'}` }}>
      <p className="font-mono text-[0.625rem] tracking-[0.18em] uppercase" style={{ color: isDark ? '#7B9FE8' : '#1A3F96' }}>
        Actividad práctica
      </p>
      <AdminSelect label="Tipo de actividad" value={activityType} onChange={setActivityType} isDark={isDark} options={TYPE_OPTIONS} />
      <AdminInput label="Título de la actividad" value={title} onChange={setTitle} isDark={isDark} />
      <AdminTextarea
        label="Instrucciones"
        hint='Admite Markdown: encabezados, bloques de código con ```bash, listas y negrita — igual que el contenido del laboratorio.'
        value={instructionsMarkdown}
        onChange={setInstructionsMarkdown}
        isDark={isDark}
        rows={5}
        mono
      />
      {isTerminal ? (
        <>
          <AdminInput label="Comando esperado" value={expectedActionKey} onChange={setExpectedActionKey} isDark={isDark} placeholder="nmap -sV 10.10.10.1" />
          <AdminTextarea
            label="Otros comandos válidos"
            hint="Uno por línea. Por ejemplo, el mismo comando con las opciones en otro orden."
            value={accepted}
            onChange={setAccepted}
            isDark={isDark}
            rows={3}
            mono
          />
          <AdminTextarea
            label="Salida simulada del comando (opcional)"
            hint="Lo que la terminal muestra cuando el comando es correcto, por ejemplo el resultado de nmap. Si queda vacío, solo se muestra el mensaje de éxito."
            value={terminalOutput}
            onChange={setTerminalOutput}
            isDark={isDark}
            rows={6}
            mono
          />
        </>
      ) : (
        <>
          <button type="button" onClick={useTemplate} className="btn-ghost-light px-4 py-2 rounded-xl text-[0.75rem]">
            Cargar plantilla de este tipo
          </button>
          <AdminTextarea label="Configuración (la ve el estudiante, JSON)" value={configText} onChange={setConfigText} isDark={isDark} rows={8} mono />
          <AdminTextarea label="Solución (privada, JSON)" hint="Nunca se envía al navegador: solo el servidor la usa para validar." value={solutionText} onChange={setSolutionText} isDark={isDark} rows={6} mono />
        </>
      )}
      <AdminInput label="Pista (aparece tras 2 intentos fallidos)" value={hint} onChange={setHint} isDark={isDark} placeholder="Revisa qué parte de la URL identifica el recurso." />
      <AdminInput label="Mensaje de éxito" value={successFeedback} onChange={setSuccessFeedback} isDark={isDark} placeholder="¡Correcto! ..." />
      {error && <ErrorBanner message={error} isDark={isDark} />}
      <button onClick={handleSave} disabled={saving} className="btn-ghost-light px-5 py-2 rounded-xl text-[0.8125rem] disabled:opacity-50">
        {saving ? 'Guardando…' : activity ? 'Guardar actividad' : 'Crear actividad'}
      </button>
    </div>
  )
}
