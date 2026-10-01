# Meadow Survivors - master plan

The one page that says what is being built, in what order, and who decides what. Detailed designs live
in `docs/design/`; this file only orders them. Since 2026-09-14 the dated session notes go to
`docs/log/YYYY-MM-DD-<topic>.md`, one file per session (the entries below are the log up to that day);
this file is edited by exact-match patches only, because concurrent whole-file writes destroyed its
head once. How to work here: `docs/AGENTS.md`; where things are: `docs/ARCHITECTURE.md`.

**Current next milestone:** stabilize the existing two-region slice using
[`docs/design/MUST_FIXES.md`](docs/design/MUST_FIXES.md) before expanding regions or progression.
[`GAME_DIRECTION.md`](docs/design/GAME_DIRECTION.md) and
[`ART_QUALITY_GUIDE.md`](docs/design/ART_QUALITY_GUIDE.md) govern new work. The milestone ordering
and dated entries below remain historical context; the user's current assignment takes precedence.

**Weapon sweep, September 18:** per-source damage/utility collection, expedition lifetime and the
visible Performance panel are implemented ([contract](docs/features/COMBAT_PERFORMANCE.md)).
Next in that workstream: ordinary Sword/Fireball/Boomerang comparisons. MF-07's unfamiliar-player
gate still applies before content expansion.

## Who does what

| Who | Owns | Does not do |
|---|---|---|
| **Sebastian** | Hands out the work, makes the aesthetic calls, plays the game, has the final say on everything | |
| **Claude** | Builds what is handed out: code, art, art pipeline, map composition, gameplay, tools, docs, this log; judges its own art against the scaled preview and `docs/design/ART_DIRECTION.md` and shows renders when a look is in question | Decide looks over Sebastian's call |

Astra, the ChatGPT art director of 2026-09-10 to 2026-09-14, is retired; `astra/` is an archive (see
`archive/astra/README.md`). This file's head was restored from commit 1414d80 on 2026-09-14 after the working
copy lost its first 11.8 KB to NUL bytes. The milestone tables below are as written on 2026-09-10, with
owners rewritten without Astra and the Woods rows of M2 marked from the log; nothing else has been
re-planned. The dated log at the end is the record of what has been built since.

## Where we are (2026-09-10)

Region 1 (Castle Lumen, the Outer Ward, Willow Meadows, 176x100 tiles) is composed, drawn, wired and
has had two polish passes. The run loop, extraction choice, 12 weapons with evolutions, shrine
economy, bestiary and debug harness are built. 162 sprites. Nobody has played region 1 through by
hand yet. The landscape pass moved terrain to a softer palette than the actors use; that split is
undecided. The project is now under git (baseline commit 2026-09-10).
First playtest notes (2026-09-10) fixed the same day: the Ward HUD showed the run's 0 acorns instead
of the bank, and the Duplicator was rolling on level-ups; it is now vault treasure only.
Second round the same day: the Star Sword now cuts at the nearest beast, reaches 20 px and
melee hits stagger non-boss attacks (see the session note at the end).
Third round (2026-09-10, from playtest feedback): three save files with delete, spawns only on ground
that can reach the hero plus a detour for walkers that meet a tree, and knockback-immune bosses (session note
at the end).

Status tags: **DONE** shipped and checked; **DOING** in progress; **NEXT** queued in order;
**LATER** written down only; **WAIT(x)** blocked on x.

## M1 - Region 1 finished, not just playable

The bar: someone who has never seen the game watches thirty seconds of Willow Meadows and wants to
play it. Everything in M1 is judged against region 1 only.

