# Must fix before expanding development

Created September 15, 2026. This is a bounded stabilization queue for the existing two-region slice.
Continue bug fixing, readability work and validation; hold new regions and new progression systems
until the gates below are met. Findings come from [the review](QUALITY_REVIEW.md).

**P0**: reward/progress correctness. **P1**: experience and consistency gates before expansion.
“Reproduced” means a focused harness exercised the failure. “Source-confirmed” means the conflicting
behavior or binding is explicit in code. “Validation gap” requires a play/review pass; it is not an
assertion that an unobserved bug occurred. Findings below describe the original failures;
only items explicitly marked VERIFIED have completed implementation and acceptance evidence.

**Final stabilization pass — Codex, September 16, 2026:** MF-01–06 and MF-08–11 are VERIFIED
within the evidence boundaries in the [acceptance report](../log/2026-09-16-final-stabilization-acceptance.md).
The fresh-save ordinary-control journey reached banked Lanternrest and survived real reload:
11 expeditions, 9 deaths, two failed candles followed by a successful 4:30 ritual, 23:43.511 active
simulation time. Read-only diagnostic-assisted keyboard play is not an unfamiliar-player study.
MF-07 stays IN PROGRESS until that study occurs; **content expansion remains on hold**.
Baseline and final full browser suites: 32/32; final check: tooling plus 32/32 runtime.
Seeds, reports, scoped follow-up, observed defects/fixes and the pending human script are in the report.

## P0 — make rewards and progress trustworthy

### MF-01 — Preserve every earned level-up choice

**VERIFIED — Codex, September 15, 2026.** Changes: `src/game/levelup.js`, `run.js`,
`update.js`; new `tests/runtime/upgrade_rewards.cjs` and `tests/browser/upgrade_rewards.cjs`.
Normal, oversized, simultaneous and magnet XP preserve every reward and the remainder;
Growth, rerolls, dropped chests and nearby vaults neither replace nor duplicate choices.
The live browser required nine level selections plus one chest selection at both viewports.
`npm run check`: 25/25 runtime suites plus tooling, seed `meadow`;
[report](../../scratch/tests/2026-09-15T13-34-28-102Z-ZTqyYK/index.html).
Browser `upgrade_rewards`, `rerolls`, `gateway_ritual`: 3/3, seed `mf01-mf02`;
[opened and visually inspected report](../../scratch/tests/2026-09-15T13-34-16-767Z-Wgwfjw/index.html).
[Acceptance details and changed behavior](../features/UPGRADE_REWARDS.md).

**Reproduced.** `src/game/update.js` pickup loop and `gainXp`; `src/game/levelup.js`.

The pickup loop can cross more level thresholds after a level-up has already opened, replacing
choices instead of retaining them. Probe: place 60 red gems at the hero, tick one frame, choose once.
Level rises from 1 to 10, `pendingLevels` is 0, and play resumes after only one reward.

**Done when:** each crossed threshold yields exactly one choice, with XP remainder preserved.
Verify a normal pickup, one oversized gem, several simultaneous gems, a magnet sweep, and queued
starting levels. Choosing or rerolling must not skip or duplicate pending rewards. Add focused
runtime coverage; inspect the repeated choice flow in the browser.

### MF-02 — Stop a consumed heal using a passive slot

**VERIFIED — Codex, September 15, 2026.** Change: Potion's consumed-heal branch in
`src/game/levelup.js`; new `tests/runtime/potion_slots.cjs` and shared browser coverage
in `tests/browser/upgrade_rewards.cjs`. Zero/three/four-kind builds each heal twice,
retain max HP and correct subsequent offers; visible counts remain 0/4, 3/4 and 4/4.
The full-inventory ritual gift and its later upgrades still work without opening ordinary slots.
`npm run check`: 25/25 runtime suites plus tooling, seed `meadow`;
[report](../../scratch/tests/2026-09-15T13-34-28-102Z-ZTqyYK/index.html).
Browser `upgrade_rewards`, `rerolls`, `gateway_ritual`: 3/3, seed `mf01-mf02`;
[opened and visually inspected report](../../scratch/tests/2026-09-15T13-34-16-767Z-Wgwfjw/index.html).
[Acceptance details and limitations](../features/UPGRADE_REWARDS.md).

**Reproduced.** `src/game/levelup.js` `applyChoice`/`rollChoices`; `data_weapons.js` Potion.

Probe: hold Might, Candle and Hourglass, lower HP, choose Red Potion. `G.passives` now includes
`potion`, reaching the four-kind cap. No new passive kind appeared across 300 subsequent offers.

