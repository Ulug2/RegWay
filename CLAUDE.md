@AGENTS.md

When making design decisions, check docs/design/ui-ux-reference.md and use only what fits this project.

<!-- UX-PLAYBOOK:BEGIN v2 -->
## UX/UI rules: always apply

Before building or changing any screen, read `DESIGN.md` and
`docs/ux-ui-playbook.md`, apply the patterns that fit, and in your summary
say which you applied and which you deliberately skipped, and why. The
`ux-ui` skill does this; "apply the UX playbook" invokes it.

- DESIGN.md wins on looks: flat, one blue, amber for problems, no blur.
- Frequency of use first (18): daily controls get no decorative motion.
- Reuse `src/components/ux/`, `src/lib/fuzzy.ts`, `src/lib/validate.ts`,
  `src/lib/recent.ts`; timings come from the motion tokens
  (`src/index.css`, `src/lib/motion.ts`). No animation library.
- One filled button per screen (22). Destructive actions last, apart, and
  held to confirm when they can't be undone (14, 19, 20).
- Feedback within 400ms: optimistic with rollback (4). Instant actions
  confirm with `SuccessMark` (1), slow ones with `ProgressButton` (2).
- Fields validate on blur with a fixable message; submit focuses the
  first problem (27). Search forgives typos and offers "Did you mean" (25).
- 44px targets, keyboard paths, announced results, both themes, 390px,
  reduced motion. Showcase: `pnpm dev`, then `/ux-playbook`.
<!-- UX-PLAYBOOK:END -->
