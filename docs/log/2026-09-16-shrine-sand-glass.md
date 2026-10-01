# Shrine preparation and Sand Glass — MF-03 / MF-04

Player problem: paid shrine power is stale on walking departure, and Sand Glass only extends the starting region.
Primary pillar: a home that remembers; preparation must reliably improve the next expedition.
Existing implementation: `newGame`, `beginRun`, shrine `menuConfirm`, regional `G.reg` clocks.
Scope: targeted patches in `run.js`, `hub_menus.js`, the shop lifecycle comment in `meta.js`; new runtime/browser preparation coverage and documentation.
Lifetime: shrine purchases persist; boosts are queued until departure and consumed one per expedition. Hero traits, mastery, temporary build modifiers and the 270-second ritual remain intact.
Acceptance: all shrine application paths, payment/caps, actual combat/movement/pickups/revive/reward effects, repeated synchronization, old-save stats, direct starts, gate travel/revisits, subsequent expeditions, ritual retry/completion.
Views/input: shrine and apothecary at normal/compact sizes; real purchase controls and walking departure, regional clock and ritual captures.
Evidence planned: focused failing regressions, `npm run check`, relevant browser suites, opened report and inspected screenshots.
Known boundary: Amount requires three charted regions while only two are built; preserve its gate and cover retained legacy ranks without opening progression.

Baseline: `npm test` passed 25/25, seed `meadow`, `scratch/tests/2026-09-16T05-20-54-048Z-e92dWa/index.html`. Existing unrelated checkout changes are preserved.

Implemented: one shrine rank-difference synchronizer at initialization, purchase and departure;
Armor now shares this path without double hearts. Hero/mastery factors and temporary modifiers
survive. Growth, Arsenal and rerolls retain their existing paths. Sand Glass extends both regional
clocks once at departure, with no entry/revisit refresh and no effect on the Covenant Candle.
Added `tests/runtime/preparation.cjs` (21 scenarios), `tests/browser/preparation.cjs`,
`docs/features/PREPARATION_BONUSES.md`, README/test documentation links and MF-03/MF-04 evidence.
No new fragment or save migration was needed.

Verification:
- Red regressions reproduced stale damage/movement/revive and clock bonuses before implementation:
  `scratch/tests/2026-09-16T05-24-13-784Z-phUIO3/index.html`, seed `mf03-mf04`.
- Final `npm run check`: bundle, 9 Python tooling tests, 4 Node tooling tests, **26/26 runtime suites**,
  seed `meadow`, `scratch/tests/2026-09-16T05-29-25-614Z-rqlSNt/index.html`.
- Browser `preparation world_travel gateway_ritual upgrade_rewards rerolls`: **5/5**, seed `mf03-mf04`,
  `scratch/tests/2026-09-16T05-27-58-582Z-Kzp8Qw/index.html`.
- Opened the browser report in Chrome and inspected all 16 `preparation/` screenshots at normal
  and compact sizes: readable purchases, costs, ranks, supply counts, five departure hearts,
  7:58/9:00/7:57 regional clocks and separate 4:30 ritual HUD. Keyboard/pointer purchases and
  held-key town/gate crossings passed. Fixtures use debug positioning/progress; no ordinary-play claim.

MF-03 and MF-04 are VERIFIED with no remaining acceptance gap. Amount's existing three-region
gate and legacy access remain intact. MF-05's probability-band defect and other must-fix work
are explicitly not changed. The next numbered task can proceed; it was not started here.