**Done when:** healing changes HP without occupying a build slot. Test with zero, three and four
passive kinds; respect max health and normal repeat-heal availability. Keep the HUD count accurate
and preserve the explicitly reserved ritual gift behavior. Do not raise the ordinary cap to hide it.

### MF-03 — Apply purchased power on the next departure

**VERIFIED — Codex, September 16, 2026.** `run.js` now synchronizes only changed shrine ranks
at creation, purchase and departure; `hub_menus.js` uses this for Armor and the other stats.
Actual damage, movement, firing interval/area hits, pickup/XP/drop effects, revive spending and
banked payout pass, with correct payment/caps, all heroes/mastery, temporary modifiers, supplies
and saved-rank compatibility. Growth, Arsenal and automatic rerolls retain their existing paths.
`npm run check`: 26/26 runtime suites plus tooling, seed `meadow`;
[report](../../scratch/tests/2026-09-16T05-29-25-614Z-rqlSNt/index.html).
Browser `preparation`, `world_travel`, `gateway_ritual`, `upgrade_rewards`, `rerolls`: 5/5,
seed `mf03-mf04`; [opened report](../../scratch/tests/2026-09-16T05-27-58-582Z-Kzp8Qw/index.html).
All 16 preparation screenshots inspected; real purchase/departure controls verified at both sizes.
[Every-stat audit, acceptance evidence and compatibility boundaries](../features/PREPARATION_BONUSES.md).

**Reproduced.** `src/game/hub_menus.js` shrine purchase; `run.js` `newGame`/`beginRun`.

Probe: enter town, buy Might for 18 acorns, walk out. Damage multiplier remains 1; a new run object
finally makes it 1.08. Armor has a special immediate update; most snapshotted modifiers do not.

**Done when:** a purchase made during preparation applies to the very next expedition, exactly
once, without reload, changing hero or leaving and returning first. Cover representative damage,
speed, cooldown and pickup stats, plus relevant caps/charges. Keep queued one-run purchases consumed
only on departure; preserve existing boosts and hero/mastery multipliers.

### MF-04 — Honor Sand Glass across the expedition

