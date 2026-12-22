// Pattern 3: an icon that changes with state (copy → check, sun → moon)
// crossfades with a little scale and blur in the same slot, so nothing
// beside it moves. Both icons stay rendered; only one is shown.

export default function IconSwap({ on, off, showOn, className = '' }: { on: React.ReactNode; off: React.ReactNode; showOn: boolean; className?: string }) {
  return (
    <span className={`ux-swap ${className}`} aria-hidden="true">
      <span data-shown={!showOn} className="inline-flex">{off}</span>
      <span data-shown={showOn} className="inline-flex">{on}</span>
    </span>
  )
}
