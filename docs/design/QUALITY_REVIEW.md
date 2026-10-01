# Quality review — Meadow Survivors

Reviewed September 15, 2026 against the working checkout, including concurrent quest-journal,
expedition-return, gateway-ritual and hero-density changes. This review does not assume those
uncommitted changes are missing. No gameplay or art implementation was changed by this review.

Outputs: [game direction](GAME_DIRECTION.md), [art direction for new work](ART_QUALITY_GUIDE.md),
and [must-fix queue](MUST_FIXES.md).

## Assessment

**The game has a stronger world than its systems currently communicate.** Its best moments are
recognizable places, companions with a reason to be there, and a journey that leaves the home and
landscape changed. Its weakest moments make that adventure feel like several independently added
systems: conflicting reward rules, repeated instructions, different menu treatments and combat
information competing with the hero.

Lean into an inhabited, authored adventure with dangerous survivors combat. Prioritize trust,
readability and a complete two-region journey before expanding the weapon catalog or world map.
The issue is not a shortage of content ideas. It is making the existing ideas work together.

## What is good, and how to build on it

### 1. Places have names, purposes and consequences

Castle Lumen gives the realm a destination. Windmill Farm, the garden, Lanternrest, the lodge,
Mirror Spring and the Root Archive have distinct local identities. Morrel returning to town and
the restored camp give progress a visible meaning beyond a number increasing.

**Lean in:** build new content around a place and a change in that place. A repaired crossing,
restored shelter or returning inhabitant is a stronger reward than another anonymous chest.
Reuse landmarks as navigation cues and story anchors.

### 2. The environment invites attention

Ponds, farm equipment, planted gardens, wildlife and warm shelter details make the world worth
looking at. The muted ground and darker enclosing vegetation often leave a useful stage for the
brighter hero. Woods teal, pink fungi and amber light are a promising regional language.

**Lean in:** improve composition and local storytelling. Put detail where something happens.
Keep quiet movement space between clusters. More decorative marks everywhere would weaken this.

### 3. Weapons have the beginnings of a movement vocabulary

The sword's swept attack and melee interruptions, boomerang return steering, orbiters, growing ice
and telegraphed charges offer more than passive damage arithmetic. Pip, Violet and Fern also begin
with different movement and combat identities.

**Lean in:** make those relationships visible and reliable. Judge an upgrade by the decision it
changes: how close to stand, which route to take, when to cross a threat, what to pick next.

### 4. Planning has improved

The current map, persistent journal, explicit quest acceptance and retry state help players regain
their place. Pausing while reading is appropriate for a game that combines combat with named
objectives. Walking home and keeping an expedition after completion create useful pacing options.

**Lean in:** one current objective, one meaningful map target and one consistent account of what
will survive a return or death. Finish the pointer path into these systems.

### 5. The project can reproduce its work

Authored map sources, rebuildable sprites, runtime checks, isolated browser snapshots and screenshot
reports are real strengths. Save migration and fresh-file onboarding already have dedicated tests.
This is a good foundation for quality; the missing part is testing the right player-facing contracts.

## What is weak

### Reward integrity undermines the build loop

Focused harness probes reproduced five issues despite the green general suites:

| Issue | Observed result | Player consequence |
| --- | --- | --- |
| Several level thresholds crossed by one pickup batch | 60 red gems moved level 1 to 10; one choice later the game resumed with only one upgrade. | A large XP reward silently discards most of its value. |
| Red Potion counted as a passive | Three passives plus one heal became four occupied kinds; 300 subsequent rolls offered no new passive kind. | Recovering health secretly damages the future build. |
| Buying Might and walking straight out | Damage multiplier stayed 1 after purchase and departure; rebuilding the run changed it to 1.08. | A paid upgrade appears ineffective until an unrelated reset. |
| Sand Glass affects only the starting region | Meadows rose from 420 to 480 seconds; Woods stayed at 480 after entry. | The purchase promises more than it delivers. |
| Luck makes drop intervals overlap | At 0.01 Luck, both clocks and bomb crates disappeared from a complete deterministic sample of drop rolls. | A positive stat removes two useful reward types. |

