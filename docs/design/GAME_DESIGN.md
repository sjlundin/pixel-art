# Game design – Meadow Survivors 2.0 "The Realm"

> **Current direction:** read [GAME_DIRECTION.md](GAME_DIRECTION.md) and
> [MUST_FIXES.md](MUST_FIXES.md) first. This accumulated systems reference contains historical
> descriptions. The retired four-region grid, sealed town gate, all-or-nothing Press On risk,
> portal-only banking and Fern-after-Hollow progression below are not instructions for new work.
> Current journey, persistence and quality rules are in GAME_DIRECTION.md; feature notes describe
> delivered changes and migrations. A BUILT tag here does not establish ordinary-player validation.

The playable game (`src/game/`, see `docs/ARCHITECTURE.md`) is a Vampire Survivors-style auto-battler set in **one big realm** of walled-off
regions, wrapped in Zelda-flavoured quests: complete an objective, then return home to bank the rewards. This document records systems and their history. Every section carries a status tag:

* **BUILT** – in the demo and playtested with the debug harness.
* **PLACEHOLDER** – visible in the demo as a stub that shows the intent (a sealed gate, a fogged box, a locked card).
* **PLANNED** – written down only.

**Historical direction, 2026-09-09 (risk and expansion policy superseded):** a huge map unlocked piece by piece through objectives; finishing the main objective lets
the hero leave for the hub (meta progression) or continue at the risk of losing everything gained that run; new
regions favour the heroes unlocked along the way without gating any of them; 3 weapon slots at first, 4 later;
rerolls as progression; upgrade combinations that scale hard for the lucky and the knowledgeable. This version is the
first 10-20% slice; play it, then grow it.

## Quest journal [BUILT]

Press **J** during play, pause or map browsing to open a paused journal with Current
and Completed tabs, objectives across known regions, and links to the quest map.
Accept each quest once per save. Woods errands retain acceptance after death,
abandoning an expedition and reloading; collected items and unbanked discoveries
still follow the expedition rules. Lanternrest and lodge retries retain acceptance
and offer a retry action at the encounter instead of a new quest offer.
See [QUEST_JOURNAL.md](../features/QUEST_JOURNAL.md).

## The Zelda layer: roll, long grass, the Sunken Crypt [BUILT 2026-10-01, not yet playtested]

**Roll** (Shift; Space when nothing is in reach; double tap on touch): a short tumble with an invulnerable
opening and a wall bonk, shared by every hero. **Long grass** fields in Willow Meadows and soft plants
are cut by the blade and the roll, with small drops; this expedition only. **The Sunken Crypt**, a stair
east of Kingshill: five one-screen rooms with a locked camera, shutter trials (survive the summoning,
finish the rest), a small key, a big chest's big key and the Bone Knight as its Warden, whose Heart
Container is unlocked permanently. Not a region clear. See [SUNKEN_CRYPT.md](../features/SUNKEN_CRYPT.md).

## 1. The loop  (BUILT)

**2026-09-15 expedition update:** Boss, camp and Morrel rescue completion offer Go Home or Keep Exploring. Continuing preserves the build and expedition without activating the old all-or-nothing risk mode. Walking into town ends and banks the expedition. H during play, pause or map browsing asks Recall home?; answering yes flies the hero out of the field at once and nothing interrupts it. Q on pause also recalls home. Returning resets the temporary build on entering town. Existing discovery banking and death rules still apply. See [Expedition return](../features/EXPEDITION_RETURN.md).

**2026-09-11 progression update:** Tam introduces the farm rescue at the town gate.
New files now begin with a thought about fetching a map: accept Tam's map and farm
lead before leaving town, then learn the atlas tabs inside the map. Existing saves
retain their travel access. See [map onboarding](../features/MAP_ONBOARDING.md).
Morrel's rescue leads to Violet; her first town conversation sends her to Grand Wizard
Alder at the southeast rune arch. Carry his Covenant Candle through a ring-filling summoning (135 active seconds),
then open the chest to unlock the Duplicator and Fallen Oak trail. Existing saves keep
their Woods access. See [the gateway ritual](../features/GATEWAY_RITUAL.md).
Reclaim Lanternrest in the Woods and return safely to bank
a permanent starting point before starting a new expedition. The camp
does not count as a region clear. Its waystone offers an earlier return route before
the Woods boss. See `FARM_STORY.md` for the current introduction and camp rules.

