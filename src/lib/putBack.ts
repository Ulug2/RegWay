// Optimistic removal (pattern 4) undone for one item: it goes back in its
// old place in the list as it is now. Everything else in `now` stays as it
// is, so other removals and reloads made meanwhile are kept.
export function withPutBack<T extends { id: string }>(before: T[] | null | undefined, now: T[] | null | undefined, id: string): T[] | null | undefined {
  const item = before?.find(x => x.id === id)
  if (!item || !now) return now ?? before
  if (now.some(x => x.id === id)) return now
  // Back in its old place; anything that arrived meanwhile stays on top.
  const order = new Map(before!.map((x, i) => [x.id, i]))
  return [...now, item].sort((x, y) => (order.get(x.id) ?? -1) - (order.get(y.id) ?? -1))
}

// The same for lists kept per fund or company: back into each list it was in.
export function withPutBackEach<T extends { id: string }>(before: Record<string, T[]>, now: Record<string, T[]>, id: string): Record<string, T[]> {
  const next = { ...now }
  for (const [key, list] of Object.entries(before)) {
    if (list.some(x => x.id === id)) next[key] = withPutBack(list, now[key], id) ?? list
  }
  return next
}
