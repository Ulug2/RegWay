import HoldToConfirm from '../ux/HoldToConfirm'
import { Trash } from '../icons'

interface RemoveButtonProps {
  onConfirm: () => void
  disabled?: boolean
  // What is removed, for the button's accessible name ("Acme Fund I").
  what?: string
}

// Removing a fund or a company deletes it with its answers and matches,
// and can't be undone: the button is held for a second to fire (pattern 14,
// docs/ux-ui-playbook.md) instead of asking "Are you sure?". The keyboard
// holds Space or Enter. Set apart from Save by RemoveButton's place in the
// row (ml-auto), so a slip on one doesn't land on the other (pattern 19).
export default function RemoveButton({ onConfirm, disabled, what }: RemoveButtonProps) {
  return (
    <HoldToConfirm onConfirm={onConfirm} disabled={disabled} label={what ? `Hold to remove ${what}` : 'Hold to remove'} className="btn-ghost sm:ml-auto">
      <Trash size={15} aria-hidden="true" />
      Hold to Remove
    </HoldToConfirm>
  )
}
