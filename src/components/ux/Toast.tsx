import { useEffect, useRef, useSyncExternalStore } from 'react'
import { MOTION } from '../../lib/motion'
import { X } from '../icons'

// A short message that floats under the page header for a few seconds,
// with at most one action: "Undo". This is the other half of pattern 14
// (docs/ux-ui-playbook.md): an action on a small row control (dismiss ×,
// a chat's trash icon) acts at once and offers Undo, instead of a hold or
// an "Are you sure?". The timer pauses while the pointer or the keyboard
// focus is on the message, so there is time to reach Undo.
//
//   showToast({ message: 'Chat deleted.', action: { label: 'Undo', run: putBack }, onExpire: deleteForGood })
//
// A new message replaces the old one; the old one's onExpire runs then
// (what it offered to undo becomes final). One host, mounted in App.tsx.

export interface ToastSpec {
  message: string
  action?: { label: string; run: () => void }
  // Runs once if the message goes without its action being used.
  onExpire?: () => void
}
interface Shown extends ToastSpec {
  id: number
}

let shown: Shown | null = null
let nextId = 1
const listeners = new Set<() => void>()
const emit = () => listeners.forEach(l => l())

function settle(toast: Shown, expired: boolean) {
  if (shown?.id !== toast.id) return
  shown = null
  emit()
  if (expired) toast.onExpire?.()
}

export function showToast(spec: ToastSpec): void {
  const previous = shown
  shown = { ...spec, id: nextId++ }
  emit()
  previous?.onExpire?.()
}

// For tests and sign-out: end whatever is showing, as if it had expired.
export function flushToast(): void {
  if (shown) settle(shown, true)
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function ToastHost() {
  const toast = useSyncExternalStore(subscribe, () => shown)
  const timer = useRef<number | null>(null)
  const paused = useRef(false)

  const stop = () => {
    if (timer.current !== null) window.clearTimeout(timer.current)
    timer.current = null
  }
  const start = () => {
    stop()
    if (toast && !paused.current) timer.current = window.setTimeout(() => settle(toast, true), MOTION.undo)
  }
  useEffect(() => {
    paused.current = false
    start()
    return stop
  }, [toast?.id])

  const pause = () => {
    paused.current = true
    stop()
  }
  const resume = () => {
    paused.current = false
    start()
  }

  return (
    // The message itself is the status, as elsewhere in the app; an empty
    // live region would be one more "status" on every page.
    <div className="toast-region">
      {toast && (
        <div key={toast.id} className="toast" role="status" aria-live="polite" onPointerEnter={pause} onPointerLeave={resume} onFocus={pause} onBlur={resume}>
          <span className="min-w-0 flex-1">{toast.message}</span>
          {toast.action && (
            <button
              className="link shrink-0"
              onClick={() => {
                const action = toast.action!
                settle(toast, false)
                action.run()
              }}
            >
              {toast.action.label}
            </button>
          )}
          <button className="btn-icon shrink-0" style={{ width: 28, height: 28 }} aria-label="Close message" onClick={() => settle(toast, true)}>
            <X size={13} weight="bold" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  )
}
