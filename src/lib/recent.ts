// Recently viewed (pattern 30, docs/ux-ui-playbook.md): the developments,
// funds and companies opened lately, newest first, so the dashboard can
// take someone back in one tap. Kept in the response cache (lib/cache.ts),
// which is bound to the signed-in user and wiped on sign-out, so one
// person's history is never shown to another on a shared computer.

import { detailPath, entityPath } from './router'
import { readCache, writeCache, dropCache } from './cache'

export interface RecentItem {
  kind: 'development' | 'fund' | 'company'
  id: string
  title: string
}

export const RECENT_KEY = 'recent:v1'
export const RECENT_LIMIT = 8

const same = (a: RecentItem, b: RecentItem) => a.kind === b.kind && a.id === b.id

// Pure: the list with `item` moved (or added) to the front, capped.
export function withRecent(list: RecentItem[], item: RecentItem, limit = RECENT_LIMIT): RecentItem[] {
  return [item, ...list.filter(other => !same(other, item))].slice(0, limit)
}

// Pure: the list without one item (it was dismissed or deleted).
export function withoutRecent(list: RecentItem[], kind: RecentItem['kind'], id: string): RecentItem[] {
  return list.filter(item => !(item.kind === kind && item.id === id))
}

export function readRecent(): RecentItem[] {
  const list = readCache<RecentItem[]>(RECENT_KEY)
  return Array.isArray(list) ? list : []
}

export function recordRecent(item: RecentItem): void {
  if (!item.id || !item.title.trim()) return
  writeCache(RECENT_KEY, withRecent(readRecent(), { ...item, title: item.title.trim() }))
}

export function forgetRecent(kind: RecentItem['kind'], id: string): void {
  const list = readRecent()
  const next = withoutRecent(list, kind, id)
  if (next.length !== list.length) writeCache(RECENT_KEY, next)
}

export function clearRecent(): void {
  dropCache(RECENT_KEY)
}

// Undo for clearRecent: the cleared list comes back behind anything
// opened since, without duplicates, at most RECENT_LIMIT kept.
export function withRestored(now: RecentItem[], cleared: RecentItem[], limit = RECENT_LIMIT): RecentItem[] {
  const isNew = (item: RecentItem) => !now.some(n => n.kind === item.kind && n.id === item.id)
  return [...now, ...cleared.filter(isNew)].slice(0, limit)
}

export function restoreRecent(cleared: RecentItem[]): RecentItem[] {
  const next = withRestored(readRecent(), cleared)
  writeCache(RECENT_KEY, next)
  return next
}

export const recentPath = (item: RecentItem) => (item.kind === 'development' ? detailPath(item.id) : entityPath({ type: item.kind, id: item.id }))
