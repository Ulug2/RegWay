# RegWay UX/UI playbook (v2)

How RegWay's screens behave: feedback, continuity, motion, forms and
search. `DESIGN.md` says how the UI **looks**; this file says how it
**responds**. Where the two disagree, `DESIGN.md` wins (flat, one blue, no
blur, motion dial 3). Source: the 30 patterns in
`docs/design/ui-ux-reference.md`, filtered for what fits a calm, daily-use
compliance tool.

Invoke it in a session with: **"apply the UX playbook"**. The `ux-ui` skill
(`.claude/skills/ux-ui/SKILL.md`) loads it for any UI work.

## Changelog

- **v2 (2026-12-22)**: first install in RegWay. 30 patterns, conflict rules,
  RegWay applicability. Primitives in `src/components/ux/`, motion tokens
  in `src/index.css` and `src/lib/motion.ts`, showcase at `/ux-playbook`
  (development only).
- **v2.1 (2026-12-22)**: Undo form of 14 for small row actions (`Toast`).

### Adding patterns later

Number new patterns after 30; never renumber (code comments cite numbers).
Check each new one against all existing patterns: merge duplicates into the
existing entry (and note the merge), record new conflicts under **Conflict
rules**, bump the version here, in the skill and in the `CLAUDE.md` markers,
and add a changelog line.

## Where things are

| What | Where |
|---|---|
| Motion tokens (CSS) | top of `src/index.css`: `--dur-instant` 100ms, `--dur-fast` 150ms, `--dur-base` 200ms, `--dur-slow` 280ms, `--dur-hold` 1000ms, `--dur-drain` 220ms, `--ease-out`, `--ease-spring` |
| Motion tokens (code) | `src/lib/motion.ts` (`MOTION`, `prefersReducedMotion`) |
| Primitive styles | `src/index.css`, section "UX primitives" (`.ux-check`, `.ux-progress`, `.ux-shake`, `.ux-swap`, `.ux-hold`, `.action-bar`, `.field-error`, `.ux-menu`) |
| Primitives | `src/components/ux/`: `SuccessMark` (1), `ProgressButton` (2), `IconSwap` (3), `HoldToConfirm` (14), `Toast` + `showToast` and `undoDismiss` (14, undo form), `useFieldCheck` (27) |
| Logic | `src/lib/fuzzy.ts` (25), `src/lib/validate.ts` (27), `src/lib/recent.ts` + `src/components/RecentlyViewed.tsx` (30) |
| Showcase | `pnpm dev`, then `/ux-playbook` (`src/dev/UxPlaybook.tsx`; dropped from production builds) |
| Tests | `tests/unit/fuzzy.test.ts`, `recent.test.ts`, `validate.test.ts`; `tests/e2e/uxPlaybook.spec.ts` |

No animation library: CSS transitions, keyframes and a `linear()` spring do
everything here. Adding one needs the owner's review (AGENTS.md).

## Global rules

- Animate `transform`, `opacity`, `filter` and masks; never layout. Name
  the properties (`transition-ui`), never `transition: all`.
- Springs (`--ease-spring`) for things that land; `--ease-out` otherwise.
- Interruptible and reversible: a state can change mid-animation.
- `prefers-reduced-motion`: the global rule in `index.css` removes motion;
  feedback stays (the hold still fills, a busy button still shows busy).
- Keyboard and screen reader: every pattern has a keyboard path, a visible
  focus ring, and an announced result (`role="status"` / `role="alert"`).
- Both themes, and a 390px screen, every time.

## Conflict rules

- **Frequency beats flair (18).** Anything used many times a day (level
  tabs, profile tabs, chips, filters, navigation, opening a development)
  responds instantly or within `--dur-instant`, with no decorative motion.
  Flair (10, 11, 15, 17) only on rare moments, and 15 and 17 not at all.
- **One success signal per action:** 1 for instant actions, 2 for slow
  ones, never both.
- **Hold (14) vs Doherty (4):** the hold is deliberate friction for
  destructive actions only; its fill still starts on press.
- **Menus (6) vs dialogs (7):** 6 for small anchored menus, 7 for modals.
- **Sticky bar (21) yields to dialogs (7):** it never covers fields.
- **Smart defaults (29) never override a choice the user made**, and never
  pre-select anything that costs money or signs the user up.
- **DESIGN.md beats this file** on looks: no blur on surfaces, no green,
  no second accent. Valid fields get a blue check at most; errors are amber.

## The patterns

Each entry: what it is, RegWay's status, the spec, and how to check it.

### A. Feedback and state change

**1. Pulse to confirm success.** A save, send or copy is confirmed with a
check that draws itself inside a ring that pulses once (scale 1, 1.06, 1),
beside words saying what happened. Never the word alone.
- *Use:* instant actions. *Not:* slow actions (use 2).
- *Spec:* `SuccessMark` / `.ux-check`: draw over `--dur-slow`, pulse 520ms, `role="status"`.
- *Applied:* Account name save, email alerts, firm/fund/company "Saved" (EntityCard), a fund or company added, an answer to a Question. Restoring from Dismissed or Hidden says so in a message.
- *Check:* save; the check draws once and settles; a screen reader hears the sentence.