| # | Task | Owner | Status |
|---|---|---|---|
| 1.1 | Visual audit of region 1 from the eleven game-screen panels plus the whole map in pack `001`: Claude lists the fixes, Sebastian picks | Claude, Sebastian decides | LATER |
| 1.2 | Decide the landscape-versus-actor palette split (comparison panels in pack `002`) | Sebastian | LATER |
| 1.3 | Apply the 1.1 fix list and the 1.2 decision to `art/`, `tools/regions/meadow.py` and `game.js`; re-render; second review round | Claude | WAIT(1.1, 1.2) |
| 1.4 | Real in-game frames (title, Ward with HUD, a fight, level-up, shrine menu) captured through `tools/serve.py` into pack `001` | Claude | DONE |
| 1.5 | First human playtest of region 1 with the checklist in `archive/astra/README.md` (arena width against real crowds, corridor widths, the 7:00 clock, the walk to Kingshill) | Sebastian | NEXT |
| 1.6 | Tune from 1.5: spawn density per room, clock, boss HP; keep the difficulty philosophy (deaths expected, do not soften) | Claude | WAIT(1.5) |
| 1.7 | Regression harness: extend `tests/runtime/meadow.cjs` with a headless run (N ticks, level-ups, boss kill, both choices) that fails on any error; run it before every commit | Claude | DONE as far as infrastructure goes (2026-09-14: `npm test` runs 17 runtime suites in seconds, `npm run test:browser` 14 Chrome suites; `npm run check` is the pre-commit gate). A dedicated long headless-run suite is still open. |
| 1.8 | Atmosphere pass: a colour script (dusk grading, light layer, emissive letters, particles, hitstop) proposed with renders, approved by Sebastian, then implemented in the renderer | Claude, Sebastian decides | LATER |

## M2 - Two regions in one world

| # | Task | Owner | Status |
|---|---|---|---|
| 2.1 | Whispering Woods art brief: what makes a forest region read differently from the meadows' forest edge; landmarks, enemies, boss silhouette | Claude | DONE (`art/world/WHISPERING-WOODS.md`) |
| 2.2 | Engine: the world holds several regions; `buildWorld` loads every `demo/regions/*.json`, gates connect them, each region keeps its own clock and pool; travel through the Fallen Oak | Claude | DONE (log 2026-09-11 and 2026-09-14) |
| 2.3 | Compose Whispering Woods in `tools/regions/woods.py` to the brief and render it | Claude | DONE (log 2026-09-11) |
| 2.4 | Woods tiles, landmarks, enemies, the Hollow Oak boss | Claude | DONE (log 2026-09-11) |
| 2.5 | Wire the Woods: pool, clock, beacons, vault, waystone, camp, gate onward | Claude | DONE (log 2026-09-11 to 2026-09-14) |
| 2.6 | Reedmarsh the same way (brief, compose, review, draw, wire) with the Marsh Hag | Claude, Sebastian decides | LATER |

## M3 - The southern realm

Haunted Hollow, Scorched Dunes, Lake Lumen with the Sunken Cathedral, Frozen Crown, Ember Peaks,
then Castle Lumen's interior as the endgame. One region at a time, same five steps as 2.1 to 2.5,
bosses in `docs/design/WORLD.md` order: Drowned Bishop, Cinder Wyrm, Hollow King; a frost hero for the
fourth card in the Hall of Heroes.

## M4 - Systems that deepen a run

More gate objectives (`kills`, `keys`, `survive nightfall`), the second evolution tier and passive
pairs, vault relics, a weekly seed with a tavern leaderboard. All in `docs/design/GAME_DESIGN.md` section 9.
Nothing here starts before M2 has two regions playable.

## Cross-cutting rules

* Commit after every completed task, staging only your own paths; never leave the tree with a broken
  build: `npm run check` (bundle, tooling and all runtime suites) passes, `npm run test:browser` when rendering, menus,
  input or travel changed, `tools/build.lua` and `tools/export.sh` when art changed, `python tools/regions/<key>.py`
  when a region changed. Rules for working next to other sessions: `docs/AGENTS.md`.
* `README.md` contents list and `docs/` stay current; `PLAN.md` status tags are updated by exact-match
  patches; every session leaves a note in `docs/log/`.
