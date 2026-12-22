// Pattern 1 (docs/ux-ui-playbook.md): a saved, sent or copied action is
// confirmed by a check that draws itself and pulses once, beside the words
// that say what happened. Announced politely to screen readers. For instant
// actions; an action whose work takes a while uses ProgressButton instead
// (one success signal per action, never both).

export function CheckMark() {
  return (
    <span className="ux-check" aria-hidden="true">
      <svg width="11" height="11" viewBox="0 0 12 12" fill="none">
        <path d="M2.5 6.4 4.9 8.7 9.5 3.6" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  )
}

export default function SuccessMark({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <span role="status" className={`inline-flex items-center gap-2 text-[13px] font-medium ${className}`} style={{ color: 'var(--primary)' }}>
      <CheckMark />
      <span>{children}</span>
    </span>
  )
}