**2. Button to progress.** A slow action's button becomes its own
progress bar, refuses a second press, then shows a check and the next
action's label ("Upload logo" becomes "Change logo"). Failure: shake, back
to the label, the reason shown beside it.
- *Use:* uploads, AI re-checks. *Not:* instant saves.
- *Spec:* `ProgressButton` / `.ux-progress[data-state=busy]` (indeterminate sweep, since durations are unknown), `.ux-shake` 360ms.
- *Applied:* "Re-check this match" (detail view; the result replaces the form), company logo upload (EntityCard).
- *Check:* press twice quickly: one request. Make it fail in the showcase: it shakes.

**3. Crossfade icons.** An icon that changes with state crossfades with a
little scale and blur in the same slot (`--dur-base`). Nothing beside it moves.
- *Spec:* `IconSwap` / `.ux-swap` (blur on a 14px icon is not a blurred surface).
- *Applied:* chat "Copy" to "Copied", theme toggle sun/moon.
- *Check:* toggle repeatedly; the label beside it never shifts.

**4. Doherty threshold.** The interface answers within 400ms: optimistic
updates with rollback, pressed states, skeletons beyond that.
- *Applied:* dismissing a development (dashboard and entity pages) removes it at once and puts it back if the server refuses; a note on a development is listed the moment it is saved (and put back in the field if saving fails); a fund chip on a company's card switches at once; flagging was already optimistic. Skeletons already match list layouts; screens render from the cache first (`lib/cache.ts`).
- *Check:* dismiss with the network throttled: the card leaves at once.

### B. Continuity

**5. Expand the same element.** A card morphs into its detail.
- *Skipped:* opening a development is a many-times-a-day action (18), and a shared-element morph across routes needs the View Transitions API or a library. Revisit only for a rare surface.

**6. Origin-aware menu.** A menu grows from its trigger (origin at the
trigger, scale 0.96 and fade), Escape and outside click close it.
- *Spec:* `.ux-menu`, `--dur-fast`. Cut the menu first (20).
- *Applied:* the option picker (`TagInput`), which also lost its blurred background (DESIGN.md).
- *Keyboard and pointer:* ArrowDown from the field or the search box enters the options, arrows move between them, Escape (and picking one) returns the focus to the field, a press outside closes it. The field's control is a real button at the end of the box ("Select…", then "Add…"), not a `role=button` box around the chips' × buttons, which screen readers would drop.
- *Not done:* reversing into the trigger on close; it closes instantly (18).

**7. Stage the focus.** A modal dims what is behind it; the dialog stays crisp.
- *RegWay:* dim only. DESIGN.md forbids blur and desaturation. The onboarding dialog already dims its backdrop.

**8. Reveal with masks.** *Skipped:* motion dial 3. The landing page keeps its one fade-up (DESIGN.md "Motion").

**9. Skeleton handoff.** Skeletons match the real layout exactly.
- *RegWay:* the layout match is in place (`EntityFeed` `Loading`, App fallbacks). The shimmer-mask reveal is skipped as decoration on daily screens.

### C. Direct manipulation

**10. Toggle squash.** The knob stretches (scaleX 1.35) toward where it is
going and lands round, `--dur-slow`.
- *Applied:* the theme toggle, only after a press (never on page load).

**11. Tab pill glide.** *Skipped:* tab switching is high frequency (18).

**12. Rubber band.** *Skipped:* no custom scrollers or sheets; the platform's own overscroll is enough.

**13. Velocity tilt.** *Skipped:* no sliders or drag handles.

**14. Hold to confirm.** A destructive action fires only after a 1s hold.
The fill starts on press; letting go early drains it (`--dur-drain`) and
says "Hold for a second". Space or Enter held does the same. Full-size
target (19).
- *Use:* only for what can't be undone, on a full-size button. *Not:* dismissing a development (restorable), which acts at once with Undo (below).
- *Spec:* `HoldToConfirm` / `.ux-hold`; the fill stays under reduced motion (it is a progress indicator).
- *Applied:* removing a fund or a portfolio company (`RemoveButton`), replacing the two-step "Confirm remove". A remove the server refuses says so beside the button (it used to fail silently).
- *Check:* click: nothing removed. Hold Space for a second: removed.

*Undo form (RegWay decision, v2).* A hold needs a full-size button, and
small row icons (a card's ×, a chat's trash) are the worst place for one
(19). There the action happens at once and a message under the header
offers **Undo** for 6s (`MOTION.undo`), paused while hovered or focused.
- *Spec:* `showToast({ message, action, onExpire })`, one at a time; a new one makes the old one final. Server deletes that can't be reversed run in `onExpire`, so closing the page in time keeps the item. Signing out first sends what is waiting (`flushToast`, at most 2s), so a delete isn't lost to an ended session; a session that ends by itself drops the message (`dropToast`).
- *Applied:* dismissing a development (feeds and the development page, whose "Remove from your dashboard?" step is gone; Undo reopens it), deleting a chat. A card dismissed, a chat deleted or a fund removed hands the keyboard's focus to the next one (`ux/focusNeighbour.ts`), so the place in the list isn't lost.
- *Check:* dismiss, press Undo: the item is back in place and the server restored it.

