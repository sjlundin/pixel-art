# MF-06 progression contract and wording

Scope: verify the existing persistence contract and correct player-facing descriptions. No new loss
rules or save-format changes. Storage failure feedback remains the next task; MF-06 is not VERIFIED.

Baseline: `npm test`, seed `meadow`, 27/27 passed. Report:
`scratch/tests/2026-09-16T05-47-23-584Z-cA9oVB/index.html`.
Existing checkout and unrelated changes preserved.

Implemented:

- Verified the matrix against real milestone and reward paths for home, ordinary death, pause T
  and reload, with current and versionless legacy saves. No payout, penalty, mastery, shrine,
  hero eligibility, supply-consumption or save-format changes.
- Preserved the Woods-clear Lanternrest fallback: a banked clear enables the starting point on
  the next game creation, even after death/title abandonment. Also checked old `stages` migration,
  Meadow/Hollow hero eligibility and historical loss counters without re-enabling risk.
- Added a presentation-only carried-discovery snapshot in `run.js` and `ui_outcomes.js`, integrated
  through `hud.js`, `main.js` and `ORDER.txt`. Two outcome columns replace truncated notes; all five
  Woods discoveries fit. The clear-based Lanternrest reward is reported with banked clear credit.
- Updated title/pause, keeper quests, records/mastery, power choices, gateway reward wording,
  journal lifetime labels and exploration-first book visibility in `title.js`, `render.js`,
  `hub_menus.js`, `ui_menu.js`, `gateway_ritual.js`, `ui_journal.js`, `map_entries.js` and `meta.js`.
  Beacon quest credit persists, while physical flames reset; the copy now makes that distinction.
- Updated Game Direction, MF-06 status, feature notes, Architecture, README and test guide.

Final verification:

- `npm run check`: bundle assembly/parsing, 9 Python tooling tests, 4 Node tooling tests and
  **28/28 runtime suites**, seed `meadow`, passed.
  `scratch/tests/2026-09-16T06-06-02-903Z-pXFFqx/index.html`.
- New `runtime/progression_contract.cjs`: **24 current/legacy outcome cases**, plus the old-save
  migration case; exact payout, immediately written milestones, banked clears/mastery, book vs
  hand-in, all carried discoveries, fresh build/pickups/encounters, supplies and beacon resets.
  Existing suites also cover partial errand collection and the full ritual clock.
- **8/8 browser suites**, seed `mf06`: progression_contract, expedition_return, quest_journal,
  quest_dialogue, gateway_ritual, story, book and upgrade_rewards.
  `scratch/tests/2026-09-16T06-05-57-476Z-dcZKON/index.html`.
  Opened the generated HTML report in Chrome (8 passing entries) and inspected screenshots.
- Inspected title, pause contract, all-five-discovery completion, death/home results, carried book
  and permanent gateway journal entries, records, mastery, upgrade lifetime, restored camp/toolkit,
  beacon turn-in, live ritual journal and book hand-in. Normal 1440×810, compact 640×360 and existing
  960×540 journal views fit. Final outcome samples are `progression-contract/compact-02-all-rewards.png`,
  `compact-06-death-result.png`, `compact-07-home-result.png`; the two-clear compatibility case is
  `compact-11-woods-clear-route.png`. Keyboard continue/pause/T/title/restart, pointer home and actual
  page reload all exercised. Fixtures isolate outcomes; this is not MF-07 ordinary-play validation.
- `git diff --check` passed. Unrelated checkout changes were preserved; no commit created.

Remaining: MF-06 storage-failure injection, persistent nonblocking failure feedback, truthful
write-success semantics and three-file failure/isolation checks. This task establishes the
normal-storage progression/wording portion only; **MF-06 stays IN PROGRESS, not VERIFIED**.
The storage-failure task can proceed next. Do not treat MF-06 as a completed gate for MF-07.
