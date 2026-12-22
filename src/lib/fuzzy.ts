// Forgiving search (pattern 25, docs/ux-ui-playbook.md), without a library:
// the lists searched here are tens to a few hundred items.
//
// A query matches when every one of its words is found in the text:
//   - exactly, ignoring case, accents and punctuation ("societe" finds
//     "Société", "form-pf" finds "Form PF");
//   - as the start of a word, or with a typo or two ("sanctons" finds
//     "sanctions", "delawre" finds "Delaware");
//   - in singular or plural ("sanctions" finds "sanction");
//   - by a regulator's short name or full name ("SEC" finds "Securities and
//     Exchange Commission", and the other way round).
// suggest() offers a "did you mean" when nothing matches.

// Lower case, no accents, punctuation as spaces, single spaces. Letters
// of any script are kept: "санкции" and "制裁" are searched, not dropped.
export function normalize(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}

// Regulators and terms people write either way. Each group is one thing.
const SAME: string[][] = [
  ['sec', 'securities and exchange commission'],
  ['cftc', 'commodity futures trading commission'],
  ['ftc', 'federal trade commission'],
  ['doj', 'department of justice', 'justice department'],
  ['ofac', 'office of foreign assets control'],
  ['finra', 'financial industry regulatory authority'],
  ['fca', 'financial conduct authority'],
  ['esma', 'european securities and markets authority'],
  ['irs', 'internal revenue service'],
  ['epa', 'environmental protection agency'],
  ['fdic', 'federal deposit insurance corporation'],
  ['occ', 'office of the comptroller of the currency'],
  ['cfius', 'committee on foreign investment in the united states'],
  ['bis', 'bureau of industry and security'],
  ['fincen', 'financial crimes enforcement network'],
  ['eu', 'european union'],
  ['uk', 'united kingdom'],
  ['us', 'usa', 'united states'],
  ['aml', 'anti money laundering'],
  ['kyc', 'know your customer'],
  ['esg', 'environmental social and governance'],
  ['pe', 'private equity'],
  ['gp', 'general partner'],
  ['lp', 'limited partner'],
]
const GROUP = new Map<string, string[]>()
for (const group of SAME) for (const name of group) GROUP.set(name, group)

// Edit distance (a swapped pair of letters counts as one typo), giving up
// and returning max + 1 as soon as it can't be <= max.
export function distance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1
  let before: number[] = []
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const row = [i]
    let best = i
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      let v = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + cost)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, before[j - 2] + 1)
      row.push(v)
      if (v < best) best = v
    }
    if (best > max) return max + 1
    before = prev
    prev = row
  }
  return prev[b.length]
}

// How many typos a word of this length may have. Short words must be exact:
// "sec" one letter off is a different word.
const allowance = (word: string) => (word.length >= 8 ? 2 : word.length >= 4 ? 1 : 0)

const singular = (word: string) => (word.length > 4 && word.endsWith('s') && !word.endsWith('ss') ? word.slice(0, -1) : word)

// One query word against prepared text.
function wordMatches(word: string, text: string, words: string[]): boolean {
  if (text.includes(word)) return true
  const group = GROUP.get(word)
  if (group && group.some(name => ` ${text} `.includes(` ${name} `))) return true
  const single = singular(word)
  if (single !== word && text.includes(single)) return true
  const max = allowance(word)
  if (max === 0) return false
  return words.some(w => {
    if (distance(word, w, max) <= max) return true
    // Still typing: the query word against the start of a longer word.
    return w.length > word.length && distance(word, w.slice(0, word.length), max) <= max
  })
}

// Prepared once per item, then checked against many queries.
export interface Searchable {
  text: string
  words: string[]
}
export function prepare(...parts: (string | null | undefined)[]): Searchable {
  const text = normalize(parts.filter(Boolean).join(' '))
  return { text, words: [...new Set(text.split(' ').filter(Boolean))] }
}

// Whether every word of the query is found (see the top of the file).
// An empty query matches everything.
export function matches(query: string, item: Searchable): boolean {
  const q = normalize(query)
  if (!q) return true
  // A known multi-word name typed in full ("securities and exchange
  // commission") also counts as its short form.
  const group = GROUP.get(q)
  if (group && group.some(name => ` ${item.text} `.includes(` ${name} `))) return true
  return q.split(' ').every(word => wordMatches(word, item.text, item.words))
}

// How close an item's text is to the query, for ordering a filtered list
// where the first item is picked with Enter: 0 the same, 1 starts with it,
// 2 contains it, 3 only a typo or short-name match.
export function closeness(query: string, text: string): number {
  const q = normalize(query)
  const t = normalize(text)
  if (t === q) return 0
  if (t.startsWith(q)) return 1
  return t.includes(q) ? 2 : 3
}

export function fuzzyFilter<T>(items: T[], query: string, text: (item: T) => (string | null | undefined)[]): T[] {
  if (!normalize(query)) return items
  return items.filter(item => matches(query, prepare(...text(item))))
}

// "Did you mean …?" when a query found nothing: each word that matches no
// item, replaced by the closest word in the items (up to a third of its
// letters off). Null when there is nothing better to offer.
export function suggest(query: string, items: Searchable[]): string | null {
  const q = normalize(query)
  if (!q) return null
  const vocabulary = new Set(items.flatMap(i => i.words).filter(w => w.length > 2))
  let changed = false
  const fixed = q.split(' ').map(word => {
    if (items.some(i => wordMatches(word, i.text, i.words))) return word
    const max = Math.max(1, Math.floor(word.length / 3))
    let best: string | null = null
    let bestD = max + 1
    for (const w of vocabulary) {
      const d = distance(word, w, max)
      if (d < bestD || (d === bestD && best !== null && w.length < best.length)) {
        best = w
        bestD = d
      }
    }
    if (best && best !== word) changed = true
    return best ?? word
  })
  if (!changed) return null
  const suggestion = fixed.join(' ')
  // Only worth offering if it would find something.
  return items.some(i => matches(suggestion, i)) ? suggestion : null
}