```
Title -> the Outer Ward (hub, inside the world) -> out the town gate -> Willow Meadows -> boss dead -> CHOICE
   CHOICE: GO HOME -> Home Safe -> hub; KEEP EXPLORING -> same expedition and build
   Death before the first clear -> Game Over, acorns carried home (deaths are expected)
   Walk back into town or recall with H at any time to bank earned rewards.
```

A run is one walk through the realm. Progress lives in one of **three save files** (`localStorage` keys
`meadow_file_1..3`, chosen on the file select that follows the title; the single save of 1.0 / early 2.0,
`meadow_meta_v2`, moves into file 1 on first load). An empty file starts a fresh garden, `X` deletes a file after a
second question, and `T` on the pause screen returns to the title and the files (giving up a begun run; `Q` instead recalls safely). The stake of a run (`runStake()`) is acorns picked up + minutes + kills/40 + region bonuses, times
Greed. Going home banks it plus every region clear (charting, hero mastery, shrine caps, hero unlocks). The completion screen shows the rewards and offers Go Home or Keep Exploring.

## 2. The realm (HISTORICAL September 9–10 snapshots)

This entire section records earlier layouts and contracts, including later annotations. It is not
the current travel, reward or clock specification. Use [GAME_DIRECTION.md](GAME_DIRECTION.md),
[MAP.md](MAP.md) and the current feature contracts; only Meadows and Woods are playable.

**2026-09-10:** region 1 is WIRED AND PLAYABLE. The hub is the Outer Ward at the foot of Castle Lumen, inside the
world rather than on its own screen; walking out of the town gate begins a run and drops the portcullis behind you.
`docs/design/WORLD.md` section 7 records that same historical implementation. The four-land
grid described in the rest of this file is GONE from the code; what remains here is the systems design (extraction
choice, slots, rerolls, evolutions, resonance, economy), some of which has since changed.

**2026-09-09, second pass:** the grid of four recoloured lands below was judged too lazy for the game we want.
The realm is being redesigned map-first as a hand-authored 240x102-tile overworld with nine regions, one visual spine
from the village gate to the Ruined Citadel, gates that are pieces of landscape, campfire spawn points, and every
region visible from day one. The design, the region table, the gate list and the area-by-area build order live in
`docs/design/WORLD.md`; the picture is `export/realm_map_draft.png`. Until that world is built, the demo runs the slice
described here.

The world is a 10x8 grid of 30x17-tile screens (300x136 tiles). Each region is a 5x4 block of screens laid out by hand
(`REGIONS[key].layout`, roles `S M C F P R D .`), walled off by two rings of trees or rocks. `GATES` punch a 3-wide
passage through the walls and block it with a bramble gate (`gate` sprite). Every region has:

* a **waystone** (`M` screen) that wakes the boss when approached; killing the boss clears the region;
* its own **quest clock** that only ticks while you stand in that region and only until it is cleared; at zero,
  nightfall hits that region (existing enemies buffed, spawns doubled, the boss comes hunting enraged);
* **three beacons** (braziers, `beacon` sprite) spread over its open screens: walk up to light one; all three open
  the region's **vault** (the first `C` screen: a sealed ring of rocks with a `rune_gate`), whose chest gives 10 acorns
  and a treasure roll weighted towards new weapons and evolutions. The Meadow chest instead holds the first
  Duplicator gift until Violet completes the Covenant Candle ritual;
