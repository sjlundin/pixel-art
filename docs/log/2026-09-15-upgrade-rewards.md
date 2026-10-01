# MF-01 / MF-02: upgrade rewards and consumed healing

## Task card

- Player problem: simultaneous XP and nearby treasure can replace earned choices;
  consuming Red Potion silently blocks future passive offers.
- Primary pillar: builds that change play; every earned choice and remaining slot
  must remain available to the player.
- Existing implementation: `levelup.js` owns offers, selection and rerolls;
  `update.js` collects XP/chests; `run.js` initializes expedition state.
- Scope: those fragments, focused runtime/browser regressions, and reward documentation.
  Preserve the checkout's pre-existing changes with exact patches.
- Lifetime: reward choices and healing belong to this expedition. Save formats,
  starting Growth rewards, difficulty and ritual unlock rules stay compatible.
- Acceptance: normal/oversized/simultaneous/magnet XP, XP remainder, Growth levels,
  rerolls and both chest forms; repeat healing at zero/three/four passive kinds,
  subsequent offers, inventory HUD and full-inventory ritual gift.
- Reference/input: existing three-card upgrade screen, real keyboard and pointer
  selection/reroll at normal and compact sizes; synthetic pickup fixtures.
- Evidence: focused failures before repair; `npm run check`; reward/reroll/ritual
  browser suites and inspected report screenshots. Final results are below.
- Unresolved at start: MF-01 and MF-02 acceptance is not yet verified.

## Baseline

- Existing checkout: `master`; substantial unrelated modified and untracked work
  belongs to other sessions and was preserved.
- `npm test`: 23/23 runtime suites passed, seed `meadow`.
  Report: `scratch/tests/2026-09-15T13-28-06-384Z-8snuBV/index.html`.

## Results

Before patching production, both new regression suites failed: 8/12 reward cases
and all four potion cases. The 60-gem and oversized cases produced only one choice;
three passives plus a heal prevented new passive kinds across 300 subsequent offers.
Reproduction: `npm test -- upgrade_rewards potion_slots --seed mf01-mf02`;
`scratch/tests/2026-09-15T13-31-30-339Z-37UFfb/index.html`.
The initial staggered-distance magnet scenario passed even before repair; the final
regression also concentrates gems into two remote piles to exercise simultaneous arrivals.

Implemented in `src/game/levelup.js`, `run.js` and `update.js`: queue reward eligibility,
roll each offer on opening, consume every XP threshold, defer world chests until
pickup choices resolve, and consume Red Potion outside the passive inventory.
Growth's existing pending levels and the reserved ritual gift retain their rules.
No save migration, art, difficulty or progression changes.

New coverage: `tests/runtime/upgrade_rewards.cjs` (12 scenarios),
`tests/runtime/potion_slots.cjs` (four scenarios), `tests/browser/upgrade_rewards.cjs`.
The focused runtime run also passed existing `rerolls` and `gateway_ritual`: 4/4,
seed `mf01-mf02`; `scratch/tests/2026-09-15T13-32-15-564Z-TNOP81/index.html`.

Final `npm run check`: bundle validation, 9 Python tooling tests, 4 Node tooling
tests and **25/25 runtime suites** passed, seed `meadow`.
Report: `scratch/tests/2026-09-15T13-34-28-102Z-ZTqyYK/index.html`.

Final browser run: `npm run test:browser -- upgrade_rewards rerolls gateway_ritual
--seed mf01-mf02`, **3/3 passed**.
Report: `scratch/tests/2026-09-15T13-34-16-767Z-Wgwfjw/index.html`.
Build SHA-256: `4b14712b3373d698739643b720861edefb018b7459a857b16fdb42f2a6159c3e`.
Opened the report in the browser and inspected all 20 `upgrade-rewards/` screenshots
(1440x810 and 640x360), reroll available/spent images, and ritual reward images 12/13.
The new browser suite runs the live simulation with real card clicks, number keys,
arrows/Enter and pointer/keyboard rerolls. Nine level rewards plus a chest require
ten independent selections with time paused between them. Potion preserves the
next screen's 0/4, 3/4 or 4/4 count. Cards and controls remain readable and fit.

Updated the README contents, game design, test guide and
`docs/features/UPGRADE_REWARDS.md`. MF-01 and MF-02 are VERIFIED with gate-specific
evidence in `docs/design/MUST_FIXES.md`.

## Remaining scope

No unresolved MF-01/MF-02 acceptance gaps. All tests use controlled setups; this
is not the ordinary-play acceptance required by MF-07 or a difficulty assessment.
Other must-fix items remain untouched. MF-03 can proceed when assigned.
Changes remain in the shared checkout; no unrelated paths were staged or committed.
