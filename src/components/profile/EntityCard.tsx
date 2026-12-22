import { useEffect, useRef, useState } from 'react'
import SuccessMark, { CheckMark } from '../ux/SuccessMark'
import { MOTION } from '../../lib/motion'
import { focusQuestion } from '../ux/focusQuestion'
import QuestionForm from '../questionnaire/QuestionForm'
import { CaretDown } from '../icons'
import RemoveButton from './RemoveButton'
import ProgressRing from '../ProgressRing'
import { fromRow, isEmpty, isFact, isStale, metaOf, missingRequired, questionsFor, requiredCount, sameAnswer, type Answers, type ProfileMeta, type Question, type Scope } from '../../lib/questionnaire'
import type { FactProvenance } from '../questionnaire/QuestionField'
import { neighbourOf } from '../ux/focusNeighbour'

interface EntityCardProps {
  scope: Scope
  title: string
  subtitle?: string
  row: Record<string, unknown> | null
  defaultOpen?: boolean
  // `meta`: the form's provenance edits (confirmations, documents).
  onSave: (answers: Answers, meta: ProfileMeta) => Promise<void>
  onRemove?: () => Promise<void>
  // Company-only: current logo (if any) and a handler to upload a new one.
  // Omitted entirely for firm/fund scopes, which have no logo concept.
  logoUrl?: string | null
  onUploadLogo?: (file: File) => Promise<void>
  // Relationship controls that save on their own, outside the questionnaire
  // (e.g. which funds hold a company), shown above the form.
  extra?: React.ReactNode
}

const MAX_LOGO_BYTES = 2 * 1024 * 1024
// The logo bucket accepts these and nothing else (migration 0047). No SVG:
// it can carry script.
const LOGO_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif']

function LogoUpload({ title, logoUrl, onUpload }: { title: string; logoUrl: string | null | undefined; onUpload: (file: File) => Promise<void> }) {
  const [busy, setBusy] = useState(false)
  // Just uploaded: a check and the next thing to do, "Change logo" (pattern 2).
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const pick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!LOGO_TYPES.includes(file.type)) {
      setError('Please choose a PNG, JPEG, WebP or GIF image')
      return
    }
    if (file.size > MAX_LOGO_BYTES) {
      setError('Image must be under 2MB')
      return
    }
    setBusy(true)
    setError(null)
    try {
      await onUpload(file)
      setDone(true)
      window.setTimeout(() => setDone(false), MOTION.confirm)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex items-center gap-4 mb-6">
      <div
        className="tile w-14 h-14 text-base"
        style={logoUrl ? { background: 'none' } : undefined}
        aria-hidden="true"
      >
        {logoUrl ? <img src={logoUrl} alt="" width={56} height={56} className="w-full h-full block object-cover" /> : (title || '?').slice(0, 1).toUpperCase()}
      </div>
      <div>
        {/* The input stays in the tab order (visually hidden), so the keyboard reaches it. */}
        {/* While uploading, the button is its own progress bar (pattern 2). */}
        <label
          className="btn-tool ux-progress cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--primary)]"
          data-state={busy ? 'busy' : 'idle'}
          aria-busy={busy}
          style={{ fontSize: 13, color: 'var(--primary)' }}
        >
          {done && !busy && <CheckMark />}
          {busy ? 'Uploading…' : logoUrl ? 'Change logo' : 'Upload logo'}
          <input type="file" accept={LOGO_TYPES.join(',')} onChange={pick} disabled={busy} className="sr-only" />
        </label>
        {error && <div className="text-xs mt-1.5" role="alert" style={{ color: 'var(--warning)' }}>{error}</div>}
      </div>
    </div>
  )
}

function formatLastUpdated(iso: unknown): string | null {
  if (typeof iso !== 'string') return null
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return null
  return `Last updated ${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`
}

