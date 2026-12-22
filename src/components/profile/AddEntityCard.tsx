import { useRef, useState } from 'react'
import SuccessMark from '../ux/SuccessMark'
import { focusQuestion } from '../ux/focusQuestion'
import QuestionForm from '../questionnaire/QuestionForm'
import { isEmpty, missingRequired, questionsFor, type Answers, type Scope } from '../../lib/questionnaire'

// "Add a fund / company" — only the signup essentials; the rest shows up as a
// to-do on the new card afterwards.
export default function AddEntityCard({ scope, heading, cta, onAdd }: { scope: Scope; heading: string; cta: string; onAdd: (a: Answers) => Promise<void> }) {
  const [answers, setAnswers] = useState<Answers>({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Pressed with answers missing: they are flagged "Needed" and the first
  // one gets the focus (pattern 27).
  const [attempted, setAttempted] = useState(false)
  // The name just added, for the success mark (pattern 1).
  const [added, setAdded] = useState<string | null>(null)
  const cardRef = useRef<HTMLDivElement>(null)

  const add = async () => {
    const needed = missingRequired(scope, answers, 'onboarding')
    setAdded(null)
    if (needed.length) {
      setAttempted(true)
      setError(`Still needed: ${needed.map(q => q.label.replace(/\?$/, '')).join(', ')}`)
      focusQuestion(cardRef.current, needed[0].id)
      return
    }
    setBusy(true)
    setError(null)
    try {
      await onAdd(answers)
      setAdded(typeof answers.name === 'string' ? answers.name.trim() : '')
      setAnswers({})
      setAttempted(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div ref={cardRef} className="glass-card p-6 sm:p-7">
      <h3 className="text-base font-semibold mb-5" style={{ color: 'var(--text-900)' }}>{heading}</h3>
      <QuestionForm questions={questionsFor(scope, 'onboarding')} answers={answers} onChange={(id, v) => { setAnswers(a => ({ ...a, [id]: v })); setAdded(null) }} flagMissing={attempted} />
      <div className="flex items-center gap-4 flex-wrap mt-6">
        {/* Filled once something has been entered (pattern 22): on a tab of
            saved cards, the empty "Add" form isn't the screen's main action. */}
        <button className={Object.values(answers).some(v => !isEmpty(v)) || busy ? 'btn-primary' : 'btn-ghost'} onClick={add} disabled={busy}>{busy ? 'Adding…' : cta}</button>
        {error && <span className="text-[13px]" role="alert" style={{ color: 'var(--warning)' }}>{error}</span>}
        {added !== null && !error && <SuccessMark key={added}>{added ? `Added ${added}.` : 'Added.'}</SuccessMark>}
      </div>
    </div>
  )
}