These are controlled reproductions, not estimates of how often players hit them. Fix them before
interpreting build strength, economy or difficulty data. See the exact gates in MUST_FIXES.md.

### Persistence has several meanings, but the game speaks as if it has one

The normal current end-run code retains earned acorns and region clears on death. Woods discoveries
such as Fern, the book and Lanternrest require safe return. Other milestones save immediately.
Meanwhile the title still says “RISK IT ALL” and some descriptions imply clears require returning home.

These categories can be intentional. The inconsistency is their explanation. Players need to know
whether a reward is permanent, carried or temporary before choosing what to do next. Silent storage
failure further weakens trust: the UI can look successful when persistence did not happen.

### The game asks players to learn several clocks

Ordinary enemy strength follows expedition time; enemy pools follow regional time; the visible
countdown can remain still until story readiness. The ritual overrides ordinary spawns with its own
locally scaled waves. A player taking time to explore may meet stronger enemies while the prominent
quest clock suggests nothing has advanced.

This is a design concern established from code, not proof that the desired difficulty is too high.
Expose the relationship and play the full route before changing balance. The existing ritual already
protects its enemies from global-time scaling; the surrounding expedition still needs examination.

### Combat information lacks a firm priority

The synthetic 150-enemy comparison has many charge lines and circles converging on the hero while
damage numbers and effects compete for the same space. The hero's added detail cannot solve this.
The ordinary ritual capture is much clearer, which is encouraging: readable danger is achievable.

The stress image does not establish that a typical first session has this many simultaneous chargers.
It does expose a limit that new enemy and weapon work should not amplify. Preserve attack information;
first simplify decorative feedback, duplicate target marks and text over the hero.

### Menus are functional but feel assembled from different eras

Quest dialogue and upgrade cards use bright blue, heavy borders and large all-caps headings.
The map and journal use thin gold/slate frames, calmer panels and mixed-case content. Pause and
results use another scale and treatment. These individually usable parts lack a shared hierarchy.

The Morrel offer repeats the beacon instruction in its heading, body and portrait dialogue, alongside
state labels and interaction footers. This makes a simple request look administrative and removes
character from the conversation. Better writing and shared components will help more than ornament.

### Visual ambition is uneven

The illustrated realm map is substantially more detailed and painterly than the playable terrain.
Treat it as an intentional cartographic illustration, with accurate geography and matching symbols;
do not use it to justify painterly assets scattered through the game world.

The current heroes are more detailed than older keepers and enemies. That can usefully prioritize
the player. It needs explicit category rules and consistent use of the approved hero artwork.
Pip's game-over renderer still requests absolute frame 6, which is a walk frame in his new sheet.

Repeated outlined oval crowns expose the construction of forests. Garden, castle, farm and lodge
architecture also need shared material and lighting rules to make their different motifs feel related.
Improve large silhouettes and transitions before adding more texture or upgrading every asset's density.

### The second region is more distinct visually than mechanically

Woods Briarlings, Acorn Hoppers and Lantern Moths reuse the broad walker, hopper and flying-wobbler
roles of Shroomps, Slimes and Bats. Hollow Oak and King Shroomp also share slow movement and nearby
summoning behavior (`data_enemies.js`, `update.js`). Local rescue and ritual encounters add useful
variety, but recolored roles alone will not sustain an expanding realm.

Give the Woods a characteristic positioning problem and its boss a recognizable maneuver before
increasing enemy count. This is a direction recommendation, not a claim that every shared archetype
is wrong. Reuse simple supporting enemies around a distinct encounter.

The Codex also delays evolutions until the Woods book, and only eight formulas are currently
learnable on new saves. That discovery gate is intentional. Measure when a new player first sees
a build transformation before investing in another evolution tier; existing signature weapon
upgrades can demonstrate the fantasy without revealing recipes early.

## Design inconsistencies to prevent recurring

