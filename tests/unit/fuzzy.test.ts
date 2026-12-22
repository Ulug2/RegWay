import { describe, expect, it } from 'vitest'
import { closeness, distance, fuzzyFilter, matches, normalize, prepare, suggest } from '../../src/lib/fuzzy'

describe('normalize', () => {
  it('drops case, accents and punctuation', () => {
    expect(normalize('  Société Générale — Form-PF! ')).toBe('societe generale form pf')
  })

  it('keeps letters of other scripts, so searching them still filters', () => {
    expect(normalize('Санкции, 制裁!')).toBe('санкции 制裁')
    const items = [{ t: 'Новые санкции' }, { t: 'Form PF' }]
    expect(fuzzyFilter(items, 'санкции', i => [i.t])).toEqual([{ t: 'Новые санкции' }])
  })
})

describe('closeness', () => {
  it('ranks the same text, then a prefix, then a contained word, then a typo', () => {
    expect(closeness('zambia', 'Zambia')).toBe(0)
    expect(closeness('zam', 'Zambia')).toBe(1)
    expect(closeness('bia', 'Zambia')).toBe(2)
    expect(closeness('zambia', 'Gambia')).toBe(3)
  })
})

describe('distance', () => {
  it('counts edits and treats a swapped pair as one', () => {
    expect(distance('sanctons', 'sanctions', 2)).toBe(1)
    expect(distance('santcions', 'sanctions', 2)).toBe(1)
    expect(distance('kitten', 'sitting', 3)).toBe(3)
  })
  it('gives up past the limit', () => {
    expect(distance('abc', 'xyzxyz', 1)).toBe(2)
    expect(distance('alpha', 'omega', 1)).toBe(2)
  })
})

describe('matches', () => {
  const item = prepare('Treasury expands Russia sanctions', 'Office of Foreign Assets Control', 'Delaware fund holds a Russian supplier')

  it('matches an empty query', () => {
    expect(matches('  ', item)).toBe(true)
  })
  it('needs every word', () => {
    expect(matches('russia sanctions', item)).toBe(true)
    expect(matches('russia tariffs', item)).toBe(false)
  })
  it('forgives a typo in a longer word', () => {
    expect(matches('sanctons', item)).toBe(true)
    expect(matches('delawre', item)).toBe(true)
    expect(matches('tresaury', item)).toBe(true)
  })
  it('keeps short words exact', () => {
    expect(matches('rus', item)).toBe(true)
    expect(matches('ruz', item)).toBe(false)
  })
  it('matches the start of a word being typed, with a typo', () => {
    expect(matches('sancti', item)).toBe(true)
    expect(matches('sanxti', item)).toBe(true)
  })
  it('matches singular and plural', () => {
    expect(matches('suppliers', item)).toBe(true)
  })
  it('knows a regulator by its short or full name', () => {
    expect(matches('ofac', item)).toBe(true)
    expect(matches('OFAC russia', item)).toBe(true)
    const sec = prepare('SEC adopts amendments to Form PF')
    expect(matches('securities and exchange commission', sec)).toBe(true)
  })
})

describe('fuzzyFilter', () => {
  it('returns everything for an empty query and filters otherwise', () => {
    const items = [{ name: 'Delaware' }, { name: 'Texas' }]
    expect(fuzzyFilter(items, '', i => [i.name])).toHaveLength(2)
    expect(fuzzyFilter(items, 'delawre', i => [i.name])).toEqual([{ name: 'Delaware' }])
  })
})

describe('suggest', () => {
  const items = [prepare('Beneficial ownership reporting rule'), prepare('Cybersecurity incident disclosure')]
  it('offers the closest words that would find something', () => {
    expect(matches('cbyresecurty', items[1])).toBe(false)
    expect(suggest('cbyresecurty disclosure', items)).toBe('cybersecurity disclosure')
  })
  it('offers nothing when the query already matches or nothing is close', () => {
    expect(suggest('beneficial', items)).toBeNull()
    expect(suggest('zzzz', items)).toBeNull()
  })
})