* a second, free chest, and its own enemy pool by minutes spent in that region. The Meadows roll this chest per run
  over two authored spots (the farm's south lane, the orchard): 40% each, 20% no chest at all, never both
  (`objects.treasure.spots` in the region JSON, rolled in `buildWorld`).

| Region | Grid pos | Tier | Boss(es) | Clock | Enemy HP mult | First / repeat clear | Gates |
|---|---|---|---|---|---|---|---|
| The Meadow | (0,4) bottom-left | 1 | King Shroomp | 7:00 | 1.0 | 60 / 25 | -> Hollow (N), -> Dunes (E) |
| Haunted Hollow | (0,0) | 2 | Grand Spook | 8:00 | 1.7 | 90 / 35 | -> Frost (E) |
| Scorched Dunes | (5,4) | 3 | Bone Knight | 9:00 | 2.4 | 120 / 45 | -> Frost (N), Ember Peaks (sealed) |
| Frozen Crown | (5,0) | 4 | all three at 0.65x | 10:00 | 3.2 | 160 / 60 | Sky Isles (sealed) |
| Sky Isles | east of Frost | 5 | PLACEHOLDER | | | | fogged box, sealed gate |
| Ember Peaks | east of Dunes | 6 | PLACEHOLDER | | | | fogged box, sealed gate |

A gate opens when the region on its `need` side is cleared this run **and** the hero has pressed on. Sealed gates
never open; walking up to one prints what lies beyond and that it is a future region.

**Scaling.** Enemy HP = base x region multiplier x (1 + 0.4 x minutes, capped at 14 minutes) x 1.5 at night. The
region multiplier carries the difficulty across the realm; the capped time term keeps lingering expensive without
making a long run impossible. Boss HP = base x region multiplier x (1 + 0.06 x minutes, capped at 20). So a fresh
Dunes start is 2.4x from minute one, while reaching the Dunes through the Meadow at minute nine is about 11x: the
risk premium of a continued run versus a charted fast start.

**Fast starts.** A region cleared and carried home is *charted*: the portal can start a run at its `S` screen. Regions
one gate away from a charted region are *seen* (name shown, locked); the rest are `? ? ?`.

**Maps.** `M`/Tab shows the whole realm at 1 px per tile: terrain of every region you have entered or charted, fog
with the name (or `? ? ?`) elsewhere, red/green gate squares, waystones, beacons and chests of visited regions, and the
two future regions as dashed boxes marked SEALED / SOMEDAY. The HUD carries a 10x8 screen grid tinted per region
(green = cleared, grey = entered, dark = not yet), waystone dots (red asleep, magenta awake, cyan cleared), gate dots
and the blinking hero.

## 3. Enemies and elements  (BUILT)

`ETYPES` flags: `fly`, `hop`, `wobble`, `charger` (spiny telegraph), `zigzag`, `still`, `hover`, `tank`, `boss`. Every
weapon deals one element (steel, fire, frost, shock, holy); beasts weak to it take x1.5, resisting x0.6; reactions are
discovered by hitting and remembered on the notice board. The regions are themed so the hero recruited alongside a
region is a comfortable, never the only, answer. The Woods introduces fire-vulnerable enemies for Violet.
Hollow, Dunes and Frozen Crown themes are future plans, not current unlock paths; consult the in-game bestiary.

Drops: heart 1.2%, acorn 6.8% (2.8% of it is the old coin band: gold was removed on 2026-09-14, acorns are the one currency), magnet 0.5%, clock 0.4%, bomb crate 0.6%. Bosses drop six red
gems and eight acorns. Luck increases only the heart and acorn bands; special-drop bands stay fixed
(see the exact contract in section 5).

**Stagger** (BUILT). A hit from a `melee` weapon (Star Sword, Vine Whip) knocks a beast out of a telegraphed attack:
the spiny's wind-up and roll (it stands stunned for 1.1 s, then winds up again), the storm cloud's bolt telegraph (2.5 s
recharge), any wind-up or rush. A creeping spiny is not attacking and is left alone; thrown and cast weapons never
stagger; bosses shrug it off (`interruptEnemy` in `src/game/combat.js`).

**Spiny balance** (2026-09-11). Base HP 10 (was 12), speed 90 (was 95), and charge warning 0.5 s
(was 0.4 s), easing early sword encounters for Pip. Damage, rewards and spawn timing are unchanged.

**Immovable bosses** (BUILT 2026-09-10). Bosses take no knockback from any weapon and are not shoved by the crowd
around them (`damageEnemy`, the separation step); they walk through terrain as before. Shoving King Shroomp into or
through a treeline felt like cheating in the first playtest.

**Where beasts appear** (BUILT 2026-09-10). A spawn lands just off-screen on ground that connects to the hero's
walkable region (a 4-connected flood fill over the solid grid, `buildComps` / `compAt`, rebuilt when a gate opens or
collision changes), preferring a spot with a straight, tree-free walk to the hero (`clearWalk`; twelve tries, then the
first reachable spot; flyers only avoid the Ward). A walker that meets a tree dead ahead sidesteps along it for about
a second and turns round at corners (`detour`) instead of pushing into it forever; one that is out of sight, has made
no headway for three seconds and keeps bumping into things is moved back to reachable ground on its own side of the
hero (`relocate`), as is anything more than 560 px away. Nothing the hero can see ever teleports (`offScreen`).

## 4. Heroes  (BUILT, fourth hero PLACEHOLDER)

Hero traits, passives, exclusives and mastery remain unchanged. Complete the beacon quest to bring Morrel
home, then speak to him by the town fountain for the Kingshill rescue lead. Talk to Violet at Kingshill and
defeat the King to recruit her. Recover the Ranger Journal at the Woods lodge and carry it safely home to unlock Fern;
old Hollow-clear eligibility is retained only for save compatibility. Talk directly to an unlocked companion in the
town square to play as them; Greta at the dojo points players there. A fourth hero is planned for the Sky
Isles, with a frost focus. See FARM_STORY.md for quest and save behavior.

## 5. Weapons, slots and rerolls  (BUILT)

Twelve weapons, five levels each, **3 weapon slots**; the shrine's **Arsenal** blessing (120 acorns, needs 2 regions
charted) adds a fourth. The HUD shows empty slots so the cap is visible from the first run. Passives are capped at
**4 kinds** per run (`MAX_PASSIVES`), so the level-up screen shows `WEAPONS 2/3  ITEMS 1/4`.

