# Game quality review and direction

## Delivered

- `docs/design/QUALITY_REVIEW.md`: evidence-backed strengths, weaknesses, design inconsistencies and
  recommendations, with the current concurrent changes included in the assessment.
- `docs/design/GAME_DIRECTION.md`: player promise, four pillars, current story route, compatibility
  persistence matrix, combat/quest/reward rules and an agent task/acceptance template.
- `docs/design/ART_QUALITY_GUIDE.md`: current approved baseline and exceptions, character/environment/UI
  direction, composition, combat hierarchy and practical visual acceptance gates.
- `docs/design/MUST_FIXES.md`: eleven prioritized stabilization items, separating reproduced defects,
  explicit code conflicts and remaining playability evidence gaps.
- Exact-match routing updates in `AGENTS.md`, `CLAUDE.md`, `README.md`, `PLAN.md`, and the existing
  GAME_DESIGN, ART_DIRECTION and WORLD design pages. Updated MAP's stale town-return paragraph.
  Preserved the other sessions' existing changes and historical documentation.

## Verification

- Initial `npm test`: 23/23 runtime suites passed, seed `meadow`.
  `scratch/tests/2026-09-15T13-00-17-921Z-AeUfBh/index.html`.
- Full `npm run test:browser`: 23/23 suites passed, seed `meadow`.
  Opened `scratch/tests/2026-09-15T13-00-37-900Z-VSQJm9/index.html` in the browser.
  Snapshot SHA-256: `69d82ffac765ed1391ba658e8cf6ddaef3e4b3b127ecd65832b3ea05a59e337d`.
- Inspected its town, Lanternrest, ritual, synthetic 150-enemy refined-hero comparison, world/local
  atlas, journal, quest-offer and upgrade-card screenshots. Inspected the first title/save/intro
  flow in the browser with real Enter input. No full ordinary-input campaign is claimed.
- Focused harness probes, `node scratch/direction-audit-gameplay-probes.cjs`, seed `direction-audit`:
  reproduced lost multi-level rewards, Potion consuming a passive kind, delayed shrine effects,
  Sand Glass missing Woods and invalid Luck drop intervals. Root read the probe and reran it.
  These are documented defects, not fixed by this task.
- Final `npm run check`: bundle parses, 9 Python tooling tests, 4 Node tooling tests and 23/23
  runtime suites passed, seed `meadow`.
  `scratch/tests/2026-09-15T13-10-23-159Z-4Qan9L/index.html`.
- Local links in the four new direction/review pages checked; no missing targets or NUL bytes.
  Tracked documentation patches passed `git diff --check`.
- Independent review corrected the mandatory Morrel town handoff, preserved exploration-first
  book discovery, and ensured visual gates do not imply every hard combat position must be escapable.

## Scope and outstanding work

No production gameplay, art, test suite or build tool was edited. Browser suites generated ignored
review artifacts through their existing workflows. No existing save was deleted or reset.
The broader checkout already contained substantial changes from other sessions; none were reverted,
staged or committed here. Work remains on the existing checkout.

The eleven must-fix items remain open as implementation/validation work. Historical design text is
explicitly routed away from current authority, but comprehensive archival cleanup remains MF-11.
No external-player study, complete manual story playthrough, audio listening assessment, performance
benchmark or comprehensive accessibility audit was performed. Scratch evidence is local and ignored;
reproduction steps and observed results are retained in the written review and queue.
