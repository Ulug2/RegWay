import { useState } from 'react'
import { applyFeedFilter, DEFAULT_FILTER, searchableText } from '../lib/feedFilter'
import { suggest } from '../lib/fuzzy'
import { emailProblem } from '../lib/validate'
import { US_STATES } from '../lib/questionnaire'
import type { MatchedRegulation } from '../lib/types'
import PageHeader from '../components/PageHeader'
import ThemeToggle from '../components/ThemeToggle'
import TagInput from '../components/TagInput'
import SuccessMark from '../components/ux/SuccessMark'
import ProgressButton from '../components/ux/ProgressButton'
import HoldToConfirm from '../components/ux/HoldToConfirm'
import IconSwap from '../components/ux/IconSwap'
import { useFieldCheck } from '../components/ux/useFieldCheck'
import { Check, Copy, Trash } from '../components/icons'
import { MOTION } from '../lib/motion'

// Development only: every UX primitive in one place, to click, hold, tab
// through and check in both themes and with reduced motion. main.tsx
// mounts this at /ux-playbook when import.meta.env.DEV is true; a
// production build drops it. The rules are in docs/ux-ui-playbook.md.

const wait = (ms: number) => new Promise(r => setTimeout(r, ms))

const SAMPLE = [
  { id: '1', title: 'SEC adopts amendments to Form PF reporting', agency: 'Securities and Exchange Commission', summary: 'Large private fund advisers report more events.', category: 'regulatory' },
  { id: '2', title: 'Treasury expands Russia sanctions', agency: 'Office of Foreign Assets Control', summary: 'New designations of suppliers and banks.', category: 'geopolitical' },
  { id: '3', title: 'Cybersecurity incident disclosure guidance', agency: 'Securities and Exchange Commission', summary: 'Material incidents within four business days.', category: 'regulatory' },
] as unknown as MatchedRegulation[]

function Section({ n, title, note, children }: { n: string; title: string; note: string; children: React.ReactNode }) {
  return (
    <section className="glass-card p-6 sm:p-7">
      <div className="flex items-baseline gap-3 mb-1">
        <span className="mono text-[13px]" style={{ color: 'var(--text-400)' }}>{n}</span>
        <h2 className="text-base font-semibold" style={{ color: 'var(--text-900)' }}>{title}</h2>
      </div>
      <p className="text-[13px] mb-5" style={{ color: 'var(--text-400)', lineHeight: 1.6 }}>{note}</p>
      {children}
    </section>
  )
}