**Earned choices.** Every crossed XP threshold grants one choice, retaining the XP remainder.
Simultaneous gems, oversized pickups and magnet sweeps queue all earned rewards. Chests do not replace
them. Each queued offer is rolled after the preceding selection, using the updated build; rerolls
replace only the current offer. Growth's starting levels still grant their own choices without
spending XP. See [upgrade rewards](../features/UPGRADE_REWARDS.md) for regression evidence.

**Rerolls.** Each unlocked zone automatically grants **one reroll per run, capped at three**, shown as GRANTED
under Blessings. Willow Meadows provides the first; discovering the Woods waypoint or unlocking its quest
route provides the second. Future playable zones will provide the third. Camps and repeated visits within a
zone do not add charges. A new zone grants only the extra charge during an existing run; all charges refill
on a new run. `R` or the button under the cards rerolls the whole set; level-ups and chests share the allowance,
and vault treasure and ready evolutions keep their guarantees. Previously purchased ranks remain a minimum
allowance (still capped at three), so old saves lose no paid ranks. No acorns or merchant purchase are required.

This offsets the growing shared weapon pool: at full health, with one starting weapon, no mastery weapon and
no passives, a particular weapon upgrade appears in 3/12 offers (25.0%) initially and 3/17 (17.6%) with all five
shared unlocks. With that expanded pool, spending one, two or three rerolls on the same reward raises the chance
of seeing that upgrade at least once to 32.2%, 44.1% or 54.0% (`1 - (1 - 3/17)^(1 + rerolls)`). These are
per-reward chances with an unchanged pool; rerolls are limited across the whole run. Ordinary draw weights stay
unchanged, and repeated cards remain possible.

Red Potion restores all hearts when consumed and never occupies a passive slot. It can be offered
again after taking damage; the existing exhausted-pool heal fallback is unchanged.

Passives (max Lv 3 unless noted): Heart Container, Big Magnet, Lucky Coin, and six
ones drawn with the shrine's stat glyphs: Whetstone (+12% damage), Candle (+12% area), Hourglass (-8% cooldown),
Duplicator (+1 projectile, max 2), Wing Boots (+8% speed), Clover (more drops). The Duplicator is
**unlocked by Violet's Covenant Candle quest**: the southeast chest gives its first level immediately
and permanently adds it to future upgrade offers. The ritual gift still fits beyond a full four-kind
inventory; it does not permit additional ordinary passive kinds. Older saves retain their pre-quest vault offers.
The Covenant Candle is a separate ritual item, unrelated to the area passive named Candle.

