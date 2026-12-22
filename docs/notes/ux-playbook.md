# UX playbook: install and first pass (2026-12-21 to 22)

Owner's request: "work on RegWay's UI/UX based on the UI/UX prompt file in
the directory (docs/design/ui-ux-reference.md)", then "keep working till
8 am". Branch: `feat/ux-playbook`.

The reference file is a general prompt with 30 patterns. What it asked for,
and where it went:

| Asked for | Where |
|---|---|
| A playbook: every pattern, with this project's status | `docs/ux-ui-playbook.md` |
| A short always-apply block in the agent instructions | `CLAUDE.md`, between the `UX-PLAYBOOK` markers |
| A skill that applies it | `.claude/skills/ux-ui/SKILL.md` |
| Primitives and one set of motion tokens | `src/components/ux/`, `src/lib/motion.ts`, the `--dur-*` and `--ease-spring` variables in `src/index.css` |
| A page that shows them working | `/ux-playbook`, only under `pnpm dev` (absent from the production build) |
| The patterns applied to real screens | Below |

## Decisions

- **DESIGN.md wins on looks.** The reference suggests blur, glow and
  springy motion in places; RegWay stays flat, one blue, amber for
  problems, motion dial 3. Its menus had a backdrop blur; that went.
- **Frequency of use first (pattern 18).** Controls used every day (feed
  filters, tabs, the chat composer) get no decorative motion. Motion is
  kept for rare moments: a save confirmed, a hold filling, a theme switch.
- **No new dependency.** Fuzzy search, toasts, the hold button and the
  check-mark are plain React and CSS (`src/lib/fuzzy.ts` instead of a fuzzy
  search library).
- **Undo instead of a confirm step** where the action can be put back
  (dismissing a development, deleting a chat). The chat is deleted only
  when the Undo toast expires or is closed. **Hold to confirm** where it
  cannot (removing a fund or company).
- **Optimistic with rollback** for dismiss, notes and holdings: the screen
  changes at once and goes back, with a message, if the save fails.
- **One filled button per view (pattern 22).** On Profile, Save and Add are
  filled only while there is something to save or add.
- **Validation on blur, not on every key**, with a message that says how to
  fix it; submit puts the cursor on the first problem (sign-in, sign-up,
  reset password, account email, onboarding, Add fund or company).
- **Recently viewed** lives in the per-user cache (`lib/cache.ts`), so it
  is wiped on sign-out like the rest.

Each of the 30 patterns, applied or skipped with the reason, is in
`docs/ux-ui-playbook.md`.

## Bugs found on the way

- Profile: the firm name loading late overwrote what the user had already
  typed. The loaded name now replaces the field only if it hasn't been
  edited.
- Restoring a dismissed development swallowed a failure silently; it now
  says so.
- `.hit-pad` sat outside Tailwind's layers, so its `position: relative`
  would have beaten an `absolute` utility. It is in the components layer.
- Removing a fund or company that the server refused failed silently (an
  unhandled rejection). It now says so beside the button.
- The option picker was a `role=button` box with the chips' × buttons
  inside it, which screen readers drop. A real button opens it now.
- Deleting a chat and signing out within its Undo seconds ran the delete
  after the session had ended. Sign-out now sends it first.
- Removing a card, chat, chip or fund dropped the keyboard's focus to the
  top of the page; it now moves to the neighbouring one
  (`ux/focusNeighbour.ts`).

## Found in review before the pull request

- Search dropped every letter outside a–z, so a Cyrillic or CJK query
  matched everything. `normalize` keeps letters of any script now.
- In a searchable option picker, Enter took the first fuzzy match in
  alphabetical order ("Zambia" added Gambia). Exact and prefix matches
  come first now (`closeness` in `lib/fuzzy.ts`).
- A failed dismiss put back the whole list as it was, undoing other
  dismissals made meanwhile, and the toast still said "Dismissed". Only
  that item comes back now (`lib/putBack.ts`), and the toast says it failed.
- A note that saved was reported as not saved when only the reload after
  it failed, inviting a duplicate. The reload failing is quiet now.
- A chat within its Undo seconds came back when the list reloaded. Chats
  waiting to be deleted are kept out of loaded lists.
- Removing a fund or company left it in Recently viewed.
- Hold to remove had no path for screen readers, whose browse mode sends a
  bare click: a bare click arms it now and a second confirms.

## How it was checked

- `pnpm typecheck`, `pnpm test` (853 unit tests) and a production build
  after each commit; the full browser suite several times. Last run: 207
  passed, none failed (`pnpm test:all` green).
- `duplicates.spec.ts` "opening a link does not open the card" failed on
  `main` too: it waited for a popup to an outside site, which Chromium
  never opens without network access. The test now answers that page
  itself. The browser mock now gives new rows an id, which ended a React
  key warning in every run.
- `redesign.spec.ts` "every suggestion is fully on screen" failed twice
  in runs of several files at once and passed in every run since (about
  25, including 12 repeats in parallel). A timing flake under load, not
  traced further.
- New tests: `tests/unit/fuzzy.test.ts`, `recent.test.ts`,
  `validate.test.ts`; `tests/e2e/uxPlaybook.spec.ts` (13 tests, one or more
  per pattern applied). Existing tests that read a dismiss before it was
  sent now wait for it; the chat delete test closes the Undo toast first.
- Screens shot in both themes and at 390px: the showcase, the dashboard's
  recently viewed, the feed's "Did you mean", Account, the phone save bar,
  the toast, Add fund with answers missing.

## Left for the owner

- The development page has six actions in one row (Hick's law, pattern
  20). Which belong in an overflow menu is a product call.
