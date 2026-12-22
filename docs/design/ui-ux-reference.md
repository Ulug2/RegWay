# UX/UI Master Prompt for Claude Code
### All three @theecommguy lists (30 patterns) merged into one install — paste this instead of running the prompts separately
### v2 (2026-12-21): conflict fixes + update protocol for adding future pattern lists

```text
Save a permanent UX/UI playbook into this codebase and wire it up so you apply
it automatically in every future session while building this app. This merges
three pattern lists (10 high-craft transitions + 10 design tips + 10 commerce/
form tips) that overlap —
install them ONCE as one deduplicated system, not as three competing rule sets.
This prompt is idempotent: if a playbook/skill/primitives already exist, update
and merge them; never duplicate or overwrite unrelated rules. Wrap everything
you add to CLAUDE.md between <!-- UX-PLAYBOOK:BEGIN v2 --> and
<!-- UX-PLAYBOOK:END --> markers, and on re-runs replace only what's between
the markers. Stamp the playbook and skill with the same version (v2) and keep
a short changelog at the top of the playbook, so a future paste of a newer
version of this prompt updates cleanly instead of stacking duplicates.
ADDING FUTURE PATTERNS: when given a new pattern list, number new patterns
after 30, check each against all existing patterns for overlap/conflict,
merge duplicates into the existing pattern (note the merge), resolve new
conflicts explicitly in the CONFLICT RESOLUTIONS section, bump the version,
and add a changelog line. Never renumber existing patterns — code comments
and summaries may already reference them by number.

STEP 1 — INSPECT FIRST
Read the repo: stack, framework, design system, existing components, animation
library (Motion/Framer Motion, GSAP, CSS), CLAUDE.md, .claude/ skills, docs/.
Use what exists; don't add a heavy dependency if CSS/springs can do it.

STEP 2 — CREATE / UPDATE THESE FILES (adapt paths to repo conventions)
1. docs/ux-ui-playbook.md — full playbook: for each pattern below, principle,
   when to use / NOT use, exact spec, do/don't, acceptance test.
2. CLAUDE.md — append "UX/UI rules — always apply": the checklist + pointer to
   the playbook + "Before building/changing any screen, read the playbook,
   apply relevant patterns, and in your summary state which you applied and
   which you deliberately skipped and why."
3. .claude/skills/ux-ui/SKILL.md — skill (name + description frontmatter)
   triggering on any UI work; read playbook first, reuse primitives, self-check.
4. Reusable primitives (e.g. src/components/ux/: success/progress buttons,
   shared-element expand, icon crossfade, mask reveal, focus stage, sticky
   action bar, price breakdown, live preview, forgiving search, labeled icon,
   inline-validated field, address autocomplete, recently-viewed rail)
   + ONE motion-token file
   (e.g. src/design/motion.ts: springs, durations, easings) everything imports.
5. Dev-only showcase route (e.g. /ux-playbook) demoing every pattern —
   guard it so it is excluded from production builds / requires dev auth,
   never publicly reachable. Build primitives only for patterns that fit
   this app; for the rest, the playbook entry alone is enough until needed.

STEP 3 — THE PATTERNS (deduplicated; overlaps merged as noted)

A. FEEDBACK & STATE CHANGE
1. Pulse to confirm success — never text-only "Saved": animated check draw +
   pulse (scale 1 → 1.06 → 1, soft ring), then settle. Save/submit/payment/copy.
2. Button to progress — submit/upload button morphs into its own progress bar
   (fill + %/status), then morphs back with a check and the NEXT-action label
   (e.g. "Upload" → "Open file"), not the original label. Error: shake, red
   flash, revert. Block duplicate submits. [This is pattern 1 at larger scale:
   use 1 for instant actions, 2 for async ones — never both on one action.]
3. Crossfade icons with blur — state-change icons (copy/check, eye, menu/close)
   crossfade with scale + blur in the same slot, ~180ms, no layout jump.
4. Doherty threshold — feedback <400ms: optimistic updates with rollback,
   pressed states, skeletons/progress beyond that, prefetch, debounced search.

B. CONTINUITY (the eye never loses the object)
5. Expand the same element — card/row/thumbnail morphs into its detail
   (shared layoutId / FLIP), reverse on close; no disconnected screen swap.
6. Origin-aware menu — dropdowns/popovers grow from the exact trigger point
   (transform-origin at trigger, scale ~0.9 + fade, items stagger ~20ms),
   close reverses into the trigger. Esc/outside-click/focus managed.
7. Stage the focus — modal/dialog opens: background dims + desaturates +
   blurs and pushes back; the dialog itself stays crisp and does NOT scale.
   [6 is for small anchored menus, 7 for modals — don't apply both.]
8. Reveal with masks — headlines/images/cards enter as clip-path/mask wipes
   with direction, not plain fades. Slight stagger.
9. Skeleton handoff — skeletons match real layout exactly (zero layout shift);
   the shimmer sweep itself reveals content (mask following shimmer), images
   fade in from slight blur. No hard swap. [8 reveals new content, 9 reveals
   loaded content — same mask technique, different trigger.]

C. DIRECT MANIPULATION (physics you can feel)
10. Toggle squash — knob stretches horizontally (scaleX ~1.35) toward travel,
    lands round with spring overshoot; track color interpolates during slide.
    ~280ms total.
11. Tab pill glide — selection pill's leading edge moves first, pill stretches,
    trailing edge catches up and contracts. FLIP or offset springs per edge.
12. Rubber band past the edge — scroll/sheets/draggables overshoot with
    diminishing resistance, spring back; never hard-stop, never detach/stick.
13. Velocity tilt — slider/drag bubble tilts with drag velocity, spring lag,
    settles with a wobble. Clamp ~25–35° (as shown in the source demo).
14. Hold to confirm — destructive actions: press-and-hold ~1s, red fill sweeps
    across; early release drains back faster, nothing happens; only full hold
    fires. Keyboard equivalent required. Replaces "Are you sure?" dialogs.
15. Magnetic button — primary CTA leans ~6px toward cursor (label ~10px for
    parallax), springs back on leave. Desktop pointer only; off on touch.
16. Search expand — search icon unrolls into a full input (spring width, icon
    slides inside left, placeholder fades in, auto-focus, ⌘K hint, clear ×);
    blur while empty collapses it back.
17. Liquid heart — like/favorite fills like liquid: SVG wave rises inside the
    outline, sloshes with decaying amplitude, settles; un-like drains.

D. DECISION RULES (govern A–C; these win conflicts)
18. Frequency of use — the more often an action is used, the less it animates.
    Daily surfaces (command palette, nav, tab switching, typing): instant or
    ≤100ms, NO decorative motion — this overrides 15/17/magnetic-style flair
    on high-frequency controls. Rare moments (first run, success, empty
    states): richer motion welcome. Note: ⌘K opens the palette instantly;
    the search-expand animation (16) is for the visible search field only.
19. Fitts's law — targets ≥44×44px, primary action big and near its context/
    thumb; destructive actions spaced away from safe ones. (Hold-to-confirm,
    14, still needs a full-size target — small + hold is the worst combo.)
20. Hick's law — max ~3 primary choices visible, rest behind "More…",
    grouped, clear default, destructive separated and last. Cut the menu
    before styling it (applies to origin-aware menus, 6, first).

E. COMMERCE & FORMS (remove effort, kill surprises)
21. Sticky action bar — the primary action (buy / continue / submit) stays
    pinned and reachable while scrolling long pages; nobody hunts for it.
    Show price/context in the bar, respect safe areas, add page padding so
    it never covers content, and hide it when a modal/keyboard stages focus.
22. One primary button per screen — exactly ONE filled primary action;
    everything else is ghost/text/secondary. Three screaming buttons = zero
    clicks. (Reinforces Hick's law, 20; magnetic treatment, 15, is only
    ever for this one button.)
23. Total price upfront — show the real total early, including shipping,
    tax, and fees, with an expandable breakdown that updates live as options
    change. No surprise costs at checkout — surprise fees kill carts. If a
    cost genuinely can't be known yet, show an honest estimate/range.
24. Live preview — when users edit/customize (engraving, theme, avatar,
    document, settings), show the result updating live as they type/change,
    not after they hit save. Debounce heavy renders; preview must stay
    within the Doherty budget (4).
25. Forgiving search — search forgives typos: fuzzy matching, synonyms, and
    stemming so "sneekers" still finds sneakers. Zero-results state offers
    "did you mean…", popular and recent searches — never a dead end.
26. Icons need labels — a tiny text label under/beside every icon in nav,
    toolbars, and action rows, so nobody guesses what they're clicking.
    Tooltips are not a substitute on touch. (aria-label always, regardless.)
27. Inline validation — check each field as soon as the user leaves it
    (invalid email, weak password), with a specific, fixable message under
    the field and a success state when valid. Never a wall of red after
    submit; on submit, focus the first error. Don't scold mid-typing on
    first entry — validate on blur, re-validate live while fixing.
28. Address autocomplete — type the street, pick from suggestions, fields
    (city/state/postcode/country) fill themselves. Use proper autocomplete
    attributes so browser autofill works too, and always allow manual entry
    as fallback. Same pattern for any long structured input.
29. Smart defaults — prefill what context already knows: country, quantity,
    currency, last-used options. Defaults must be visible and one tap to
    change; never pre-check consent, add-ons, or anything that costs money
    (no dark patterns). A paid "recommended" plan gets a badge and visual
    emphasis, NOT a pre-selection — pre-select only free/no-charge defaults.
30. Recently viewed — show recently viewed items/screens so users are back
    in one tap. Persist locally, dedupe, cap the list, most-recent first,
    with a clear-history option. Applies beyond products: recent clients,
    cases, documents, searches.


   Implementation notes (from the source demos — match these):
   - 21: bar = price + primary button, position: sticky; bottom: 0.
   - 22: three-level hierarchy — filled primary / outlined secondary /
     underlined text link. Secondary actions stay, they just stop shouting.
   - 23: the checkout button itself carries the total ("Checkout • $X");
     shipping/tax may be estimates, labeled as such, shown on the cart —
     not first revealed at the payment step.
   - 24: update on the input event as they type; no "Reveal preview" button.
   - 25: fuzzy match (e.g. Fuse.js, threshold ~0.4) with a live suggestion
     dropdown; typo query returns results, not "check your spelling".
   - 26: visible tiny label + aria-label; decorative svg aria-hidden.
   - 27: validate on blur (native checkValidity or schema), green border +
     check per valid field. The source demo disables submit until valid —
     prefer keeping submit enabled so clicking it focuses the first error
     and explains what's missing (a disabled button can't say why); disable
     only while a submit is actually in flight (pattern 2).
   - 28: suggestion dropdown with pin icons; picking fills street/city/
     region/postal with valid states. Use autocomplete attributes
     (street-address, address-level2, postal-code) AND a real provider or
     dataset — attributes alone don't fill sibling fields. Manual fallback.
   - 29: quantity defaults to 1 (never 0), recommended plan badged and
     emphasized but not pre-selected if it costs money (see pattern 29),
     country prefilled from locale/context — detect it, don't hardcode
     one country.
   - 30: persist IDs (e.g. localStorage), dedupe + move-to-front on view,
     cap ~8, one tap back to the item.

CONFLICT RESOLUTIONS (save these explicitly)
- Doherty (<400ms, 4) vs hold-to-confirm (~1s, 14): 14 is deliberate friction
  for destructive actions only; feedback still starts instantly (fill begins
  on press). Never use hold for non-destructive actions.
- Frequency (18) beats flair (10/11/15/17) on anything used many times a day:
  keep those animations ≤100ms or drop them there.
- One success signal per action: pulse (1) OR button-to-progress (2), not both.
- Sticky action bar (21) yields to stage-the-focus (7): hide/dim it under
  modals and when the keyboard is open; it must never cover form fields.
- Smart defaults (29) serve Hick's law (20) — a badged recommended option
  (pre-selected only if free) is the default choice — but never override a
  choice the user made.
- Live preview (24) and inline validation (27) obey Doherty (4): feedback
  feels instant; debounce the expensive work, not the visible response.

APPLICABILITY — INTERNAL / CRM APPS (not just commerce)
Section E translates directly: 21 sticky action bar = save/record-payment
bar on long client/case pages; 22 one primary button per screen; 23 total
upfront = full fee breakdown (service + consular + extras) before payment,
never revealed at the end; 25 forgiving search must handle transliteration
and spelling variants of names (e.g. Kazakh/Russian names typed in Latin or
Cyrillic) and phone numbers with/without country code; 27 inline validation
on passport/IIN/phone/date fields with fixable messages; 29 smart defaults
= last-used visa type, currency, manager; 30 recently viewed = recent
clients/cases. In daily-use internal tools, frequency-of-use (18) dominates:
keep flair patterns (15/17) off staff workflows entirely.

GLOBAL RULES
- Springs over linear tweens; animate transform/opacity/mask, not layout.
- 60fps, interruptible and reversible mid-flight, no layout shift.
- prefers-reduced-motion: fades/instant, feedback preserved.
- Full keyboard + screen-reader support, visible focus, touch degradation.
- Timings above are defaults (source gives none except Doherty's 400ms);
  tune per component and record final values in the motion-token file.

STEP 4 — APPLY AND PROVE IT
- Audit the existing app against all 30; fix highest-impact violations first,
  wiring primitives into real screens — at least one real usage per pattern
  where it genuinely fits. Don't force a pattern where it doesn't belong;
  list where you applied each and where you deliberately didn't.
- Run build/lint/tests; verify showcase + changed screens in the browser
  (click, hold, drag, hover, keyboard-only, reduced-motion). No console errors.
- Final summary: files created/changed, where each pattern is applied,
  violations fixed, skips + why, and the phrase to invoke this in future
  sessions (e.g. "apply the UX playbook").
```