**VERIFIED — Codex, September 16, 2026.** `run.js` extends every built regional clock once at
departure, consuming one packed Sand Glass. New `runtime/preparation.cjs` covers all direct starts,
walking and fast travel, later entry, actual countdowns, revisits and successive expeditions through
stock exhaustion; the boosted ritual completes at 270 seconds even after retry. The browser suite
checks payment/packing, real departure and travel, visible regional clocks and the separate 4:30 HUD.
Checks and browser reports are the MF-03 reports above; all acceptance conditions passed.
[Clock contract and evidence](../features/PREPARATION_BONUSES.md#sand-glass-application-contract).

**Reproduced.** `src/game/run.js` `beginRun`; `meta.js` Sand Glass description.

The offer promises 60 seconds on every quest clock; code extends only the starting region. Probe:
start with one boost, depart Meadows, enter Woods. Clocks are 480 and 480 rather than 480 and 540.

**Done when:** the documented boost affects each applicable regional quest clock once, including
direct starts, later entry and revisits. A region switch must not repeatedly add time. Keep the
Covenant Candle's specified 4:30 encounter duration separate from regional quest clocks.

### MF-05 — Make Luck drop probabilities valid

**VERIFIED — Codex, September 16, 2026.** `combat.js` now builds cumulative thresholds from
nonnegative reward widths. Baseline odds and the total `.095 + 4*Luck` are preserved; heart/acorn
chances grow, while magnet/clock/bomb chances remain .005/.004/.006. Every individual reward is
nondecreasing across all 24 shrine 0–5 / Clover 0–3 combinations, including current and saved-rank
maxima. New `runtime/luck_drops.cjs` verifies 48,000 actual sweep kills, exact and adjacent-double
boundaries, valid remainders, unchanged gems/boss loot and duplicate-kill protection.
`npm run check`: 27/27 runtime suites plus tooling, seed `meadow`;
[report](../../scratch/tests/2026-09-16T05-40-09-094Z-u1Bzft/index.html).
Browser `luck_drops`, `preparation`: 2/2, seed `mf05`;
[opened report](../../scratch/tests/2026-09-16T05-41-05-752Z-m7AKgC/index.html).
All ten new screenshots inspected at normal/compact sizes; real input purchases, selects Clover,
and collects clock/bomb drops with working freeze/explosion effects.
[Probability rule, reproduction and acceptance details](../features/LUCK_DROPS.md).

**Reproduced.** `src/game/combat.js` `killEnemy`.

The magnet upper bound is `.045 + 2*luck`; the following clock upper bound is `.049 + luck`.
At Luck >= .004, the clock interval vanishes. Later intervals also overlap. Enumerating 2,000
equally spaced midpoint rolls gave 8 clocks / 12 bomb crates at zero Luck and 0 / 0 at .01 Luck
(one Clover). This is a deterministic interval check, not a statistical play sample.

**Done when:** drop bands remain ordered/nonnegative over every reachable Luck value and all
eligible reward types retain their intended chance. A positive Luck purchase must not accidentally
remove a reward type. Document the intended probability rule and cover baseline, each shrine rank,
Clover combinations and the maximum. Do not compensate by scattering extra pickups manually.

### MF-06 — Align persistence, reward wording and save success

**VERIFIED — Codex, September 16, 2026.** Both progression-contract and storage gates passed.
The current/legacy safe-return, death, title-abandonment and reload matrix is tested without changing
loss rules. Outcome panels distinguish banked acorns/clears/mastery, carried discoveries and temporary
power; journal and quest wording preserve immediate milestones and the Lanternrest Woods-clear
compatibility route. Changed files/checks/screenshots are recorded in
[the session note](../log/2026-09-16-progression-contract.md) and
[feature contract](../features/PROGRESSION_CONTRACT.md).
Storage now retains failed writes per file, retries without modals, displays a persistent nonblocking
warning, and uses in-memory wording for unsaved progress. Unreadable existing/legacy gardens are
protected from replacement or deletion; failed deletion leaves the file intact. Current and legacy
saves, unavailable reads/getters, quota writes, successful reload, recovery and all-three-file
isolation pass with isolated data. No save format, payout, loss or progression rules changed.
`npm run check`: bundle/tooling plus **29/29 runtime suites**, seed `meadow`;
[report](../../scratch/tests/2026-09-16T06-36-36-976Z-NsfJ03/index.html).
**9/9 browser suites**, seed `mf06-storage`, including the prior progression acceptance suites;
[opened report](../../scratch/tests/2026-09-16T06-36-29-827Z-1pSO1H/index.html).
Normal/compact screenshots inspected; real keyboard/pointer controls and automatic/manual recovery
verified. [Storage contract and audit](../features/STORAGE_RELIABILITY.md),
[changed files, evidence and limitations](../log/2026-09-16-storage-reliability.md).

**Source-confirmed.** `run.js` `endRun`; `gateway_ritual.js`; `meta.js` storage wrapper;
`title.js`, `hud.js`, `ui_menu.js` and related quest copy.

There are two related failures of trust:

1. Keep Exploring does not enable risk, and ordinary death retains acorns/clears, but the title
   says “RISK IT ALL.” Woods carried discoveries and immediate quest unlocks behave differently.
2. Storage writes swallow errors, allowing the interface to imply durable success without a save.

**Done when:** the matrix in [GAME_DIRECTION.md](GAME_DIRECTION.md#4-progress-must-have-an-explicit-lifetime)
is verified across safe return, death, title abandonment and reload, including old saves. All reward,
journal and result language matches it. Show carried discoveries separately from permanent unlocks.
Preserve current behavior while resolving wording; any new loss policy is a separate design change.

Inject unavailable storage and failed writes. Show a persistent, nonblocking “progress is not being
saved” state and never falsely confirm saving. Verify normal reload and isolation among all three
files. Do not introduce an account system to solve local write failure.

## P1 — complete the experience before adding more of it

### MF-07 — Make pressure and the first journey understandable

**IN PROGRESS — pressure communication implemented, Codex, September 16, 2026.** The HUD
labels readiness-gated countdowns separately from expedition pressure; Clocks explains ordinary
scaling, regional spawning, encounter pauses and ritual-local scaling. Fresh/established, pause,
transition, retry and post-ritual checks pass. No difficulty values changed. See
[implementation and evidence](../features/STABILIZATION_UX.md) and
[separate balance observations](../proposals/PRESSURE_BALANCE_OBSERVATIONS.md).
The ordinary-input journey is now complete; unfamiliar-player validation below remains OPEN.
See the [final acceptance report](../log/2026-09-16-final-stabilization-acceptance.md) for milestone
times, builds, all nine deaths, candle retries, navigation mistakes, assistance and reload evidence.
This informed agent pass does not establish unassisted onboarding or human pacing.

**Source-confirmed design mismatch + validation gap.** `spawning.js` uses global time for ordinary
enemy strength and regional time for pools, while quest readiness gates the visible countdown.
The ritual has an explicit local wave/scaling override. Functional story suites use debug setups;
they do not establish real first-session pacing.

**Done when:** explain pressure phases honestly and complete a fresh-file ordinary-input journey
through Morrel, King Shroomp, Violet's ritual and a banked Lanternrest. No warps, invulnerability,
seeded quest completion or direct kills in this playability run. Record milestone times, deaths,
builds, navigation confusion and recovery after failure. Include an unfamiliar player before calling
onboarding validated; until one is available, leave that evidence gap visible.

A player should be able to state the next action and what death will cost without developer help.
Keep deliberately hard combat. Fix obscured information and unfair interactions before lowering
stats. Do not require a deathless first attempt as the quality standard.

### MF-08 — Connect visible controls to all essential actions

**VERIFIED — Codex, September 16, 2026.** Visible shared-hit-area map/minimap, journal,
pause, interaction, recall and title paths pass with actual pointer/touch and keyboard input at
1440×810 and 640×360. Real tab switching while holding movement/touch verifies cleanup and
explicit-resume focus pause; existing reading screens are retained. Browser touch emulation was
used; physical mobile hardware was not tested. Controls report: seed `mf08`,
`scratch/tests/2026-09-16T06-47-30-868Z-Yrl2q9/index.html`. Later integrated checks and scoped
files are in [the session note](../log/2026-09-16-stabilization-controls-readability.md).
Opened reports and inspected field/pause screenshots. [Contract](../features/STABILIZATION_UX.md).

**Source-confirmed:** `input.js` opens the map from a top-right hotspot while `hud.js` draws the
minimap at top left. Journal and pause entry lack equivalent visible pointer controls.
**Unverified risk:** movement keys are only cleared by keyup; no focus-loss cleanup was found.

**Done when:** pointer/touch users can discoverably enter and exit map, journal and pause, interact,
recall and return to title. Hit areas match visible controls. Exercise the complete path at the
smallest supported viewport, not just clicks inside already-open menus. If touch is intentionally
partial, state that clearly rather than claiming complete support.

Also hold movement, leave the tab/application, release elsewhere and return. Verify no stuck keys
or touches; define and verify the intended focus-pause behavior before fixing any observed failure.

### MF-09 — Protect combat readability and hero state

**VERIFIED — Codex, September 16, 2026.** The obsolete frame call had already been removed;
all three results now explicitly use named hurt/idle poses, and gameplay, town/rescue, title,
files and menu bindings retain production art/timing. Spatial damage feedback, translucent
friendly effects, visible hero feet and preserved threat paths improve hierarchy. Ordinary
production spawning and labelled 30/80/150 fixtures, three builds, night and reduced motion
were inspected before/after. All 18 simulation snapshots match exactly; no counts, damage,
collision or balance changed. Seed `mf09-compare`; before
`scratch/tests/2026-09-16T06-54-34-218Z-LqURpZ/`, after
`scratch/tests/2026-09-16T06-58-40-772Z-WW6LVj/`. The surrounded 150 scene remains dangerous.
[Evidence and boundaries](../features/STABILIZATION_UX.md).

**Final-pass revalidation:** ordinary play exposed foreground canopy occlusion without crowding.
`render_readability.js` now keeps the same named hero pose visible across tall foreground props.
All three heroes, normal/compact day/night and reduced motion were inspected; runtime checks
preserve simulation state and ordinary open-ground depth. No approved art or combat values changed.
Seed `prompt11-final`, `scratch/tests/2026-09-16T09-18-56-401Z-xALfkI/index.html`;
[reproduction, scoped tests and limits](../log/2026-09-16-final-stabilization-acceptance.md).

**Visually observed:** the synthetic 150-enemy hero comparison has overlapping target circles,
charge lines, effects and numbers around the hero. Ordinary ritual views are clearer; do not treat
the synthetic crowd as measured first-session frequency.
**Source-confirmed:** `hud.js` `drawOver` uses frame 6; Pip's current hurt animation starts at 12.

**Done when:** use named animation state for the game-over hero and audit equivalent hardcoded
hero references. Inspect all three heroes in relevant world/menu/result states. In ordinary combat
and labelled 30/80/150-enemy stress views, the hero and closest imminent threat must be identifiable.
Available escape space must be readable where a route exists; when surrounded, threat boundaries
and damage feedback must explain the danger. This visual gate does not require every position to
be escapable. Include night, representative multi-weapon builds and reduced motion. Reduce
decorative interference before removing meaningful attack warnings.

Use [ART_QUALITY_GUIDE.md](ART_QUALITY_GUIDE.md) for the pass/fail rubric. Opening screenshots is
required; a test that merely creates them does not close this item.

### MF-10 — Consolidate the player-facing language and presentation

**VERIFIED — Codex, September 16, 2026.** Main flow uses shared slate/gold panels, type,
selection and actions; atlas illustration is preserved. Essential copy wraps at fixed sizes,
map objectives have a full reading view, offers distinguish problem/action/reward/lifetime,
and gate access is separate from ritual chest eligibility. READY hand-ins and ACTIVE retries
agree across journal/dialogue. Normal/compact long ritual offers, upgrades, journal, map,
pause and full carried-discovery outcomes were inspected. Seed `mf10`; reports
`scratch/tests/2026-09-16T06-52-29-659Z-C42nGI/` and
`scratch/tests/2026-09-16T06-53-18-733Z-ITKIjZ/`, supplemented by integrated checks in
[the session note](../log/2026-09-16-stabilization-controls-readability.md).

**Visually observed + source-confirmed.** Bright heavy dialogue/cards and thin slate/gold map/journal
have no common specified relationship. Important text is sometimes shrunk to fit. The Morrel offer
repeats one instruction several times. “All beacons lit; the vault opens” also needs to distinguish
physical gate state from the new ritual chest reward requirement.

**Done when:** apply a shared type, panel, selection and action hierarchy to the main flow: initial
quest offer, journal, map, upgrade, completion, pause and result. Keep existing functional layouts
where useful. Wrap, shorten or paginate essential copy at a declared readable size. Show the local
problem, next action, reward and persistence condition once in the appropriate places. Use the same
names and state labels everywhere. Inspect compact and normal-size screens with their longest
real strings. A complete visual reskin is not required to establish consistency.

### MF-11 — Retire contradictory instructions as current authority

**VERIFIED — Codex, September 16, 2026.** Current entry points and contracts were checked against
implementation. GAME_DESIGN/WORLD grid, sealed-Ward, risk and old expansion sections are locally
labelled historical; active economy, Luck, Fern, Woods travel and debug API text is corrected.
ART_DIRECTION no longer prescribes obsolete hero dimensions, skins, emblem or uniform timing.
README, PLAN and relevant feature notes route to current rules. Fresh locked-departure copy names
the ritual chest; legacy access/copy remains compatible. History and unrelated work are preserved.
The [final report](../log/2026-09-16-final-stabilization-acceptance.md) records changed files and
source/comment review, final complete checks, seeds and browser evidence. Ordinary-play beacon and
Heart Container copy defects were also repaired and reverified without changing their mechanics.

**Document conflict.** Old grid, sealed-Ward, risk, hero-skin and economy text persists inside pages
labelled “design of record.” This review adds current direction and explicit routing notices; it
does not claim every historical paragraph and backlog has been rewritten.

**Done when:** all active entry points lead to current rules; superseded sections are clearly
historical or moved to the archive. Current docs, source comments and player-facing copy no longer
present opposite contracts for the same action. Check GAME_DESIGN.md, ART_DIRECTION.md, WORLD.md,
MAP.md, relevant feature notes and PLAN.md. Keep historical and compatibility evidence; do not
delete another session's work to make a text search look clean.

## Order of work and evidence required to close the queue

1. MF-01 through MF-05: fix deterministic reward defects and add focused regression cases.
2. MF-06 and MF-11: settle the current contract and remove misleading claims.
3. MF-08 through MF-10: make the established journey readable and operable.
4. MF-07: perform the ordinary-play acceptance pass against the repaired slice; iterate where its
   observations require it. Then consider new regions, extra evolution tiers or broader art migration.

Track each item as OPEN / IN PROGRESS / VERIFIED with owner, changed files, checks, seed, report
path and the observed acceptance result. A recommendation written down is not a verified fix.
Run `npm run check` for code changes and the relevant browser suites for visible/interactive work.
Preserve other sessions' changes and rebuild from authored sources.

### Valuable work after these gates

Canopy massing and variation; material transitions between garden/farm/castle/Woods; more distinctive
enemy behavior; richer town responses; encounter pacing; sound identity; measured frame-time and
accessibility reviews. These matter, but they should not distract from missing rewards, unexplained
progress loss or controls players cannot find. Do not use this list to claim audio/performance defects
that the September 15 review did not measure.
