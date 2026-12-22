// A control that removes its own row (a card's ×, a chat's trash, a fund's
// Remove) would drop the keyboard's focus to the top of the page. These
// find the row after it, or the one before if it was the last, so focus
// can move there once the row has gone.

// The first control of the neighbouring row, found before the row goes.
// `within` keeps the search inside one list when a page has several.
export function neighbourOf(control: Element, rowSelector: string, within: ParentNode = document): HTMLElement | null {
  const row = control.closest(rowSelector)
  if (!row) return null
  const rows = Array.from(within.querySelectorAll(rowSelector))
  const i = rows.indexOf(row)
  return (rows[i + 1] ?? rows[i - 1])?.querySelector<HTMLElement>('button:not(:disabled), a[href]') ?? null
}

// For a row removed at once: focus moves after the list re-renders.
export function focusNeighbour(control: Element, rowSelector: string) {
  const target = neighbourOf(control, rowSelector)
  if (target) requestAnimationFrame(() => target.isConnected && target.focus())
}