| Conflict | Direction |
| --- | --- |
| Old all-or-nothing extraction versus voluntary return | Preserve current Keep Exploring and recall. Make reward wording match actual lifetimes. |
| Old four-region grid versus authored Meadows/Woods | Use the current registry for built content; WORLD.md's wider geography is future intent. |
| “Any hero” versus required Violet ritual | Document the existing story exception. Keep ordinary region access/build choice distinct. |
| 16px recolored heroes versus authored 48px heroes | Current hero density and approved designs win; old skin recipes are legacy. |
| Fixed palette versus established environment/UI overrides | Name the approved families and their scope. Sprite pixels and runtime composition are separate rules. |
| Three beacons announce a vault opening while the new reward belongs to the ritual | Distinguish the physical gate opening from eligibility to claim the chest. |
| World minimap visible at top left, map click hotspot at top right | Put interactions on their visible controls; add discoverable journal/pause access. |
| “Built/playtested” versus debug-assisted functional checks | Report functional, visual and ordinary-play evidence separately. |

## Evidence and limits

- Final `npm run check` passed: bundle validation, 9 Python tooling tests, 4 Node tooling tests and
  all 23 runtime suites, seed `meadow`.
  [Final check report](../../scratch/tests/2026-09-15T13-10-23-159Z-4Qan9L/index.html).
- `npm test`: **23/23 runtime suites passed**, seed `meadow`.
  [Runtime report](../../scratch/tests/2026-09-15T13-00-17-921Z-AeUfBh/index.html).
- `npm run test:browser`: **23/23 browser suites passed**, seed `meadow`.
  [Opened browser report](../../scratch/tests/2026-09-15T13-00-37-900Z-VSQJm9/index.html).
  That report includes the snapshot and build fingerprint; catalog checks are among its suites.
- First title, save selection and opening thought were inspected in the browser with real Enter input.
  This was an opening-flow inspection, not a complete manual playthrough.
- Inspected current captures: [town](../../scratch/tests/2026-09-15T13-00-37-900Z-VSQJm9/pip-production/town.png),
  [Lanternrest](../../scratch/tests/2026-09-15T13-00-37-900Z-VSQJm9/environment/lanternrest.png),
  [ritual](../../scratch/tests/2026-09-15T13-00-37-900Z-VSQJm9/gateway-ritual/07-middle-waves.png),
  [synthetic crowd](../../scratch/tests/2026-09-15T13-00-37-900Z-VSQJm9/pip-refinement/combat-150-refined.png),
  [world map](../../scratch/tests/2026-09-15T13-00-37-900Z-VSQJm9/map-atlas/01-world.png),
  [local map](../../scratch/tests/2026-09-15T13-00-37-900Z-VSQJm9/map-atlas/04-woods-quest.png),
  [journal](../../scratch/tests/2026-09-15T13-00-37-900Z-VSQJm9/quest-journal/03-active-quests.png),
  [quest offer](../../scratch/tests/2026-09-15T13-00-37-900Z-VSQJm9/quest-dialogue/02-quest-offer.png),
  [upgrade cards](../../scratch/tests/2026-09-15T13-00-37-900Z-VSQJm9/rerolls/01-available.png).
- Reproductions: `node scratch/direction-audit-gameplay-probes.cjs`, seed `direction-audit`.
  Root reran and inspected the output. Scratch evidence is local and ignored by Git; the durable
  reproduction recipes and results are summarized here and in MUST_FIXES.md.
- Source review covered gameplay, progression, UI, art rules and feature notes. Key functions:
  `rollChoices`/`applyChoice`, `gainXp`, `newGame`/`beginRun`/`endRun`, `killEnemy`, `spawnEnemy`,
  `updateSpawns`, `drawOver`, storage wrappers and input routing.

There was no external-player study, full ordinary-input campaign, performance benchmark, audio
listening review or comprehensive accessibility audit. Do not claim retention, balance, frame-rate
or audio quality is verified from this work. Existing functional tests are valuable; they do not
answer whether a new player understands the journey or enjoys repeating it.
