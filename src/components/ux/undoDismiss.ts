import { restoreRegulation } from '../../lib/data'
import { showToast } from './Toast'

// After a development is dismissed (it has already left the list): say so
// and offer Undo for a few seconds. Undo waits for the dismissal itself to
// land, then restores it and calls putBack to show it again. If the
// dismissal fails, that message replaces the Undo (the caller puts the
// item back).
export function offerUndoDismiss(firmId: string, regulationId: string, dismissed: Promise<unknown>, putBack: () => void): void {
  dismissed.catch(() => showToast({ message: 'Could not dismiss it. It is back in the list.' }))
  showToast({
    message: 'Dismissed. You can restore it from Profile → Dismissed.',
    action: {
      label: 'Undo',
      run: () => {
        // A dismissal that failed has been put back and said so already.
        dismissed.then(
          () =>
            restoreRegulation(firmId, regulationId)
              .then(putBack)
              .catch(() => showToast({ message: 'Could not restore it here. Try Profile → Dismissed.' })),
          () => {},
        )
      },
    },
  })
}
