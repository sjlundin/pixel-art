# Violet's Covenant Candle gateway quest

Built on the shared `master` checkout with exact patches. The checkout already
contained other sessions' edits (heroes, return flow, journal, shops and docs);
those were preserved. No branches, worktrees, staging or commits were created.
Baseline: 22/22 runtime suites passed.

## Delivered

- Violet's first town lead sends her to Grand Wizard Alder at the southeast arch
  before Whispering Woods. Includes direct-selection monologue, map and journal.
- 270-second summoning with six escalating phases, offscreen waves capped at 36,
  carried candle artwork, flame HUD, damage/recovery and boundary mechanics.
- Ritual acceptance survives death/reload; attempts reset. Powering the ward
  persists immediately; unclaimed chest remains available after returning.
- Existing chest grants a guaranteed Duplicator and a permanent upgrade unlock,
  then unlocks Violet's Woods departure. Older saves retain their travel and
  preexisting vault offers. Full passive inventories cannot lose the gift.
- Feature/design docs and Wizard proposal reflect the new first quest. Separate
  Thunder/Orb quests remain proposals. Existing wizard/Arcana art is reused.

## Verification

- `npm run check`: bundle assembly/parser, 9 Python tooling tests, 4 Node tooling
  tests, and **23/23 runtime suites**, seed `meadow`.
  Report: `scratch/tests/2026-09-15T12-23-14-788Z-ixvPWX/index.html`.
- `npm run test:browser -- gateway_ritual story quest_dialogue quest_journal world_travel`:
  **5/5 passed**, seed `meadow`.
  Report: `scratch/tests/2026-09-15T12-24-24-087Z-PfKvRq/index.html`.
- Opened the browser reports and inspected actual PNGs for lead and offer dialogue,
  wizard/arch, carried candle, active HUD, low flame, retry, powered arch, chest
  reward, native-size world, live journal, quest map focus and travel. Shortened
  initially overflowing spoken dialogue; reran and inspected corrected captures.
- Browser tests use real keyboard input for accepting/dismissing dialogue,
  selecting Violet, walking through the arch, journal/map navigation and retries.
- Six-seed avoidance-bot smoke test: modest level-3 build, no shrine bonuses or
  invulnerability, 2/6 successes. Successful seeds `wick` and `alder`; failure
  seeds `ember`, `violet`, `covenant`, `meadow`. A level-1/random-choice baseline
  failed 6/6. This is a balance starting point, not a human success-rate estimate.
- `npm run build` rebuilt the playable `demo/index.html`.

Human playtesting and additional Wizard weapon hunts remain future work. No
new region or gateway travel destination was introduced; the ritual summons a
protective ward into the existing arch.