Luck's ordinary-kill bonus chance is `.095 + 4L`, where `L = .005 × shrine rank + .01 × Clover rank`.
Heart and acorn chances grow; magnet, clock and bomb-crate chances remain .5%, .4% and .6%.
Every kill still grants its normal XP gem; boss loot is separate. See the
[drop probability contract and verification](../features/LUCK_DROPS.md) for exact bands and limits.

## 6. Combinations that scale hard  (BUILT first tier, more PLANNED)

**Evolutions** (BUILT). A Lv 5 weapon plus its partner passive (any level) puts a legendary EVOLVE! card on the next
level-up or chest. Level-up cards describe effects without revealing evolution partners;
general tips do not explain the recipe. Alder gifts the Codex and seven formulas
in town after the Covenant Candle chest; the Woods book quest adds Unholy Book
and its eighth formula. These are **BUILT**; new saves require a learned
formula as well as the weapon and partner. Later-zone missing pages are planned.
See [book progression and save compatibility](../features/BOOK_CODEX.md).
The table below is a developer reference, not player-facing instructions. `EVOS` in `src/game/data_weapons.js`:

| Weapon | Partner | Evolution | What changes |
|---|---|---|---|
| Star Sword | Whetstone | Star Sword mastery | x1.6 damage, gold cutting edge; keeps the sword and returning cut |
| Fireball | Candle | Inferno | pierces, explodes on every hit |
| Boomerang | Duplicator (Covenant Candle unlock) | Gale Rangs | +2 rangs, fly 9 s |
| Super Star | Hourglass | Nova Ring | +3 stars, 1.3x radius, 1.7x spin |
| Thunder | Wing Boots | Tempest | +2 bolts, 1.8x area |
| Battle Axe | Whetstone | Executioner | x2 damage, +1 axe |
| Bob-Bomb | Clover | Cluster Bomb | every blast scatters three more |
| Magic Orb | Big Magnet | Gravity Orb | drags beasts in, lives 6 s |
| Unholy Book | Lucky Coin | Testament | +2 books, wider, 1.5x shove |
| Sky Hammer | Whetstone | Titan Hammer | x1.8 damage, +1, 1.5x knockback |
| Vine Whip | Wing Boots | Thorn Lash | both sides, 1.4x reach, x1.5 damage |
| Ice Shard | Hourglass | Blizzard | +2 shards, slow 3.5 s |

**Element resonance** (BUILT for steel, fire, holy; PLACEHOLDER for frost and shock, which have one weapon each). Two
or more weapons of one element: steel = 12% crits for double damage; fire = hits burn 20% per half second for 2 s;
holy = every 25 kills heals half a heart; frost = every hit slows 1 s; shock = 20% of hits arc to a neighbour for
60%. Active resonances are listed above the weapon slots; the banner announces them when they wake.

PLANNED next tiers: a second evolution step (evolved weapon + a second partner at Lv 3), passive pairs (Candle +
Hourglass = "Lantern": area scales with cooldown spent), hero-specific evolutions of the exclusives, and vault-only
relics that change a rule (e.g. "bombs heal you").

## 7. Village economy  (BUILT)

