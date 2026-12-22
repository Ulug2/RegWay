import { describe, expect, it } from 'vitest'
import { withPutBack, withPutBackEach } from '../../src/lib/putBack'

const a = { id: 'a' }
const b = { id: 'b' }
const c = { id: 'c' }
const d = { id: 'd' }

describe('withPutBack', () => {
  it('puts back only the one item, keeping removals made meanwhile', () => {
    // A was dismissed (failed); B was dismissed meanwhile (succeeded).
    expect(withPutBack([a, b, c], [c], 'a')).toEqual([a, c])
  })

  it('returns it to its old place, with new arrivals on top', () => {
    expect(withPutBack([a, b, c], [d, a, c], 'b')).toEqual([d, a, b, c])
  })

  it('changes nothing when the item is already listed or was never there', () => {
    const now = [a, b]
    expect(withPutBack([a, b], now, 'a')).toBe(now)
    expect(withPutBack([a], now, 'z')).toBe(now)
  })

  it('falls back to the old list when nothing is listed now', () => {
    expect(withPutBack([a], null, 'a')).toEqual([a])
  })
})

describe('withPutBackEach', () => {
  it('puts it back into each list it was in, and only those', () => {
    const before = { f1: [a, b], f2: [b, c], f3: [d] }
    const now = { f1: [a], f2: [c], f3: [] }
    expect(withPutBackEach(before, now, 'b')).toEqual({ f1: [a, b], f2: [b, c], f3: [] })
  })
})
