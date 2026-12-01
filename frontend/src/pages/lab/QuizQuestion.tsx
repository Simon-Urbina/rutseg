export interface QuizQuestionData {
  id: string
  questionText: string
  options: { id: string; optionText: string }[]
}

export interface QuizState {
  selectedOptionId?: string
  checked?: boolean
  isCorrect?: boolean
  correctOptionId?: string | null
  explanation?: string
}

/** Una pregunta de opción múltiple: al elegir se revisa de una vez y aparece la explicación. */
export default function QuizQuestion({ q, number, state, onSelect }: {
  q: QuizQuestionData; number: number; state: QuizState | undefined; onSelect: (optionId: string) => void
}) {
  const checked = !!state?.checked
  return (
    <fieldset className="lab-question">
      <legend><span className="lab-question-n">{number}.</span> {q.questionText}</legend>
      <div className="space-y-2 mt-3">
        {q.options.map(opt => {
          const selected = state?.selectedOptionId === opt.id
          const right = checked && state?.correctOptionId === opt.id
          const wrong = checked && selected && !state?.isCorrect
          return (
            <button
              key={opt.id}
              type="button"
              aria-pressed={selected}
              disabled={checked}
              onClick={() => !checked && onSelect(opt.id)}
              className={`lab-option${selected ? ' is-selected' : ''}${right ? ' is-right' : ''}${wrong ? ' is-wrong' : ''}`}
            >
              <span className="lab-radio" aria-hidden="true" />
              <span className="flex-1">{opt.optionText}</span>
              {right && <span className="st-good text-[0.85rem] font-semibold">Correcta</span>}
              {wrong && <span className="st-bad text-[0.85rem] font-semibold">Incorrecta</span>}
            </button>
          )
        })}
      </div>
      <div aria-live="polite">
        {checked && state?.explanation && (
          <p className={`lab-explain${state.isCorrect ? '' : ' is-wrong'}`}>
            <b>{state.isCorrect ? 'Bien.' : 'No era esa.'}</b> {state.explanation}
          </p>
        )}
        {checked && !state?.explanation && <span className="sr-only">{state?.isCorrect ? 'Respuesta correcta.' : 'Respuesta incorrecta.'}</span>}
      </div>
    </fieldset>
  )
}