* Nothing goes into the game without a render or screenshot being looked at first; nothing is
  called finished without a scaled preview or an in-game frame having been checked. Sebastian has
  the final word on looks.

## Queues

**Claude**: whatever Sebastian hands out next. Written-down candidates: 1.1 audit fix list, 1.2
palette comparison, 1.7 regression harness, 1.8 atmosphere pass, 2.6 Reedmarsh, then M3 and M4.

**Sebastian**: hands out the work; play region 1 once with the checklist in `archive/astra/README.md` and
pass on what happened (free text is fine).

## 2026-09-10 — Star Sword redesign (complete)

Pip now swings a visible silver sword through a directional arc, with swept collision and sequential upgrade cuts. Comet Blade is replaced by Star Sword mastery; silver/cyan trails and gold sparks/edge mark upgrades. Source art and exported sheet updated. Verified with the sword combat harness, existing meadow runtime checks, and browser captures of animation and upgrade states.

## 2026-09-10 — Star Sword feel pass (complete)

From playtest feedback. The sword aims at the nearest beast within auto-target range (260 px) and
falls back to the facing direction when nobody is near; the sweep mirrors so it always falls top to
bottom. Reach 17.5 -> 20 px (the trail follows; the blade sprite is where it was). Melee hits
(Star Sword, Vine Whip; `melee` flag in `WEAPONS`) stagger a non-boss beast out of a telegraphed
attack: the spiny's wind-up and roll (stunned 1.1 s, then it winds up again), the storm cloud's
bolt; bosses shrug it off (`interruptEnemy` in `game.js`, rules in `docs/design/GAME_DESIGN.md` section 3).
Verified: `tests/runtime/sword.cjs` covers the reach edge, nearest-beast aim and the stagger
through the real tick; `check_meadow_runtime.cjs` green; browser capture of a left-hand cut
cancelling a spiny's wind-up while the hero faces right. Astra has not seen the trail at the new
reach; it goes into the next in-game frames pack (1.4).

## 2026-09-10 — Save files, reachable spawns, immovable bosses (complete)

From playtest feedback. **Three save files**: the title now opens a file select (`renderFileSelect` in
`pixel-menu.js`; state, keys and storage in `game.js`, section *meta progression*). Enter plays the highlighted file
(an empty one starts a fresh garden), X asks a second time before deleting, Esc goes back, and `T` on the pause screen
returns to the title and the files (giving up a begun run, like `Q`). The single save of 1.0 / early 2.0 moves into
file 1 on first load. **Spawns** land only on ground that connects to the hero's walkable region (`buildComps`,
`compAt`) and, when twelve tries allow it, with a straight tree-free approach (`clearWalk`); a walker that meets a tree
dead ahead sidesteps along it until the way is open instead of jamming (`detour`), and one that is out of sight, stuck
and making no headway for three seconds is moved back to reachable ground on its own side (`relocate`; nothing
visible ever teleports). **Bosses** take no knockback and are not shoved by the crowd. Rules in
`docs/design/GAME_DESIGN.md` sections 1 and 3.
Verified: `check_meadow_runtime.cjs` (now with a real in-memory localStorage seeded with a legacy save) covers the
migration, the file select by keyboard and mouse with text extents, the delete question defaulting to no, 300 arena
spawns all reachable with a clear approach, a lone-tree sidestep (4.7 s), a nine-tile treeline detour (9.0 s), pocket
relocation and boss knockback; `check_sword_runtime.cjs` green (its beasts are now pinned in place after spawning);
browser captures of the file select and the delete question. Astra has not seen the file select; it goes into the UI
audit pack (1.4).

## 2026-09-11 — Farm beacon visibility

Quest beacons render at crisp 2x scale with their bases grounded consistently in the game and
static renderer. The farm beacon at (43,60) has a pale three-tile stone apron and a southern
opening; the water pump and watering can now sit farther down the field edge. Rebuilt the demo,
farm catalog previews and both layered Aseprite map assemblies. Visually checked the farm crop;
confirmed the beacon lights from the northern approach and retains its enlarged lit sprite.
The meadow runtime suite passed on rerun; the first run failed its randomized treeline walker
check. No external aesthetic review claimed.


