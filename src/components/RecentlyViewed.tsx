import { useState } from 'react'
import { clearRecent, readRecent, recentPath, restoreRecent, type RecentItem } from '../lib/recent'
import { showToast } from './ux/Toast'
import RouteLink from './RouteLink'

// Pattern 30: what was opened lately, one tap away. On the dashboard's
// opening view only (with a level open, the list is what matters). Nothing
// at all until something has been opened.

const KIND: Record<RecentItem['kind'], string> = { development: 'Development', fund: 'Fund', company: 'Company' }
const SHOWN = 4

export default function RecentlyViewed() {
  const [items, setItems] = useState(readRecent)
  if (items.length === 0) return null
  return (
    <section aria-labelledby="recent-heading" className="mt-8">
      <div className="flex items-baseline justify-between mb-2">
        <h2 id="recent-heading" className="section-label">Recently viewed</h2>
        <button
          className="link text-[13px]"
          onClick={() => {
            // One click, so it can be taken back (pattern 14, undo form).
            const cleared = items
            clearRecent()
            setItems([])
            showToast({ message: 'Viewing history cleared.', action: { label: 'Undo', run: () => setItems(restoreRecent(cleared)) } })
          }}
        >
          Clear history
        </button>
      </div>
      <ul className="rows">
        {items.slice(0, SHOWN).map(item => (
          <li key={`${item.kind}:${item.id}`}>
            <RouteLink
              to={recentPath(item)}
              className="flex items-baseline gap-3 py-2.5 -mx-2 px-2 rounded-lg transition-ui hover:bg-[var(--hover-tint)] min-h-[44px]"
            >
              <span className="text-sm font-medium truncate flex-1 min-w-0" style={{ color: 'var(--text-900)' }}>{item.title}</span>
              <span className="text-[13px] shrink-0" style={{ color: 'var(--text-400)' }}>{KIND[item.kind]}</span>
            </RouteLink>
          </li>
        ))}
      </ul>
    </section>
  )
}
