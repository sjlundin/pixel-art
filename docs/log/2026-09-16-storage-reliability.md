# MF-06 storage reliability

Task card:

- Player problem: storage failures look like durable progress and migration can delete its only copy.
- Primary pillar: a home that remembers; make save health visible without blocking play.
- Existing implementation: localStorage wrapper, three file slots, existing outcome/journal/menu layers.
- Scope: storage and status fragments, meta migration/save/delete paths, UI save claims, isolated tests.
- Lifetimes: unchanged. Failed writes retain the latest per-file snapshot in memory; retry every five seconds or manually. An unreadable existing garden must never be overwritten by a temporary one.
- Cases: unavailable reads, quota writes, recovery, failed deletion/migration, legacy and current reload, three-file switching and isolation.
- Views/input: normal and compact title/files, gameplay, journal, purchase and results; keyboard movement/menus and pointer retry.
- Evidence: baseline runtime, focused runtime/browser suites, full check, opened report and inspected screenshots.
- Limits: memory cannot survive page closure; conflicting pre-existing saves require reloading to open the original, losing temporary progress.

Baseline `npm test`, seed `meadow`: **28/28 passed**, report
`scratch/tests/2026-09-16T06-21-30-063Z-ey5oPy/index.html`.

Implemented:

- Added `src/game/storage.js`: caught storage reads/writes/removals, latest pending snapshots per
  key, read cache, recovery, conservative unknown-slot protection and centralized truthful UI copy.
- Updated `meta.js` so saves return write success, legacy cleanup requires a durable destination,
  and failed deletion preserves the current file/META. A temporary garden cannot replace or delete
  a hidden existing/legacy save, including a legacy-only read failure with readable empty file 1.
- Added `ui_storage.js` and `src/page.html` status panel; integrated retry and space reservation in
  `main.js`. Five-second/manual retry, no modal interruption, slate/gold styling and readable DOM text.
- Updated `helpers.js`, `ui_menu.js`, `ui_outcomes.js`, `title.js` for session/in-memory claims and
  failed-delete feedback. Pause now explicitly warns that reload loses unsaved progress. Routed the
  sword-aim preference through the wrapper in `input.js`; registered fragments in `ORDER.txt` and
  exposed test state under DBG in `debug.js`.
- Added `tests/runtime/storage_reliability.cjs` and `tests/browser/storage_reliability.cjs` with
  isolated Map/browser contexts. Updated README, Architecture, test guide, Storage Reliability,
  Progression Contract, Game Direction and MF-06 status. Unrelated changes preserved; no commit.

Final evidence:

- `npm run check`: bundle assembly/parsing, **9 Python + 4 Node tooling tests**, **29/29 runtime
  suites**, seed `meadow`, passed. Report:
  `scratch/tests/2026-09-16T06-36-36-976Z-NsfJ03/index.html`.
- Runtime coverage: every file individually failing and all three simultaneously pending; latest
  snapshots across selection and successful reload; unavailable/cached reads; automatic retry;
  last-file preference failure; legacy migration/cleanup failures and versionless compatibility;
  hidden existing/legacy protection; failed deletion preserved without later surprise deletion;
  actual pause text rendering. The prior **24 current/legacy progression outcome cases** also pass.
- **9/9 browser suites**, seed `mf06-storage`: storage_reliability, progression_contract,
  expedition_return, quest_journal, quest_dialogue, gateway_ritual, story, book and upgrade_rewards.
  Final report opened in the in-app browser:
  `scratch/tests/2026-09-16T06-36-29-827Z-1pSO1H/index.html`.
- Real keyboard/pointer purchase, movement, journal, pause, title, all-three-file selection, manual
  retry, home and deletion controls passed at **1440x810 and 640x360**. Actual browser reload retained
  all three files separately. Automatic recovery cleared the notice without a click. A throwing
  localStorage getter allowed temporary play and subsequently protected a pre-existing 777-acorn save.
- Inspected normal purchase/journal/home and compact purchase/play/journal/pause/title/files/recovery,
  death/home, failed deletion, unavailable files and protected-existing-save screenshots. Initial
  visual review exposed misleading pause/reload text, which was fixed and regression tested.
  Final revised views: `storage-reliability/compact-04-pause-warning.png`,
  `compact-08-death-in-memory.png`, `compact-09-home-in-memory.png`, `compact-10-delete-failed.png`,
  `compact-12-protected-existing-save.png` under the final report. Warning/controls are readable,
  no overlap with the canvas, and the new text states the observed memory-only result.
- `git diff --check` passed. No real browser profile, production-origin save or player data accessed.

Acceptance: **MF-06 VERIFIED**. Both this storage task and the earlier progression-contract task
have evidence for their acceptance gates. No unresolved MF-06 defect found. Limitations are explicit:
pending memory is lost if the page closes before recovery; a protected pre-existing save requires
reload to open and temporary conflicting progress is discarded. No automatic merge/account system
was added. This is correctness/visual evidence, not ordinary-play or onboarding validation.

The next numbered task can proceed when assigned. MF-07 still needs its own ordinary-input journey
and unfamiliar-player evidence; no work on that task was performed here.