## 2026-09-11 — Weapon polish and early boomerang tuning

Refined the boomerang, axe and hammer in native Lua/Aseprite art; added bounded pixel
trails, return/catch feedback, orbit trails, bomb fuse/radius cues and thunder impact
accents. Boomerang cooldown is now 2150/1850 ms at levels 1/2 (11.63%/8.11% less
nominal sustained output); damage, piercing, steering, Fern and level 3+ stats remain
intact. Calculations and validation commands are in docs/features/WEAPON_BALANCE.md. Rebuilt
the playable demo; combat regression checks and real Chrome renders passed. Sprite
frames inspected at 6x. No external aesthetic review claimed.

## 2026-09-11 - Farm and garden progression

Added Morrel's persistent farm recruitment errand, spring water and a once-per-run fountain heal, town shop arrival and free tonic. Existing progressed saves keep their shop. Added live quest/vault guidance, map details, potion supplies, bees, animal strolls and spring/beacon motes using existing art. Fixed power-card description overlap. Rebuilt demo/index.html. Farm quest, meadow runtime, browser save isolation and map browser suites pass; screenshots inspected. Details: docs/features/FARM_STORY.md.


## Boss entrances - 2026-09-11
- Added distinct 3.8-second introductions for all four bosses, automatic through spawnBoss, including enraged arrivals and queued encounters.
- Freeze combat and quest clocks during the introduction; protect both sides, retain pause controls, and provide a safe combat handoff. Respect reduced-motion preference.
- Rebuilt demo/index.html. Boss lifecycle tests, Chromium entrance captures, Meadow and Woods regression checks pass.


## 2026-09-11 — Gate introduction and Lanternrest progression

BUILT: Tam's gate introduction, connected Morrel/Violet dialogue, Violet's woodland
lead and selectable Fallen Oak trail, six-briarling Lanternrest encounter, restored
return waystone and safe-return starting-point unlock. Woods boss and night begin
only after restoration. Camp rewards never grant a Woods clear or open its gates;
unbanked camp discoveries are lost on failed sorties. Veteran saves keep their
earned access. The HUD now shows one objective, with contextual map guidance.

Validated the full story, loss/retry, save reload/isolation, farm regression, Woods
travel/combat, boss entrances, meadow collision and menu layout. Chrome screenshots
reviewed in scratch/story-progression. Rebuilt demo/index.html. No full player-driven
balance pass or external aesthetic review claimed. Future: develop the deeper Woods
story and Fern's earned-trust recruitment beyond this camp expedition.

## 2026-09-11 — Living Landscape sheets

Built five native sheets with 132 named assets / 143 frames: 12 ground materials in
three variations, 64 patch masks, eight detail stamps, 15 plants and nine trees.
Added a searchable offline catalog, individual strips, metadata, 6x contact sheets
and four composed scene recipes. Source and rebuild notes: docs/features/LIVING_LANDSCAPE.md.
Fixed shared Aseprite builder tag expansion; rebuilt only the new pack. Verified
palette, dimensions, nonempty frames, disjoint tags and straight-run tile borders.
Asset pack complete; placement into playable maps remains separate. No external
art-director review claimed.

## 2026-09-11 — Living Landscape in the playable meadow

Integrated all five sheets through ten authored beds (263 terrain cells, 71 plants,
six trees), preserving terrain collision and objective access. Added automatic export
registration, ground/detail layering, object depth sorting and matching offline rendering.
Validated meadow reachability, existing meadow/Woods runtime checks and real Chrome
landscape rendering. Screenshots: scratch/living-landscape/game-*.png.

## 2026-09-11 - NPC introduction and progression plan

