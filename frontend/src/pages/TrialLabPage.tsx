import { useState } from 'react'
import { Link } from 'react-router-dom'
import { StudentShell } from './student/ui'

// Laboratorio de prueba 100% estático — sin backend, sin base de datos, sin login.
// Pensado como gancho de marketing: cualquier visitante lo completa sin fricción
// y termina viendo el botón de registro.

interface DemoQuestion {
  question: string
  options: string[]
  correctIndex: number
  explanation: string
}

const QUESTIONS: DemoQuestion[] = [
  {
    question: '¿Qué es el "phishing"?',
    options: [
      'Un correo o mensaje falso que se hace pasar por alguien de confianza para robar tus datos',
      'Un tipo de virus que borra archivos del computador',
      'Una técnica para tener internet más rápido',
      'Un programa antivirus gratuito',
    ],
    correctIndex: 0,
    explanation: 'El phishing engaña a la víctima haciéndose pasar por un banco, una empresa o un contacto conocido, para que entregue contraseñas o datos personales.',
  },
  {
    question: '¿Cuál de estas es la contraseña más segura?',
    options: ['123456', 'contraseña', 'R3d#Luna_2026!', 'tu propio nombre'],
    correctIndex: 2,
    explanation: 'Una buena contraseña combina mayúsculas, minúsculas, números y símbolos, y no es un dato obvio ni fácil de adivinar.',
  },
  {
    question: 'Te llega un correo de tu "banco" pidiendo que hagas clic en un enlace para "verificar tu cuenta" o la bloquearán. ¿Qué haces?',
    options: [
      'Haces clic de inmediato porque suena urgente',
      'No haces clic; entras a la página oficial del banco escribiendo tú mismo la dirección',
      'Respondes el correo con tu usuario y contraseña',
      'Reenvías el correo a tus contactos para avisarles',
    ],
    correctIndex: 1,
    explanation: 'Los bancos reales no piden contraseñas por correo. Ante la duda, entra siempre escribiendo tú mismo la dirección oficial, nunca desde un enlace recibido.',
  },
  {
    question: '¿Qué indica el ícono de candado que aparece junto a la dirección de una página web?',
    options: [
      'Que la conexión con esa página está cifrada (HTTPS)',
      'Que la página es 100% segura y confiable',
      'Que nadie puede hackear esa página',
      'Que la página es gratuita',
    ],
    correctIndex: 0,
    explanation: 'El candado solo indica que la conexión va cifrada — protege los datos en tránsito, pero no garantiza que el sitio en sí sea confiable.',
  },
  {
    question: '¿Para qué sirve la verificación en dos pasos (2FA)?',
    options: [
      'Para tener dos contraseñas exactamente iguales',
      'Agrega una segunda prueba de identidad, además de la contraseña, para dificultar el acceso a un atacante',
      'Para que la página cargue más rápido',
      'Solo la usan los bancos, ningún otro sitio',
    ],
    correctIndex: 1,
    explanation: 'Aunque un atacante consiga tu contraseña, sin el segundo factor (como un código en tu teléfono) no podrá entrar a tu cuenta.',
  },
]

