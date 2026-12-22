import { describe, expect, it } from 'vitest'
import { RECENT_LIMIT, recentPath, withRecent, withRestored, withoutRecent, type RecentItem } from '../../src/lib/recent'

const dev = (id: string): RecentItem => ({ kind: 'development', id, title: `Development ${id}` })

describe('withRecent', () => {
  it('puts the newest first', () => {
    expect(withRecent([dev('a')], dev('b')).map(i => i.id)).toEqual(['b', 'a'])
  })
  it('moves an item already there to the front instead of repeating it', () => {
    expect(withRecent([dev('a'), dev('b'), dev('c')], dev('c')).map(i => i.id)).toEqual(['c', 'a', 'b'])
  })
  it('tells a fund and a development with the same id apart', () => {
    const list = withRecent([dev('x')], { kind: 'fund', id: 'x', title: 'Fund X' })
    expect(list).toHaveLength(2)
  })
  it('keeps at most the limit', () => {
    let list: RecentItem[] = []
    for (let i = 0; i < RECENT_LIMIT + 3; i++) list = withRecent(list, dev(String(i)))
    expect(list).toHaveLength(RECENT_LIMIT)
    expect(list[0].id).toBe(String(RECENT_LIMIT + 2))
  })
})

describe('withoutRecent', () => {
  it('drops one item', () => {
    expect(withoutRecent([dev('a'), dev('b')], 'development', 'a').map(i => i.id)).toEqual(['b'])
  })
})

describe('withRestored', () => {
  it('puts the cleared list back behind anything opened since, without repeats', () => {
    expect(withRestored([dev('n'), dev('b')], [dev('a'), dev('b'), dev('c')]).map(i => i.id)).toEqual(['n', 'b', 'a', 'c'])
  })
  it('keeps at most the limit', () => {
    const cleared = Array.from({ length: RECENT_LIMIT }, (_, i) => dev(String(i)))
    expect(withRestored([dev('new')], cleared)).toHaveLength(RECENT_LIMIT)
  })
})

describe('recentPath', () => {
  it('links to the screen the item came from', () => {
    expect(recentPath(dev('r1'))).toBe('/developments/r1')
    expect(recentPath({ kind: 'fund', id: 'f1', title: 'F' })).toBe('/funds/f1')
    expect(recentPath({ kind: 'company', id: 'c1', title: 'C' })).toBe('/companies/c1')
  })
})