PLANNED: [NPC introductions and a growing Maple Garden](docs/proposals/NPC_PROGRESSION_PLAN.md).
Reviewed the current keeper, quest, hero, service and save logic. Proposed Tam and
Marta as the starting town cast, Sera after the first resolved expedition, and
later services tied to the Morrel/Violet/Woods sequence. Includes failure recovery,
quiet arrivals, existing-save compatibility, phased implementation and playtest
criteria. Ollo, Bo and Fern's further stories remain later content work. Planning
only: no runtime, balance, art or generated game changes made for this request.

## 2026-09-11 - Small Spiny difficulty reduction

Reduced charging Spinies from 12 to 10 base HP and 95 to 90 base speed; extended their
charge warning from 0.4 to 0.5 seconds to ease Pip's early sword encounters. Damage,
XP and spawn timing stay the same. Rebuilt the playable demo. JavaScript syntax,
sword runtime (including charge interruption) and weapon runtime checks passed.

## 2026-09-11 - Heart of the Woods, chapter one

BUILT: Old Ranger Lodge expedition beyond Lanternrest's western bridge. Reused the
existing Woods kit, added a refined 96x96 ranger lodge variant and native 32x32 Briar
Captain (two frames each), composed the clearing and trail, and added Fern's journal
rescue. Recruitment requires returning home; defeat resets the rescue. Existing
Haunted Hollow access remains valid. The rescue grants no Woods clear or gate unlock.

Rebuilt the art pack, synced 41 sheets, rebuilt the map/demo/review page. Pack validation,
ten collision approaches, rescue/retry tests, Woods and story regression checks pass.
Chrome checks cover dialogue, combat, map, return screen, reload, hero selection and
save-slot isolation. Visually inspected sprites at 6x and gameplay captures; fixed the
inherited Morrel button label and overflowing return text. Review pack 004 is prepared,
not externally reviewed. No full player combat balance pass claimed.

Remaining archive, sanctuary and forest-restoration campaign work is explicitly planned
in docs/features/HEART_OF_THE_WOODS.md; this delivery is the playable first chapter.

## 2026-09-11 - Woodland refinement and optional errands

BUILT: Rowan's scattered toolkit (three authored discoveries, 12 carried acorns) and
Mirror Spring's three lanterns (8 carried acorns and once-per-expedition healing).
Safe return preserves completed errands; death resets discoveries. Duplicate rewards
are prevented. Recovered tools appear at camp; restored lanterns stay lit on later runs.
Refined the spring, Spore Garden, archive approach and camp with existing trees,
flowers, fungi and material beds. Added native tool and lantern sheets: 43 Woods
sheets / 134 named entries / 186 frames total. All 18 approaches remain reachable.

Runtime errands, Woods, Fern rescue, story and map checks pass, including Chrome
rendering and persistent lanterns after reload. Sprites inspected at 6x. Details in
docs/features/WOODS_SIDE_QUESTS.md. Main campaign progression remains planned per user steering;
this work enriches the current world. No external visual review or full player balance
pass claimed.

## Ice Bloom — September 12, 2026
Replaced Ice Shard with a growing snowflake and delayed area burst/50% slow. Low damage at levels 1–3; 9/15 base damage at levels 4/5. Updated Blizzard, snowflake icon and effect, retained unlock key, rebuilt demo. Added burst/timing/area/modifier regression coverage and Chrome growth/burst previews. See docs/features/WEAPON_BALANCE.md.

## 2026-09-12 - Book discovery and formula progression

Removed explicit evolution recipes from level-up weapon/passive cards and the
rotating death-screen tips. Rebuilt demo/index.html; JavaScript syntax checks and
weapon runtime checks passed. Combat and evolution eligibility remain unchanged.

PLANNED in docs/proposals/NPC_PROGRESSION_PLAN.md: recover a magic book from the zone-two
Root Archive and bring it to Elwin to unlock the Unholy Book, Codex and initial
formulas. Each zone from three onward carries a missing page unlocking further
formulas. Includes safe-return persistence, retry, duplicate protection and legacy
save compatibility. Linked the quest into the planned Woods campaign and updated
the game design to distinguish current behavior from future formula gating.

