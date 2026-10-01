# Combat performance collector

Player problem: weapon comparisons currently cannot separate direct damage, secondary effects
and useful control. Primary pillar: builds that change play.
Reference: WEAPON_CHARACTER_SWEEP sections 7 and 10; existing central damage and run lifecycle.
Scope: the first requested item, damage/utility instrumentation and test/debug inspection.
The visible Performance panel and ordinary-play weapon comparisons remain subsequent work.
Owned new files: combat_stats.js, focused runtime coverage and feature notes. Integration patches
touch combat.js, weapons.js, update.js, run.js, levelup.js, meta.js, title.js, debug.js and ORDER.txt.
Ritual start/retry/end and its reserved passive gift also receive checkpoints in gateway_ritual.js.
Existing shared-checkout changes are preserved; no broad rewrite or commit of shared files.

Lifetime: one active expedition, region revisits retained, immediate end/reset on city return,
one immutable session-only last result, file switches clear both. No persistent save changes.
Acceptance: overkill, immunity, recursive/late effects, successful control, pause/time ownership,
region revisits, old-save compatibility and every expedition ending. Seeded enabled/disabled
combat must agree. Counters observe existing balance and effect refresh rules.
Baseline: npm test, 32/32 runtime suites, seed meadow, report
scratch/tests/2026-09-17T12-54-58-010Z-gdm0tS/index.html.

## Delivered and verified

Implemented explicit source/channel metadata through all production attacks, delayed effects and
recursive effects. Damage, utility and region totals reconcile; overkill is excluded. Build and
ownership clocks, bounded checkpoints, immediate active reset and a detached/frozen last result
support the planned panel. See [feature contract](../features/COMBAT_PERFORMANCE.md).

- `npm run check` passed: bundle, nine Python tooling tests, four runner tests and **33/33 runtime
  suites**, seed `meadow`. Report: `scratch/tests/2026-09-17T13-04-08-278Z-Z7HPjl/index.html`.
- Browser **6/6**, seed `performance`: `combat_stats`, `combat_readability`, `weapons`,
  `world_travel`, `expedition_return`, `gateway_ritual`.
  Report: `scratch/tests/2026-09-17T13-04-03-297Z-5ICI0S/index.html`.
- The new browser suite was rerun after correcting its screenshot presentation: headless tick
  stops on the clear state, so the screenshot now explicitly settles the outcome animation before
  presenting it. Final **1/1** report: `scratch/tests/2026-09-17T13-06-46-190Z-4ZT1ly/index.html`.
  The change only affects capture timing, not production code or measurements.
- Reports read/opened; inspected normal/compact field and settled Home Safe screenshots, plus
  the existing Violet 150-enemy night stress frame. Existing hero/effect presentation is retained.
  Normal and compact Escape, map, recall and return use actual browser keyboard input.
- New runtime fixtures exercise every weapon at ranks 1 and 6, crit/weakness and overkill,
  introduction immunity, recursive arc/Hex lethals, burn replacement, bomb children, pickups,
  successful control, elapsed/unique slows, preparation/build/region/ritual checkpoints, physical
  home entry, recall, revival, death, abandonment, reload and file isolation. Entire seeded game
  state (excluding observation metadata), saved state and next RNG value match with collection
  enabled/disabled for Pip, Fern and Violet.
- `git diff --check` passed on scoped files. No art or region rebuild is needed.

The browser's `combat-stats/performance.json` contains labelled fixture results, not a balance
study. No player-facing panel, new ability, tuning or unfamiliar-player acceptance is claimed.
The next implementation step is the Performance button/panel over these read-only snapshots.

Changes remain uncommitted: the integration files already contain other sessions' uncommitted
work, so a path-only commit would include work not owned by this session. Nothing was staged,
reverted or rewritten wholesale.
