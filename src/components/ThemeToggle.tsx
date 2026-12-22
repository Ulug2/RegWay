// The light/dark switch in the page header. Until it is used the app
// follows the device's setting; using it remembers the choice in this
// browser. Profile → Account can set it back to "Match device".

import { useEffect, useState } from 'react'
import { getThemeChoice, resolveTheme, setThemeChoice } from '../lib/theme'
import { Moon, Sun } from './icons'
import IconSwap from './ux/IconSwap'

export default function ThemeToggle() {
  const [dark, setDark] = useState(() => resolveTheme(getThemeChoice()) === 'dark')
  // The knob's squash plays only after a press, never on page load.
  const [moved, setMoved] = useState(false)

  // The device can change theme while the choice is still "Match device".
  useEffect(() => {
    const media = window.matchMedia?.('(prefers-color-scheme: dark)')
    if (!media) return
    const onChange = () => setDark(resolveTheme(getThemeChoice()) === 'dark')
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  const toggle = () => {
    setThemeChoice(dark ? 'light' : 'dark')
    setDark(!dark)
    setMoved(true)
  }

  return (
    <button type="button" role="switch" aria-checked={dark} aria-label="Dark mode" title={dark ? 'Switch to light mode' : 'Switch to dark mode'} onClick={toggle} className="theme-toggle" data-moved={moved || undefined}>
      <span className="theme-toggle-knob">
        {/* Sun and moon crossfade in the knob (pattern 3). */}
        <IconSwap showOn={dark} on={<Moon size={14} weight="fill" />} off={<Sun size={14} weight="bold" />} />
      </span>
    </button>
  )
}