**15. Magnetic button.** *Skipped:* flair; off for staff workflows (applicability rules).

**16. Search expand.** *Skipped:* RegWay's search fields are always visible.

**17. Liquid heart.** *Skipped:* flair; RegWay's nearest thing (Flag for Review) is a work action, not a like.

### D. Decision rules (these win conflicts)

**18. Frequency of use.** The more often an action is used, the less it
animates. Daily surfaces: instant or `--dur-instant`, no decoration.
- *RegWay:* the dashboard levels, profile tabs, chips, filters, day stepper and navigation stay as they are. All new motion is on rare moments (saved, removed, a toggle, a slow AI call).

**19. Fitts's law.** Targets at least 44 by 44px; destructive actions apart from safe ones.
- *Applied:* every `.btn-icon` (30 to 36px drawn) has a 44px hit area. A chip's × (20px, inside dense rows of chips) gets `.hit-pad`, 32px: as much as fits without overlapping the next chip. Remove sits in its own row, away from Save, in profile cards; recently viewed rows are 44px; the chat's 32px Send button has `.hit-pad` (44px).

**20. Hick's law.** About three primary choices visible, the rest grouped;
destructive last and separate.
- *RegWay:* the dashboard opens on three levels. In profile cards the destructive action now comes last, on a separate row.
- *Open:* the development page has six actions in its row. Grouping them behind "More…" is a product decision for the owner.

### E. Forms, search, history (from the commerce list)

**21. Sticky action bar.** The primary action of a long form stays
reachable at the bottom of the window.
- *Spec:* `.action-bar` (sticky, solid surface, safe-area padding). Only while there is something to save, and only Save rides along, so it is one button high on a phone.
- *Applied:* firm, fund and company questionnaires (`EntityCard`).
- *Check:* edit a field at the top of a long card on a 390px screen: Save is visible.

**22. One primary button per screen.** Exactly one filled button; the rest ghost, tool or link.
- *Applied:* Profile → Account had three filled buttons. Each card's button is now filled only while it has something to do (name or email changed, current password typed). The same on Funds and Companies: a card's Save changes is filled only while the card has unsaved edits, and the Add form's button only once something is entered.

**23. Total price upfront.** *Not applicable:* RegWay shows no prices.

**24. Live preview.** *Not applicable today:* nothing is customised with a visible result. (Chat answers already stream as they are written.)

**25. Forgiving search.** Typos, accents, singular and plural, and
regulators' short and long names ("SEC" and "Securities and Exchange
Commission") still find things. Nothing found offers "Did you mean …?".
- *Spec:* `lib/fuzzy.ts` (no library): one typo for words of 4 to 7 letters, two from 8; words under 4 must be exact; prefixes count while typing.
- *Applied:* the development search on every list (`feedFilter`), with "Did you mean" in the empty state; the option picker (countries, states); chat history search.

**26. Icons need labels.** Every icon in nav and toolbars has a visible label.
- *RegWay:* toolbar actions already carry words ("Flag for Review", "Add Note"). The icon-only buttons (dismiss ×, day arrows, close) follow DESIGN.md: universal symbols with `aria-label` and a title. Kept.

**27. Inline validation.** Check a field when it is left, with a specific
message under it; re-check while it is being fixed; never scold an empty
field on the way past; on submit, focus the first problem.
- *Spec:* `useFieldCheck` + `lib/validate.ts`, `aria-invalid`, `aria-describedby`, `.field-error` (amber). Submit stays enabled (a disabled button can't say why); it is disabled only while a request runs (2).
- *Applied:* sign-in/sign-up email (and an empty password is focused with a reason), Profile → Account email, questionnaire save without a name (focuses the name), onboarding Continue with answers missing (focuses the first and says "N answers still needed above" beside the button), Add Fund / Add Company (flags what is missing and focuses it), sign-up and reset password (a password that breaks the rules focuses the password; a mismatch focuses the confirmation). `ux/focusQuestion.ts` finds a question by its `data-question` id.

**28. Address autocomplete.** *Partly in place:* location questions offer the country list as you type (`datalist`). Full street-address lookup needs a provider; not needed for firm and fund records.

**29. Smart defaults.** Prefill what context knows; never pre-select what costs money or signs someone up.
- *RegWay:* questionnaires already show defaults and recommended answers (`RECOMMENDED`), visibly and one tap to change. Email alerts default to what the server stores. Nothing new added.

**30. Recently viewed.** What was opened lately, one tap away.
- *Spec:* `lib/recent.ts`: newest first, moved to the front when reopened, at most 8 kept and 4 shown, a "Clear history" link. Stored in the user-bound cache, which is wiped on sign-out. A dismissed development leaves the list.
- *Applied:* developments, funds and companies, on the dashboard's opening view. "Clear history" offers Undo (14); what was opened meanwhile stays in front.
