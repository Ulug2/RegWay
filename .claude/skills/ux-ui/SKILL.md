---
name: ux-ui
description: RegWay's UX playbook (v2). Use for any work that adds or changes a screen, component, form, button, list, search, animation or interaction in src/components or src/index.css, and when asked to "apply the UX playbook".
---

# RegWay UX/UI (playbook v2)

1. Read `DESIGN.md` (how it looks) and `docs/ux-ui-playbook.md` (how it
   responds). DESIGN.md wins on looks: flat, one blue, amber for problems,
   no blur on surfaces, motion dial 3.
2. Decide which patterns the change touches. Frequency of use (18) comes
   first: a control used many times a day gets no decorative motion.
3. Reuse before writing:
   - `src/components/ux/`: `SuccessMark` (1), `ProgressButton` (2),
     `IconSwap` (3), `HoldToConfirm` (14), `showToast` with Undo for
     one-click removals on small controls (14), `useFieldCheck` (27)
   - `src/lib/fuzzy.ts` (25), `src/lib/validate.ts` (27),
     `src/lib/recent.ts` (30)
   - CSS: `.action-bar` (21), `.ux-menu` (6), `.field-error` (27), and the
     motion tokens at the top of `src/index.css` (`--dur-*`,
     `--ease-spring`) / `src/lib/motion.ts`. Never a raw duration.
   - No animation library: adding a dependency needs the owner's review.
4. Self-check before finishing:
   - one filled button per screen (22); destructive actions last, apart,
     and held if they can't be undone (14, 19, 20)
   - every list has loading, empty (never a dead end), error, filled
   - fields validate on blur with a fixable message; submit focuses the
     first problem (27)
   - 44px targets (19); keyboard path; `role="status"`/`"alert"` results
   - both themes, a 390px screen, reduced motion
   - `pnpm typecheck && pnpm test`, and the relevant `tests/e2e` specs;
     look at the result in `/ux-playbook` or the real screen
5. In the summary, list the patterns applied and the ones deliberately
   skipped, with why.