export default function TrialLabPage() {
  const [started, setStarted] = useState(false)
  const [step, setStep] = useState(0)
  const [selected, setSelected] = useState<number | null>(null)
  const [checked, setChecked] = useState(false)
  const [score, setScore] = useState(0)
  const [finished, setFinished] = useState(false)

  const question = QUESTIONS[step]
  const isLast = step === QUESTIONS.length - 1

  const handleCheck = () => {
    if (selected === null || checked) return
    setChecked(true)
    if (selected === question.correctIndex) setScore(s => s + 1)
  }

  const handleNext = () => {
    if (isLast) { setFinished(true); return }
    setStep(s => s + 1)
    setSelected(null)
    setChecked(false)
  }

  const handleRestart = () => {
    setStarted(false)
    setStep(0)
    setSelected(null)
    setChecked(false)
    setScore(0)
    setFinished(false)
  }

  return (
    <StudentShell>
      <div className="st-narrow mx-auto">
        <p className="st-kicker">Laboratorio de prueba · sin registro</p>

        {/* Intro */}
        {!started && (
          <>
            <h1 className="st-h1">Fundamentos de ciberseguridad</h1>
            <div className="st-prose">
              <p>
                Así como cierras la puerta de tu casa con llave, la <strong>ciberseguridad</strong> es el conjunto de prácticas para proteger
                tu información y tus cuentas de quienes no deberían tener acceso a ellas.
              </p>
              <p>
                En RutSeg aprendes esto de forma práctica, con laboratorios, no solo teoría. Este es un mini adelanto:
                <strong> {QUESTIONS.length} preguntas cortas</strong> sobre conceptos básicos que cualquiera debería conocer.
              </p>
              <p className="st-muted">No necesitas cuenta ni conocimientos previos. Solo dale "Comenzar".</p>
            </div>
            <div className="st-actions">
              <button type="button" onClick={() => setStarted(true)} className="btn-neon st-btn-sm">Comenzar</button>
            </div>
          </>
        )}

        {/* Preguntas */}
        {started && !finished && (
          <section aria-labelledby="pregunta-h">
            <h1 className="st-h1" style={{ fontSize: 'clamp(1.6rem, 3.5vw, 2.2rem)' }}>Pregunta {step + 1} de {QUESTIONS.length}</h1>
            <div className="flex items-center gap-3 mb-6">
              <progress className="st-bar" max={QUESTIONS.length} value={step + (checked ? 1 : 0)} aria-label="Avance de la prueba" />
              <span className="st-muted text-[0.9rem] whitespace-nowrap">{score} correcta{score !== 1 ? 's' : ''}</span>
            </div>
            <div className="st-panel">
              <p id="pregunta-h" className="font-semibold text-[1.08rem] leading-snug mt-0 mb-5">{question.question}</p>
              <div className="grid gap-2">
                {question.options.map((opt, i) => {
                  const isCorrectOpt = checked && i === question.correctIndex
                  const isWrongSelection = checked && selected === i && i !== question.correctIndex
                  return (
                    <label key={i} className={`st-option${isCorrectOpt ? ' is-right' : isWrongSelection ? ' is-wrong' : ''}`}>
                      <input type="radio" name={`p${step}`} checked={selected === i} disabled={checked} onChange={() => setSelected(i)} />
                      <span>{opt}{isCorrectOpt && <b className="st-good"> ✓</b>}{isWrongSelection && <b className="st-bad"> ✗</b>}</span>
                    </label>
                  )
                })}
              </div>
              <div aria-live="polite">
                {checked && (
                  <p className="st-note mt-4 mb-0" data-tone={selected === question.correctIndex ? undefined : 'warn'}>
                    <b>{selected === question.correctIndex ? '✓ Correcto.' : '✗ No del todo.'}</b> {question.explanation}
                  </p>
                )}
              </div>
              <div className="st-actions justify-end" style={{ marginTop: '1.25rem' }}>
                {!checked ? (
                  <button type="button" onClick={handleCheck} disabled={selected === null} className="btn-neon st-btn-sm disabled:opacity-40 disabled:cursor-not-allowed">Verificar</button>
                ) : (
                  <button type="button" onClick={handleNext} className="btn-neon st-btn-sm">{isLast ? 'Ver resultado' : 'Siguiente'}</button>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Resultado */}
        {finished && (
          <section className="text-center" aria-labelledby="resultado-h">
            <p className="st-big-num" style={{ color: 'var(--ex-good)' }}>{score}/{QUESTIONS.length}</p>
            <h1 id="resultado-h" className="st-h1 mx-auto">
              {score === QUESTIONS.length ? '¡Perfecto!' : score >= QUESTIONS.length / 2 ? '¡Bien hecho!' : '¡Buen intento!'}
            </h1>
            <p className="st-lead mx-auto">
              Esto fue solo una muestra. En RutSeg tienes laboratorios completos con terminal simulada, más de 200 actividades
              interactivas, ligas semanales y certificados.
            </p>
            <div className="st-actions justify-center">
              <Link to="/register" className="btn-neon st-btn-sm">Crear cuenta gratis</Link>
              <button type="button" onClick={handleRestart} className="st-text-btn">Repetir la prueba</button>
            </div>
          </section>
        )}
      </div>
    </StudentShell>
  )
}
