// Motion tokens for code: the same values as the custom properties at the
// top of src/index.css (keep the two in step). Timers that must agree with
// a CSS animation (the hold on a destructive button, how long a success
// mark stays) read these; nothing hard-codes a duration of its own.
// docs/ux-ui-playbook.md says which pattern uses which.

export const MOTION = {
  // High-frequency controls (tabs, chips, filters, navigation): pattern 18.
  instant: 100,
  fast: 150,
  base: 200,
  slow: 280,
  // Press and hold before a destructive action fires (pattern 14).
  hold: 1000,
  // How fast an early release drains the hold back.
  drain: 220,
  // How long a success mark or "Copied" stays before settling (pattern 1, 3).
  confirm: 1600,
  // How long an Undo stays offered after a removal (pattern 14, undo form).
  // Paused while the pointer or focus is on it.
  undo: 6000,
  // The longest a response may take before it needs a visible state of its
  // own (pattern 4, the Doherty threshold).
  doherty: 400,
} as const

// True when the person has asked their device for less motion. Feedback
// still happens; it just doesn't move.
export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}
