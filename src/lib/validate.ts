// Field checks that say what to fix (pattern 27, docs/ux-ui-playbook.md).
// Each returns null when the value is fine, otherwise one sentence the
// person can act on. Pure, so the screens and the tests share them.

// Deliberately loose: the server is the real judge of an address. This
// only catches what is plainly not one yet.
export function emailProblem(value: string): string | null {
  const email = value.trim()
  if (!email) return 'Enter your email address.'
  if (/\s/.test(email)) return 'An email address has no spaces.'
  const at = email.indexOf('@')
  if (at < 0) return 'An email address needs an @, like name@firm.com.'
  if (at === 0) return 'Add the part before the @, like name@firm.com.'
  if (email.indexOf('@', at + 1) >= 0) return 'An email address has only one @.'
  const domain = email.slice(at + 1)
  if (!domain) return 'Add the part after the @, like firm.com.'
  if (!/^[^.]+(\.[^.]+)*\.[a-z]{2,}$/i.test(domain)) return `Check the part after the @: “${domain}” should look like firm.com.`
  return null
}