## 2026-09-12 - Responsive environmental life

BUILT: eleven local wildlife routines across meadow and woods, player-triggered
retreat and settling, koi swimming/wakes, watchful owls, butterflies around flowers,
plants bending underfoot, water ripples, waterfall spray, Hollow Oak leaf fall,
glowcap spores and insects around lit spring lanterns. Existing sprites/palette,
no new collision or save state. Bounded local effects; new motion respects system
reduced motion and gameplay pause. Review pages advance the same simulation.

Runtime habitat/retreat/settling/pause checks and Chrome checks for seven scenes,
restored lanterns, reduced-motion pixels and console errors pass. Inspected garden,
farm, spring and Hollow Oak screenshots. Woods progression regression passes.
The broader meadow check passes routes, collision and menus before an existing
"Spell purchase failed" assertion, reproduced with the environment disabled.
See docs/features/LIVING_LANDSCAPE.md and scratch/environment/ for implementation notes
and browser captures. No external art review or full combat balance pass claimed.

## 2026-09-12 - Lost book and Codex in the first two zones

BUILT: the Root Archive vault contains a carried magic book. Elwin offers its lead
following a banked Woods clear; exploration can discover it earlier. Safe return
and hand-in unlock the Unholy Book, Codex and eight initial formulas for free.
New saves require discovered formulas for evolutions. C and Elwin's menu open the
paused Codex; unrecovered formulas remain hidden. Existing saves keep prior
weapon/evolution access without automatically completing the new quest.

Death/abandonment retries, sealed archive, safe banking, duplicate rewards,
formula eligibility, legacy migration and slot isolation pass runtime checks.
Chrome checks cover quest/return screens, Codex paging and mouse selection plus
actual saved reloads. Existing weapon, first quest, Woods errand and run-reset
regressions pass. Reused existing art and archive beacon encounter. Later-zone
missing pages remain planned. Details: docs/features/BOOK_CODEX.md.

## 2026-09-14 - Clear quest acceptance and dialogue

BUILT: shared quest states drive yellow ! offers and green ? hand-ins, explicit
accept/later actions, active reminders with Close, and named turn-in actions.
Acceptance closes the dialogue and confirms in the world; Morrel shows beacon
progress. Full-width quest objectives retain character dialogue and hide stale
world interaction prompts. Existing saves and exploration-first progress work
without migration. See docs/features/QUEST_DIALOGUE.md.

Validation: eight runtime checks pass for dialogue, story progression, first-quest
gating, farm, Woods errands, Fern, book and run reset. Three Chrome checks pass for
keyboard/mouse dialogue, farm recruitment/reload and optional quest banking.
Inspected offer, active, hand-in, marker and optional quest captures at two sizes.


## 2026-09-14 - Connected zones and world-map waypoints

BUILT: automatic, bidirectional walking along the Fallen Oak trail; cached region encounters, pickups and clocks survive return visits during an expedition. Town remains accessible and safe. M/Tab opens the world map; R opens the detailed local atlas. First entry permanently unlocks each built zone waypoint. Fast travel is guarded by actual town bounds and discovery, with a saved first-unlock tutorial. The town gate opens the map, and Bank & Rest secures carried rewards after walking home. Hero changes bank the current expedition before resetting it. Unfinished destinations remain unavailable.

Runtime and Chrome checks cover both walking crossings, the town gate, map pause/navigation, pointer and keyboard travel, discovery/save migration/file isolation, tutorial acknowledgement, saved reload, and preserved region state. Local atlas, combat, first quest, story progression, Woods, book/Codex, errands, lodge, run reset and boss entrance regressions pass. Screenshots: scratch/world-travel/. Details: docs/design/MAP.md.


## 2026-09-14 - Zone rerolls

