import { useEffect, useRef, useState } from 'react'
import { MOTION } from '../../lib/motion'

// Pattern 14: a destructive action fires only after the button has been
// held for MOTION.hold. The fill starts on press (feedback is instant,
// pattern 4); letting go early drains it and nothing happens. Space or
// Enter held down does the same from the keyboard. Replaces "Are you
// sure?" steps for actions that can't be undone. Never for anything that
// can be undone: those act at once.
//
// Screen readers in browse mode send a bare click, with no press before
// it, so there is nothing to hold: for them the first click arms the
// button ("Press again to confirm") and a second one within a few seconds
// confirms.

interface HoldToConfirmProps {
  onConfirm: () => void
  children: React.ReactNode
  // Says what holding does, for screen readers and as the tooltip.
  label: string
  disabled?: boolean
  className?: string
}

export default function HoldToConfirm({ onConfirm, children, label, disabled, className = 'btn-ghost' }: HoldToConfirmProps) {
  const [holding, setHolding] = useState(false)
  // Let go too soon (or just clicked): the button says how it works.
  const [hint, setHint] = useState(false)
  const timer = useRef<number | null>(null)
  const hintTimer = useRef<number | null>(null)
  // When the last press (pointer or key) began or ended: a click soon after
  // belongs to it. A click with none before it came from assistive tech.
  const lastPress = useRef(0)
  const [armed, setArmed] = useState(false)
  const armTimer = useRef<number | null>(null)
  const disarm = () => {
    if (armTimer.current !== null) window.clearTimeout(armTimer.current)
    armTimer.current = null
    setArmed(false)
  }

  const cancel = () => {
    lastPress.current = Date.now()
    if (timer.current !== null) {
      window.clearTimeout(timer.current)
      setHint(true)
      if (hintTimer.current !== null) window.clearTimeout(hintTimer.current)
      hintTimer.current = window.setTimeout(() => setHint(false), MOTION.confirm)
    }
    timer.current = null
    setHolding(false)
  }
  const start = () => {
    if (disabled || timer.current !== null) return
    lastPress.current = Date.now()
    disarm()
    setHolding(true)
    timer.current = window.setTimeout(() => {
      timer.current = null
      setHolding(false)
      onConfirm()
    }, MOTION.hold)
  }
  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current)
      if (hintTimer.current !== null) window.clearTimeout(hintTimer.current)
      if (armTimer.current !== null) window.clearTimeout(armTimer.current)
    },
    [],
  )

  return (
    <button
      type="button"
      className={`${className} ux-hold ${holding ? 'is-holding' : ''}`}
      disabled={disabled}
      aria-label={armed ? `${label}: press again to confirm` : label}
      title={label}
      onPointerDown={e => {
        if (e.button !== 0) return
        e.currentTarget.setPointerCapture?.(e.pointerId)
        start()
      }}
      onPointerUp={cancel}
      onPointerCancel={cancel}
      onLostPointerCapture={cancel}
      onKeyDown={e => {
        if (e.key !== ' ' && e.key !== 'Enter') return
        e.preventDefault()
        if (!e.repeat) start()
      }}
      onKeyUp={e => {
        if (e.key === ' ' || e.key === 'Enter') cancel()
      }}
      onBlur={cancel}
      // A click that ends a press (or a tap) does nothing more: the hold
      // decides. A bare click (assistive tech) arms, and a second confirms.
      onClick={e => {
        e.preventDefault()
        if (disabled || Date.now() - lastPress.current < 1000) return
        if (armed) {
          disarm()
          onConfirm()
          return
        }
        setArmed(true)
        armTimer.current = window.setTimeout(disarm, 5000)
      }}
      onContextMenu={e => e.preventDefault()}
    >
      {armed ? 'Press again to confirm' : hint && !holding ? 'Hold for a second' : children}
    </button>
  )
}
