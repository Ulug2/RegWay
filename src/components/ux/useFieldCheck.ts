import { useState } from 'react'

// Pattern 27: a field is checked when the person leaves it, not while they
// type it the first time. Once it has been shown wrong, it is re-checked
// as they type, so the message goes the moment it is fixed. A field left
// empty on the way past isn't scolded; submitting checks everything.
//
//   const email = useFieldCheck(emailProblem)
//   <input aria-invalid={!!email.error} aria-describedby={email.error ? 'x-error' : undefined}
//          onBlur={e => email.blur(e.target.value)} onChange={e => { set(e.target.value); email.change(e.target.value) }} />
//   {email.error && <p id="x-error" className="field-error">{email.error}</p>}
//   on submit: if (!email.check(value)) { focus the field; return }

export function useFieldCheck(problem: (value: string) => string | null) {
  const [error, setError] = useState<string | null>(null)
  return {
    error,
    blur: (value: string) => setError(value.trim() ? problem(value) : null),
    change: (value: string) => {
      if (error) setError(problem(value))
    },
    // On submit: checks now, empty included. True when the value is fine.
    check: (value: string) => {
      const found = problem(value)
      setError(found)
      return !found
    },
    reset: () => setError(null),
  }
}
