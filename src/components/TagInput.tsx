import { useEffect, useRef, useState } from 'react'
import { X } from './icons'
import { closeness, fuzzyFilter } from '../lib/fuzzy'
import { neighbourOf } from './ux/focusNeighbour'

const SEARCH_THRESHOLD = 12

export default function TagInput({ tags, onAdd, onRemove, placeholder, options }: {
  tags: string[]
  onAdd: (tag: string) => void
  onRemove: (tag: string) => void
  placeholder: string
  options: string[]
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const remaining = options.filter(o => !tags.includes(o))
  // Long lists (every country, every U.S. state) are unusable as a bare
  // dropdown, so they get a type-to-filter box; short ones stay a plain list.
  const searchable = options.length > SEARCH_THRESHOLD
  // Forgiving of typos and short names ("delawre", "UK"): lib/fuzzy.ts.
  // Closest first, so Enter on "Zambia" adds Zambia, not "Gambia" one typo off.
  const available = fuzzyFilter(remaining, query, o => [o])
    .map((o, i) => ({ o, i, rank: closeness(query, o) }))
    .sort((a, b) => a.rank - b.rank || a.i - b.i)
    .map(x => x.o)

  const rootRef = useRef<HTMLDivElement>(null)
  const fieldRef = useRef<HTMLButtonElement>(null)
  // Closing from inside the menu returns the focus to the field (pattern 6).
  const close = (refocus = false) => {
    setOpen(false)
    setQuery('')
    if (refocus) fieldRef.current?.focus()
  }
  const pick = (opt: string) => {
    onAdd(opt)
    close(true)
  }
  // A press anywhere outside closes the menu.
  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) close()
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [open])
  // Up and down move between the options; Escape closes.
  const onMenuKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      close(true)
      return
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    const options = [...(rootRef.current?.querySelectorAll<HTMLElement>('[role="option"]') ?? [])]
    if (!options.length) return
    e.preventDefault()
    const at = options.indexOf(document.activeElement as HTMLElement)
    const next = e.key === 'ArrowDown' ? (at < 0 ? 0 : Math.min(at + 1, options.length - 1)) : at <= 0 ? -1 : at - 1
    if (next < 0) rootRef.current?.querySelector<HTMLElement>('input[name="option-search"]')?.focus()
    else options[next].focus()
  }

  return (
    <div ref={rootRef} className="relative">
      {/* The box is only a surface: a press anywhere on it opens the menu.
          The control is the button at its end, so the chips' × buttons are
          not nested inside another button (screen readers drop those). The
          box's focus-within ring shows where the focus is. */}
      <div
        className="field-box flex flex-wrap items-center gap-2 p-2 cursor-pointer"
        onClick={e => {
          if ((e.target as Element).closest('button')) return
          setOpen(true)
          fieldRef.current?.focus()
        }}
      >
        {tags.map(tag => (
          <span
            key={tag}
            data-chip
            className="flex items-center gap-1 pl-3 pr-1.5 py-1 text-[13px] font-medium"
            style={{
              background: 'rgb(var(--primary-rgb) / 0.10)',
              color: 'var(--primary)',
              borderRadius: 9999,
              border: '1px solid rgb(var(--primary-rgb) / 0.20)',
            }}
          >
            {tag}
            <button
              type="button"
              onClick={e => {
                e.stopPropagation()
                // Focus moves to the next chip's ×, or back to the field.
                const next = neighbourOf(e.currentTarget, '[data-chip]', rootRef.current ?? undefined)
                onRemove(tag)
                requestAnimationFrame(() => (next?.isConnected ? next : fieldRef.current)?.focus())
              }}
              aria-label={`Remove ${tag}`}
              className="hit-pad w-5 h-5 flex items-center justify-center rounded-full hover:bg-[rgb(var(--primary-rgb)/0.15)] transition-colors"
            >
              <X size={11} weight="bold" aria-hidden="true" />
            </button>
          </span>
        ))}
        <button
          ref={fieldRef}
          type="button"
          aria-haspopup="listbox"
          aria-expanded={open}
          onClick={() => setOpen(true)}
          onKeyDown={e => {
            if (e.key === 'ArrowDown') {
              e.preventDefault()
              // Already open: into the menu.
              if (open) rootRef.current?.querySelector<HTMLElement>('input[name="option-search"], [role="option"]')?.focus()
              else setOpen(true)
            } else if (e.key === 'Escape') close()
          }}
          className="field-trigger flex-1 min-w-16 self-stretch text-left text-sm cursor-pointer"
          style={{ color: 'var(--placeholder)', padding: '4px 6px' }}
        >
          {tags.length === 0 ? placeholder : 'Add…'}
        </button>
      </div>
      {open && remaining.length > 0 && (
        // Grows out of the field that opened it (pattern 6). A solid
        // surface: DESIGN.md has no blurred glass.
        <div
          onKeyDown={onMenuKey}
          className="ux-menu absolute top-full left-0 right-0 mt-1 z-50 py-2"
          style={{
            background: 'rgb(var(--surface-rgb))',
            border: '1px solid rgb(var(--line-rgb) / 0.50)',
            borderRadius: 12,
            boxShadow: 'var(--shadow-float)',
          }}
        >
          {searchable && (
            <div className="px-3 pb-2">
              <input
                // Opened by the user a moment ago: typing should filter at once.
                autoFocus
                className="glass-input-rect w-full text-sm"
                aria-label="Search options"
                name="option-search"
                autoComplete="off"
                placeholder="Type to search…"
                value={query}
                onChange={e => setQuery(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter' && available[0]) {
                    e.preventDefault()
                    pick(available[0])
                  }
                }}
              />
            </div>
          )}
          <div role="listbox" className="scrollable" style={{ maxHeight: 260, overflowY: 'auto', overscrollBehavior: 'contain' }}>
            {available.map(opt => (
              <button
                key={opt}
                type="button"
                role="option"
                aria-selected={false}
                className="w-full text-left px-4 py-2 text-sm hover:bg-sky-50 transition-colors"
                style={{ color: 'var(--text-600)' }}
                onClick={() => pick(opt)}
              >
                {opt}
              </button>
            ))}
            {available.length === 0 && (
              <div className="px-4 py-2 text-sm" style={{ color: 'var(--text-400)' }}>No matches</div>
            )}
          </div>
          <button
            type="button"
            className="w-full text-left px-4 py-2 text-xs border-t hover:bg-sky-50 transition-colors"
            style={{ color: 'var(--text-400)', borderColor: 'rgb(var(--line-rgb) / 0.30)' }}
            onClick={() => close(true)}
          >
            Close
          </button>
        </div>
      )}
    </div>
  )
}