Safe return, death and title abandonment bank earned acorns, clears and mastery; browser reload does not
bank an unfinished expedition. Carried Woods discoveries require safe return. See
[PROGRESSION_CONTRACT.md](../features/PROGRESSION_CONTRACT.md). Purchased shrine stats are capped at `1 + regions charted` (max 5); Growth needs 1 region,
Revive and Arsenal 2, Amount 3. Smithy / Apothecary sell one-run boosts (the Sand Glass now adds 60 s to every
region's clock, excluding the separate 135-second ritual). Library unlocks shared-pool weapons. Tavern lists runs, deaths, records, historical acorns lost to retired risk, the
deepest tier reached and per-region clears. Notice board = bestiary.

## 8. Debugging and playtesting  (BUILT)

Open the game with `?dbg=1` (`npm run serve`, then `http://127.0.0.1:8765/demo/index.html?dbg=1`). `?headless=1` keeps the game from
starting its own animation loop so a test controls time; `npm test` runs the headless suites in `tests/runtime/`,
`npm run test:browser` the Chrome suites in `tests/browser/` (see `tests/README.md`). `F` = 4x speed, `B` = autopilot (kites, grabs gems, walks to the current region's
waystone after `goAt` seconds of that region). `window.__MS`:

* `start(spawnKey)`, `tick(frames)` (advances headless, auto-picks level-ups, **stops at the choice screen**), `render()`,
  `menu(kind)` (`portal hall shrine shop unlocks records bestiary`), `META`, `REGION_DEFS`, `EVOS`, `reset()`;
* `choose('home')` returns from the choice screen; ordinary keyboard/pointer controls also support Keep Exploring;
  `warp(tx, ty)` moves within the current region; `toStone()` moves to its waystone.
* `title()`, `files()`, `useFile(n)`, `deleteFile(n)`, `fileSummary(n)`, `fileUsed(n)`, `file` (save files);
  `spawnSpot(fly)`, `compAt(x, y)`, `clearWalk(x0, y0, x1, y1)`, `offScreen(x, y)`, `relocate(e)`, `spawnEnemy(type, x, y)`,
  `damageEnemy(e, dmg, kx, ky)`, `markSolidDirty()` (spawning and movement, used by `tests/runtime/meadow.cjs`).

**Historical harness evidence, not current acceptance, 2026-09-09:** world build (gates, beacons, vaults), boss kill -> choice -> both branches,
loss on death after pressing on (nothing banked, tavern counts it), gates opening, region entry starting its clock,
beacons opening the vault and the vault chest, all twelve evolutions firing without errors, fire + steel resonance,
starting a run from a charted region. Balance across a continued run has **not** been human-playtested yet.

## 9. Historical backlog (superseded by MUST_FIXES.md)

These original proposals are retained as history. Woods is now built; expansion is on hold until
the stabilization gates pass. This list does not authorize new systems or regions.

1. Human playtest of region 1: crowd sizes against the corridor and arena widths, whether the 7:00 clock suits a
   region this size, and whether the walk to Kingshill is the right length. The autopilot cannot do this.
2. Region 1 polish and the atmosphere pass (`docs/design/WORLD.md` section 8).
3. Whispering Woods, which is where two regions have to coexist in one world.
4. New bosses in WORLD.md order: Hollow Oak, Marsh Hag, Drowned Bishop, Cinder Wyrm, Hollow King; a frost hero.
5. More gate objectives: `kills` (slay N in the region), `keys` (elite carriers), `survive nightfall 90 s`.
6. Second evolution tier and passive pairs (section 6).
7. Relics in vaults; weekly seed with a tavern leaderboard.

### Star Sword animation upgrades

Pip keeps the Star Sword throughout progression. Each cut aims at the nearest beast within auto-target range (260 px), mirrored so it always falls top to bottom, and goes where the hero faces when nobody is near. Its held blade winds up, sweeps a 132-degree arc out to 20 px (times the sweep scale), and recovers; damage follows the swept blade once per cut, and every hit staggers a non-boss beast out of its attack (section 3). Level 2 adds a silver trail, level 3 widens the cyan sweep, level 4 adds a sequential returning cut, and level 5 adds gold sparks. Whetstone mastery adds a gold edge and the existing damage/area bonus. Combo timing scales with cooldown; Comet Blade and its giant third swing are removed.

### Boss entrances
Every boss spawned through spawnBoss gets a 3.8-second entrance before combat: King Shroomp leaps into a spore stomp, the Hollow Oak rises among roots, Grand Spook materializes from spectral doubles, and Bone Knight raises a blade in salute. Letterbox titles and a camera pan frame the reveal. The simulation, quest clock, attacks and damage pause; multiple bosses introduce themselves in sequence. Pause/map controls remain available. Combat resumes with one second of player invulnerability. Reduced-motion mode removes camera travel, shake and large sprite movements.

Checks: node tests/runtime/boss_intro.cjs and tests/browser/boss.cjs (Playwright).
