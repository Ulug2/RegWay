// Pattern 27: take the person to a question a form is reporting a problem
// with. Questions are wrapped in [data-question="<id>"] (QuestionField);
// this focuses the first control inside and brings it into view.
export function focusQuestion(root: ParentNode | null | undefined, questionId: string): boolean {
  const control = root?.querySelector<HTMLElement>(`[data-question="${questionId}"] :is(input, select, textarea, button, [tabindex]):not(:disabled)`)
  if (!control) return false
  control.focus()
  control.scrollIntoView({ block: 'center' })
  return true
}