// One firm / fund / company: a collapsible glass card holding its full
// questionnaire. Signup answers and "complete later" answers live in the same
// form, with the still-needed required ones softly flagged.
export default function EntityCard({ scope, title, subtitle, row, defaultOpen, onSave, onRemove, logoUrl, onUploadLogo, extra }: EntityCardProps) {
  const [open, setOpen] = useState(!!defaultOpen)
  const cardRef = useRef<HTMLDivElement>(null)
  const [answers, setAnswers] = useState<Answers>(() => fromRow(scope, row))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [removeError, setRemoveError] = useState<string | null>(null)
  const [dirty, setDirty] = useState(false)
  const [savedAt, setSavedAt] = useState(false)
  // Overrides the (possibly stale, until the parent refetches) `row` prop
  // right after a successful save, so "Last updated" is accurate immediately.
  const [justSavedAt, setJustSavedAt] = useState<string | null>(null)

  // Where each answer came from and when it was last confirmed, as edited
  // here (a fact confirmed, a document named); saved with the answers.
  const [meta, setMeta] = useState<ProfileMeta>(() => metaOf(row))

  // Fresh server data replaces the form unless the user is mid-edit.
  useEffect(() => {
    if (dirty) return
    setAnswers(fromRow(scope, row))
    setMeta(metaOf(row))
  }, [row])

  const saved = fromRow(scope, row)
  const facts = questionsFor(scope).filter(isFact)
  const answered = facts.filter(q => !isEmpty(answers[q.id]))
  const due = answered.filter(q => isStale(meta[q.id])).length

  const editMeta = (next: ProfileMeta) => {
    setMeta(next)
    setDirty(true)
    setSavedAt(false)
  }
  const confirmedNow = (id: string, at: string) => ({ ...(meta[id] ?? { source: 'user' as const }), confirmed_at: at })
  const provenance = (q: Question): FactProvenance | undefined =>
    isFact(q)
      ? {
          meta: meta[q.id],
          recordedBy: row?.profile_updated_at as string | null | undefined,
          changed: !sameAnswer(saved[q.id], answers[q.id]),
          onConfirm: () => editMeta({ ...meta, [q.id]: confirmedNow(q.id, new Date().toISOString()) }),
          // Naming the document a fact rests on is a confirmation of it.
          onDocument: document => {
            const confirmed_at = new Date().toISOString()
            editMeta({ ...meta, [q.id]: document ? { source: 'document', document, confirmed_at } : { source: 'user', confirmed_at } })
          },
        }
      : undefined
  const confirmAll = () => {
    const at = new Date().toISOString()
    editMeta({ ...meta, ...Object.fromEntries(answered.map(q => [q.id, confirmedNow(q.id, at)])) })
  }

  const total = requiredCount(scope, answers)
  const left = missingRequired(scope, answers).length
  const percent = total === 0 ? 100 : ((total - left) / total) * 100

  const change = (id: string, value: unknown) => {
    setAnswers(a => ({ ...a, [id]: value }))
    // A document or web page that backed the old value says nothing about the new one.
    if (meta[id]?.document || meta[id]?.source === 'web') setMeta(m => ({ ...m, [id]: { source: 'user', confirmed_at: m[id].confirmed_at } }))
    setDirty(true)
    setSavedAt(false)
  }

  // Removing can fail on the server; say so beside the button rather than
  // let it pass silently. If the card goes, the keyboard's focus moves to
  // the next card instead of the top of the page.
  const remove = async () => {
    if (!onRemove || !cardRef.current) return
    const next = neighbourOf(cardRef.current, '[data-entity-card]')
    setBusy(true)
    setRemoveError(null)
    try {
      await onRemove()
      requestAnimationFrame(() => {
        if (!cardRef.current) next?.focus()
      })
    } catch {
      setRemoveError(`Could not remove ${title}. Try again.`)
    } finally {
      setBusy(false)
    }
  }

  const save = async () => {
    // Partial progress is fine — unanswered questions stay flagged "Needed".
    // Only a name is mandatory to save. Say so, and take the person to it
    // (pattern 27): not a message at the bottom of a long form.
    if (isEmpty(answers.name)) {
      setError('A name is required')
      focusQuestion(cardRef.current, 'name')
      return
    }
    setBusy(true)
    setError(null)
    try {
      await onSave(answers, meta)
      setDirty(false)
      setSavedAt(true)
      setJustSavedAt(new Date().toISOString())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div ref={cardRef} className="glass-card" style={{ padding: 0 }} data-entity-card>
      <button className="w-full flex items-center gap-4 text-left p-5 sm:p-6 rounded-[inherit]" aria-expanded={open} onClick={() => setOpen(o => !o)}>
        <ProgressRing percent={percent} size={44} label={left === 0 ? '✓' : undefined} />
        <div className="flex-1 min-w-0">
          <div className="text-base font-semibold truncate" style={{ color: 'var(--text-900)' }}>{title || 'Untitled'}</div>
          <div className="text-[13px] mt-0.5 num" style={{ color: 'var(--text-400)', lineHeight: 1.5 }}>
            {left === 0 ? 'Profile complete' : `${left} required ${left === 1 ? 'question' : 'questions'} left`}
            {subtitle ? ` · ${subtitle}` : ''}
            {(() => {
              const label = formatLastUpdated(justSavedAt ?? row?.profile_updated_at)
              return label ? ` · ${label}` : ''
            })()}
            {due > 0 ? ` · ${due} ${due === 1 ? 'answer' : 'answers'} not confirmed in over a year` : ''}
          </div>
        </div>
        <CaretDown size={16} weight="bold" aria-hidden="true" className="shrink-0" style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .2s', color: 'var(--text-400)' }} />
      </button>

      {open && (
        <div className="px-5 sm:px-7 pt-1 pb-6 sm:pb-7">
          {onUploadLogo && <LogoUpload title={title} logoUrl={logoUrl} onUpload={onUploadLogo} />}
          {extra && <div className="mb-7">{extra}</div>}
          <QuestionForm questions={questionsFor(scope)} answers={answers} onChange={change} flagMissing sections provenance={provenance} />
          {/* With unsaved changes, the save row stays at the bottom of the
              window while this form is on screen (pattern 21): no scrolling
              back down a long questionnaire to find it. Only Save rides
              along, so on a phone the bar stays one button high. */}
          <div className={`flex items-center gap-x-3 gap-y-3 flex-wrap mt-7 pt-5 ${dirty || busy ? 'action-bar -mx-5 sm:-mx-7 px-5 sm:px-7' : ''}`} style={{ borderTop: '1px solid rgb(var(--line-rgb) / 0.35)' }}>
            {/* Filled only while there is something to save, so a tab of
                open cards doesn't show a row of blue buttons (pattern 22). */}
            <button className={dirty || busy ? 'btn-primary' : 'btn-ghost'} onClick={save} disabled={busy || !dirty}>{busy ? 'Saving…' : 'Save changes'}</button>
            {error && <span className="text-[13px]" role="alert" style={{ color: 'var(--warning)' }}>{error}</span>}
            {savedAt && !error && <SuccessMark>Saved. Matches and analyses update a few minutes after your last change.</SuccessMark>}
          </div>
          {(answered.length > 0 || onRemove) && (
            // The secondary actions, with the destructive one last and set
            // apart from Save (patterns 19 and 20).
            <div className="flex items-center gap-x-3 gap-y-3 flex-wrap mt-3">
              {answered.length > 0 && (
                <button className="btn-ghost" onClick={confirmAll} disabled={busy} title="Marks every answer above as confirmed today; applied when you save.">
                  Confirm all answers are current
                </button>
              )}
              {onRemove && <RemoveButton onConfirm={remove} disabled={busy} what={title} />}
              {removeError && <span className="text-[13px] w-full sm:text-right" role="alert" style={{ color: 'var(--warning)' }}>{removeError}</span>}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