export default function UxPlaybook() {
  const [saved, setSaved] = useState(0)
  const [fail, setFail] = useState(false)
  const [copied, setCopied] = useState(false)
  const [removed, setRemoved] = useState(0)
  const [tags, setTags] = useState<string[]>([])
  const [query, setQuery] = useState('sanctons')
  const [email, setEmail] = useState('')
  const check = useFieldCheck(emailProblem)
  const [dirty, setDirty] = useState(false)

  const filter = { ...DEFAULT_FILTER, query }
  const found = applyFeedFilter(SAMPLE, filter)
  const better = found.length === 0 ? suggest(query, SAMPLE.map(searchableText)) : null

  return (
    <div className="min-h-[100dvh]">
      <PageHeader>
        <ThemeToggle />
      </PageHeader>
      <main className="max-w-2xl mx-auto px-5 sm:px-8 py-10 space-y-6">
        <div>
          <h1 className="text-[28px] font-semibold" style={{ color: 'var(--text-900)', letterSpacing: '-0.035em' }}>UX playbook</h1>
          <p className="text-[15px] mt-2" style={{ color: 'var(--text-400)' }}>
            Development only. Each primitive, with its pattern number from docs/ux-ui-playbook.md.
          </p>
        </div>

        <Section n="1" title="Success mark" note="An instant save: a check draws and pulses once beside what happened.">
          <div className="flex items-center gap-4 flex-wrap">
            <button className="btn-primary" onClick={() => setSaved(s => s + 1)}>Save</button>
            {saved > 0 && <SuccessMark key={saved}>Saved.</SuccessMark>}
          </div>
        </Section>

        <Section n="2" title="Button to progress" note="Slow work: the button is its own progress bar, then a check with the next label. A failure shakes.">
          <div className="flex items-center gap-4 flex-wrap">
            <ProgressButton
              onRun={async () => {
                await wait(1800)
                if (fail) throw new Error('failed')
              }}
              label="Upload logo"
              busyLabel="Uploading…"
              doneLabel="Change logo"
            />
            <label className="flex items-center gap-2 text-[13px]" style={{ color: 'var(--text-600)' }}>
              <input type="checkbox" checked={fail} onChange={e => setFail(e.target.checked)} /> Make it fail
            </label>
          </div>
        </Section>

        <Section n="3" title="Icon crossfade" note="Copy becomes a check in the same slot; nothing beside it moves. The theme toggle's sun and moon do the same (10: its knob squashes).">
          <div className="flex items-center gap-4">
            <button
              className="btn-tool"
              onClick={() => {
                setCopied(true)
                setTimeout(() => setCopied(false), MOTION.confirm)
              }}
            >
              <IconSwap showOn={copied} on={<Check size={14} weight="bold" />} off={<Copy size={14} />} />
              <span role="status">{copied ? 'Copied' : 'Copy'}</span>
            </button>
            <ThemeToggle />
          </div>
        </Section>

        <Section n="14" title="Hold to confirm" note="For what can't be undone. Hold a second (or hold Space/Enter); let go early and nothing happens.">
          <div className="flex items-center gap-4 flex-wrap">
            <HoldToConfirm label="Hold to remove Example Fund" onConfirm={() => setRemoved(r => r + 1)}>
              <Trash size={15} aria-hidden="true" />
              Hold to Remove
            </HoldToConfirm>
            {removed > 0 && <SuccessMark key={removed}>Removed ({removed}).</SuccessMark>}
          </div>
        </Section>

        <Section n="6 · 25" title="Menu from its field, forgiving search" note="The menu grows out of the field. Try “delawre” or “texsa”.">
          <TagInput tags={tags} onAdd={t => setTags([...tags, t])} onRemove={t => setTags(tags.filter(x => x !== t))} placeholder="Select…" options={US_STATES} />
        </Section>

        <Section n="25" title="Forgiving list search" note="Typos, short names (SEC, OFAC) and plurals still find things; nothing found offers a spelling that would.">
          <input className="glass-input-rect" type="search" aria-label="Search sample developments" value={query} onChange={e => setQuery(e.target.value)} />
          <ul className="rows mt-3">
            {found.map(r => (
              <li key={r.id} className="py-2 text-sm" style={{ color: 'var(--text-900)' }}>{r.title}</li>
            ))}
          </ul>
          {found.length === 0 && (
            <p className="text-sm mt-3" style={{ color: 'var(--text-400)' }}>
              Nothing matches.{' '}
              {better && (
                <button className="link" onClick={() => setQuery(better)}>
                  Did you mean {better}?
                </button>
              )}
            </p>
          )}
        </Section>

        <Section n="27" title="Inline validation" note="Checked on leaving the field, re-checked while fixing it. Empty on the way past is not scolded.">
          <label htmlFor="demo-email" className="block text-[13px] font-medium mb-1.5" style={{ color: 'var(--text-600)' }}>Email</label>
          <input
            id="demo-email"
            type="email"
            className="glass-input-rect"
            value={email}
            onChange={e => {
              setEmail(e.target.value)
              check.change(e.target.value)
            }}
            onBlur={e => check.blur(e.target.value)}
            aria-invalid={!!check.error}
            aria-describedby={check.error ? 'demo-email-error' : undefined}
            placeholder="you@firm.com"
          />
          {check.error && <p id="demo-email-error" className="field-error">{check.error}</p>}
        </Section>

        <Section n="21" title="Sticky save row" note="With unsaved changes, a long form's save row stays at the bottom of the window while the form is on screen.">
          <div className="space-y-3">
            {Array.from({ length: 14 }, (_, i) => (
              <input key={i} className="glass-input-rect" aria-label={`Field ${i + 1}`} placeholder={`Field ${i + 1}`} onChange={() => setDirty(true)} />
            ))}
          </div>
          <div className={`flex gap-3 mt-6 pt-5 ${dirty ? 'action-bar -mx-6 sm:-mx-7 px-6 sm:px-7' : ''}`} style={{ borderTop: '1px solid rgb(var(--line-rgb) / 0.35)' }}>
            <button className="btn-primary" disabled={!dirty} onClick={() => setDirty(false)}>Save changes</button>
          </div>
        </Section>
      </main>
    </div>
  )
}