Unlocked playable zones now grant one free reroll each per run, capped at three.
The starting Meadow grants one; Woods discovery, its quest route or legacy progress
grants the second. Blessings shows the automatic allowance. Existing paid ranks
remain a minimum, and new discoveries grant only the extra charge during a run.
Level-up and chest offers share charges; vault/evolution guarantees remain intact.
Documented pool dilution and reroll probabilities in docs/design/GAME_DESIGN.md.
Validated runtime spending/refills/save isolation/legacy handling, world travel,
run resets, story progression and Codex regressions; Chrome click/keyboard, reload
and menu screenshots passed. Rebuilt demo/index.html.


## 2026-09-14 — Astra retired, plan head restored

Sebastian retired the Astra loop ("I will hand out the work from now on"): `CLAUDE.md`, `README.md`,
`archive/astra/README.md` and `archive/astra/DECISIONS.md` say so, the ownership table and queues above are rewritten
without Astra, and the Woods rows of M2 are marked DONE from the log entries of 2026-09-11 to
2026-09-14. No art, code or game data changed.

The working copy of this file had its first 11,819 bytes overwritten with NUL bytes (most likely two
sessions writing it at the same time on 2026-09-11; git saw it as binary). Restored: the head from
commit 1414d80 plus the 2026-09-10 "Save files, reachable spawns, immovable bosses" note, recovered
from a session transcript. Lost: about 1.9 KB of notes written between that note and the
2026-09-11 "Farm beacon visibility" entry. `art/world/WINDMILL-FARM.md` (untracked) is 5,836 NUL
bytes with no text left and needs to be rewritten.

## 2026-09-14 - Open-world progression design handoff

PROPOSED: `docs/proposals/OPEN_WORLD_PROGRESSION.md` consolidates the user's open-world goals
and the Codex/Fable design critiques into a standalone handoff. Covers persistent
travel and pursuit, local pressure versus objective deadlines, enemy-origin XP,
retry reward budgets, build ceilings, fresh waypoint starts, boss completion flow,
worked examples, staged implementation and measurement criteria. Corrects the
claim that paused local time refunds accumulated pressure and distinguishes a
source-confirmed arrival-protection concern from an unverified full exploit loop.

Documentation only; linked from README. Source references, local links and diff
formatting checked. No gameplay, map data, saves or generated demo changed; no
gameplay tests run for this documentation task.

## 2026-09-14 - Visual inspiration boards

Generated three discussion boards with the built-in image tool and saved them in
`art/inspiration/2026-09-14/`: environments (Maple Garden, Whispering Woods, future
Sunken Cathedral), existing heroes and woodland creatures, and six spell sequences.
The accompanying README preserves exact prompts, discussion points and translation
limits. Inspected all three generated boards. Concept references only; no approved
art direction, production sprites, game behavior or map data changed.

## 2026-09-14 - Dedicated main-character inspiration

Generated and visually reviewed three additional boards: Pip, Fern and Violet,
each with three outfit/silhouette variations and smaller simplified studies.
Saved as 04–06 in `art/inspiration/2026-09-14/`; `CHARACTERS.md` records the exact
built-in image-generation prompts and discussion notes. Proposed concepts only;
no production sprites, approved art direction or gameplay changed.

## 2026-09-14 - Higher-density hero experiment

Authored isolated 48x48 Pip/Star Scout, Fern/Wayfinder and Violet/Bent-Hat Witch
studies, using the fixed palette and four editable layers. Nine frames per hero
cover idle/blink, walk, hurt and talk. PNG strips, per-layer strips, a prototype
manifest, comparison image and Aseprite files live in
`art/prototypes/character-density/`. Rebuild with `tools/build_character_density.py`.

`demo/character-density.html` compares 24px and 48px art at the same display size
and on the existing garden background, with animation, pause and facing controls.
Browser controls/mobile checks passed; all Aseprite frames roundtrip exactly.
The production world backing canvas would need increased resolution to preserve
48px detail at the existing logical hero size. This is a visual experiment;
no runtime, production assets, collisions or saves changed.
