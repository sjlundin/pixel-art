# Practical improvements to agent verification

Sebastian clarified that agents normally work in separate areas of one shared checkout and that the
workflow does not need exhaustive isolation. Kept that model: worktrees remain for broad or overlapping
changes. This supersedes the review's suggestion to require a worktree for every concurrent task.

## Changes

- Browser runs build a fresh private game automatically, including standalone suites using the helper.
  The main runner shares that snapshot across its suites. Builds and screenshots from different runs
  live separately under `scratch/tests/<run>/` and do not overwrite the development page.
- Each run produces `index.html`: suite results linked to complete logs, clickable screenshot thumbnails,
  the tested game and `results.json` with the seed and page SHA-256. New suites should use `shotDir()`.
- Node game instances and browser pages get a private seeded random sequence. Use `--seed <name>` or
  `load({seed: ...})` to repeat choices. Production game code and randomness are unchanged.
- The runner rejects invalid worker counts, missing option values, unknown options and empty selections.
  It checks that every selected suite completed and keeps failure output in the run's logs.
- The bundler checks fragment registration and syntax, fingerprints the full input set, detects deleted
  inputs and changes during assembly, and atomically publishes complete pages. The dev server returns
  HTTP 503 for a failed game build and recovers after fixing the source and reloading.
- Added a small root `AGENTS.md` and updated working/testing docs. Shared-checkout commits use explicit
  `--only` paths so unrelated staged work is not included. The guidance explicitly requires opening
  screenshots when claiming visual verification and real input tests for input changes.
- Visual inspection of the new gallery exposed a pre-existing boss-suite gap: every boss image showed
  the waypoint tutorial, and its simulation was paused. The suite now dismisses that tutorial, checks
  actual entrance timing and phases, and captures reduced motion too. Game behavior was not altered.

## Verified

- `npm run check` passed: source assembly, tooling checks and all 17 runtime suites.
- Final `npm run test:tools`: 9 Python tests and 4 Node tests pass. Temporary projects cover deleted and
  changed inputs, invalid source, atomic publication failure, edits during a build, HTTP failure/recovery,
  malformed runner arguments, two concurrent browser runs and seeded gameplay without host Math changes.
- Final `npm run test:all`: 32/32 suites (17 runtime + 15 Chrome), seed `meadow`. Report:
  `scratch/tests/2026-09-14T09-52-35-077Z-cGSSZX/index.html`.
- Opened the earlier full browser report in Chrome: its 101 screenshots all loaded, links worked and
  there was no horizontal overflow at 1440px. Inspected the report overview/gallery and a quest-offer
  screenshot. Then inspected corrected King Shroomp rise/impact and Bone Knight ready captures from
  `scratch/tests/2026-09-14T09-52-10-339Z-gETsVi/`. The final run includes those fixes and 102 screenshots.
- `git diff --check` passed. Changes are left uncommitted; other sessions' work was preserved.

## Scope and limits

The game remains the existing 33-fragment IIFE. No gameplay, art, framework conversion or mandatory
worktree workflow was introduced. Browser runs use existing exported art and composed region JSON;
rebuild those inputs first when their sources change. Seeds repeat random choices, not wall-clock
browser timing or fonts. The specialized Pip suite still builds its own preview input at the original
shared path; avoid concurrent rebuilds of that particular preview. Its result screenshots are isolated.
