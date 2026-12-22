import { useEffect, useRef, useState } from 'react'
import { MOTION } from '../../lib/motion'
import { CheckMark } from './SuccessMark'

// Pattern 2: for an action whose work takes a while (an upload, an AI
// re-check). The button becomes its own progress bar while the work runs,
// refuses a second press, then shows a check with the label for what comes
// next ("Upload logo" → "Change logo"), not the label it started with. On
// failure it shakes and returns to its label; the caller shows why.

type State = 'idle' | 'busy' | 'done'

interface ProgressButtonProps {
  // Resolves when the work is done; rejects when it failed.
  onRun: () => Promise<unknown>
  label: React.ReactNode
  busyLabel: React.ReactNode
  // What the button says once the work has succeeded. Omit when success
  // replaces the button altogether (the caller swaps the view).
  doneLabel?: React.ReactNode
  className?: string
  disabled?: boolean
}

export default function ProgressButton({ onRun, label, busyLabel, doneLabel, className = 'btn-primary', disabled }: ProgressButtonProps) {
  const [state, setState] = useState<State>('idle')
  const [shake, setShake] = useState(false)
  const mounted = useRef(true)
  useEffect(() => () => void (mounted.current = false), [])

  const run = async () => {
    if (state === 'busy') return
    setState('busy')
    try {
      await onRun()
      if (!mounted.current) return
      setState('done')
      window.setTimeout(() => mounted.current && setState('idle'), MOTION.confirm)
    } catch {
      if (!mounted.current) return
      setState('idle')
      setShake(true)
    }
  }

  return (
    <button
      type="button"
      className={`${className} ux-progress ${shake ? 'ux-shake' : ''}`}
      data-state={state}
      aria-busy={state === 'busy'}
      disabled={disabled || state === 'busy'}
      onClick={run}
      onAnimationEnd={() => setShake(false)}
    >
      {state === 'busy' ? (
        busyLabel
      ) : state === 'done' && doneLabel ? (
        <>
          <CheckMark />
          {doneLabel}
        </>
      ) : (
        label
      )}
    </button>
  )
}
