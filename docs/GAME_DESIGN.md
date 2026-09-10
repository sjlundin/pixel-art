# Game design – Meadow Survivors 2.0 "The Realm"

The playable demo (`demo/game.js`) is a Vampire Survivors-style auto-battler set in **one big realm** of walled-off
regions, wrapped in Zelda-flavoured quests and an extraction-shooter choice: clear a region, then go home rich or press
on and put the whole run at stake. This document is the plan of record. Every section carries a status tag:

* **BUILT** – in the demo and playtested with the debug harness.
* **PLACEHOLDER** – visible in the demo as a stub that shows the intent (a sealed gate, a fogged box, a locked card).
* **PLANNED** – written down only.

Direction set on 2026-09-09: a huge map unlocked piece by piece through objectives; finishing the main objective lets
the hero leave for the hub (meta progression) or continue at the risk of losing everything gained that run; new
regions favour the heroes unlocked along the way without gating any of them; 3 weapon slots at first, 4 later;
rerolls as progression; upgrade combinations that scale hard for the lucky and the knowledgeable. This version is the
first 10-20% slice; play it, then grow it.

## 1. The loop  (BUILT)

```
Title -> the Outer Ward (hub, inside the world) -> out the town gate -> Willow Meadows -> boss dead -> CHOICE
   CHOICE: GO HOME  -> Home Safe screen -> hub (everything banked)
           PRESS ON -> gates open, all at stake -> next region -> boss dead -> CHOICE again ...
   Death before the first clear -> Game Over, acorns carried home (deaths are expected)
   Walking back in is impossible: the gate shuts behind you. Give up from the pause screen instead.
   Death after pressing on      -> "Fallen. Everything lost." -> hub with nothing banked
```

A run is one walk through the realm. Progress lives in the village (`localStorage`, key `meadow_meta_v2`; 1.0 saves
migrate). The stake of a run (`runStake()`) is acorns picked up + coins + minutes + kills/40 + region bonuses, times
Greed. Going home banks it plus every region clear (charting, hero mastery, shrine caps, hero unlocks). Pressing on
keeps all of it in the air until the hero stands at a **cleared waystone** and presses `E`, which opens the same
choice again. The choice screen states the stake in numbers and asks twice, in red, before letting anyone press on.

What survives a lost run: the bestiary, records (longest run, kills, deepest tier), death and run counts, and the
tavern's new "acorns lost to risk" line. That is deliberate: knowledge stays, loot does not.

## 2. The realm  (BUILT as a first slice; REDESIGNED, see docs/WORLD.md)

**2026-09-10:** region 1 is WIRED AND PLAYABLE. The hub is the Outer Ward at the foot of Castle Lumen, inside the
world rather than on its own screen; walking out of the town gate begins a run and drops the portcullis behind you.
`docs/WORLD.md` section 7 describes exactly what the game does now, and is the document to read first. The four-land
grid described in the rest of this file is GONE from the code; what remains here is the systems design (extraction
choice, slots, rerolls, evolutions, resonance, economy) which is unchanged and still accurate.

**2026-09-09, second pass:** the grid of four recoloured lands below was judged too lazy for the game we want.
The realm is being redesigned map-first as a hand-authored 240x102-tile overworld with nine regions, one visual spine
from the village gate to the Ruined Citadel, gates that are pieces of landscape, campfire spawn points, and every
region visible from day one. The design, the region table, the gate list and the area-by-area build order live in
`docs/WORLD.md`; the picture is `export/realm_map_draft.png`. Until that world is built, the demo runs the slice
described here.

The world is a 10x8 grid of 30x17-tile screens (300x136 tiles). Each region is a 5x4 block of screens laid out by hand
(`REGIONS[key].layout`, roles `S M C F P R D .`), walled off by two rings of trees or rocks. `GATES` punch a 3-wide
passage through the walls and block it with a bramble gate (`gate` sprite). Every region has:

* a **waystone** (`M` screen) that wakes the boss when approached; killing the boss clears the region;
* its own **quest clock** that only ticks while you stand in that region and only until it is cleared; at zero,
  nightfall hits that region (existing enemies buffed, spawns doubled, the boss comes hunting enraged);
* **three beacons** (braziers, `beacon` sprite) spread over its open screens: walk up to light one; all three open
  the region's **vault** (the first `C` screen: a sealed ring of rocks with a `rune_gate`), whose chest gives 10 acorns
  and a treasure roll weighted towards new weapons and evolutions, and is the only place the Duplicator is offered;
* a second, free chest in a rock ring, and its own enemy pool by minutes spent in that region.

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
region is the comfortable, never the only, answer: the Hollow burns (Violet), the Dunes shrug off fire and cut easily
(Fern), the Frozen Crown mixes everything. The weakness table is unchanged from 1.0 (see the bestiary in game).

Drops: heart 1.2%, coin 4%, magnet 0.5%, clock 0.4%, bomb crate 0.6%, acorn 4%, all plus Luck. Bosses drop six red
gems and eight acorns.

**Stagger** (BUILT). A hit from a `melee` weapon (Star Sword, Vine Whip) knocks a beast out of a telegraphed attack:
the spiny's wind-up and roll (it stands stunned for 1.1 s, then winds up again), the storm cloud's bolt telegraph (2.5 s
recharge), any wind-up or rush. A creeping spiny is not attacking and is left alone; thrown and cast weapons never
stagger; bosses shrug it off (`interruptEnemy` in `game.js`).

## 4. Heroes  (BUILT, fourth hero PLACEHOLDER)

Unchanged traits, passives, exclusives and mastery (see the Hall). Heroes unlock in lockstep with regions charted:
Violet after the Meadow, Fern after the Hollow. The Hall of Heroes shows a fourth, locked card: the hero of the Sky
Isles, "arrives with the fifth region". Intent: a frost-leaning hero (the Sky Isles' storm beasts fear frost) so that
the frost and shock resonances stop being placeholders.

## 5. Weapons, slots and rerolls  (BUILT)

Twelve weapons, five levels each, **3 weapon slots**; the shrine's **Arsenal** blessing (120 acorns, needs 2 regions
charted) adds a fourth. The HUD shows empty slots so the cap is visible from the first run. Passives are capped at
**4 kinds** per run (`MAX_PASSIVES`), so the level-up screen shows `WEAPONS 2/3  ITEMS 1/4`.

**Rerolls.** The shrine's **Reroll** blessing (22 acorns per level, max 3, needs 1 region charted) gives that many
rerolls per run. `R` or the button under the cards rerolls the whole set.

Passives (max Lv 3 unless noted): Heart Container, Red Potion (only when hurt), Big Magnet, Lucky Coin, and six new
ones drawn with the shrine's stat glyphs: Whetstone (+12% damage), Candle (+12% area), Hourglass (-8% cooldown),
Duplicator (+1 projectile, max 2), Wing Boots (+8% speed), Clover (more drops). The Duplicator is **vault treasure
only**: it never appears on a level-up card (too strong to stumble on) and the vault chest always offers it, so
lighting the three beacons is the way to +1 projectile and to the Gale Rangs evolution.

## 6. Combinations that scale hard  (BUILT first tier, more PLANNED)

**Evolutions** (BUILT). A Lv 5 weapon plus its partner passive (any level) puts a legendary EVOLVE! card on the next
level-up or chest. Level-up cards spell out the partner ("EVOLVES AT LV 5 WITH WHETSTONE (OWNED!)") and passive cards
list which owned weapons they would evolve, so the knowledge is learnable in play. `EVOS` in `game.js`:

| Weapon | Partner | Evolution | What changes |
|---|---|---|---|
| Star Sword | Whetstone | Star Sword mastery | x1.6 damage, gold cutting edge; keeps the sword and returning cut |
| Fireball | Candle | Inferno | pierces, explodes on every hit |
| Boomerang | Duplicator (vault treasure) | Gale Rangs | +2 rangs, fly 9 s |
| Super Star | Hourglass | Nova Ring | +3 stars, 1.3x radius, 1.7x spin |
| Thunder | Wing Boots | Tempest | +2 bolts, 1.8x area |
| Battle Axe | Whetstone | Executioner | x2 damage, +1 axe |
| Bob-Bomb | Clover | Cluster Bomb | every blast scatters three more |
| Magic Orb | Big Magnet | Gravity Orb | drags beasts in, lives 6 s |
| Holy Book | Lucky Coin | Testament | +2 books, wider, 1.5x shove |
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

Acorns come home only through the portal. A first Meadow clear is worth about 70; a death before that clear still
carries 5 to 10. Shrine caps: every stat is capped at `1 + regions charted` (max 5); Reroll and Growth need 1 region,
Revive and Arsenal 2, Amount 3. Smithy / Apothecary sell one-run boosts (the Sand Glass now adds 60 s to every
region's clock). Library unlocks shared-pool weapons. Tavern lists runs, deaths, records, acorns lost to risk, the
deepest tier reached and per-region clears. Notice board = bestiary.

## 8. Debugging and playtesting  (BUILT)

Open the demo with `?dbg=1`. `F` = 4x speed, `B` = autopilot (kites, grabs gems, walks to the current region's
waystone after `goAt` seconds of that region). `window.__MS`:

* `start(region)`, `tick(frames)` (advances headless, auto-picks level-ups, **stops at the choice screen**), `render()`,
  `menu(kind)` (`portal hall shrine shop unlocks records bestiary`), `META`, `REGIONS`, `EVOS`, `reset()`;
* `choose('home' | 'on')` answers the choice screen; `warp(region)` puts the hero on a region's start screen;
  `toStone(region)` puts the hero just below its waystone.

Verified with the harness on 2026-09-09: world build (gates, beacons, vaults), boss kill -> choice -> both branches,
loss on death after pressing on (nothing banked, tavern counts it), gates opening, region entry starting its clock,
beacons opening the vault and the vault chest, all twelve evolutions firing without errors, fire + steel resonance,
starting a run from a charted region. Balance across a continued run has **not** been human-playtested yet.

## 9. Backlog (PLANNED, in rough order)

1. Human playtest of region 1: crowd sizes against the corridor and arena widths, whether the 7:00 clock suits a
   region this size, and whether the walk to Kingshill is the right length. The autopilot cannot do this.
2. Region 1 polish and the atmosphere pass (`docs/WORLD.md` section 8).
3. Whispering Woods, which is where two regions have to coexist in one world.
4. New bosses in WORLD.md order: Hollow Oak, Marsh Hag, Drowned Bishop, Cinder Wyrm, Hollow King; a frost hero.
5. More gate objectives: `kills` (slay N in the region), `keys` (elite carriers), `survive nightfall 90 s`.
6. Second evolution tier and passive pairs (section 6).
7. Relics in vaults; weekly seed with a tavern leaderboard.

### Star Sword animation upgrades

Pip keeps the Star Sword throughout progression. Each cut aims at the nearest beast within auto-target range (260 px), mirrored so it always falls top to bottom, and goes where the hero faces when nobody is near. Its held blade winds up, sweeps a 132-degree arc out to 20 px (times the sweep scale), and recovers; damage follows the swept blade once per cut, and every hit staggers a non-boss beast out of its attack (section 3). Level 2 adds a silver trail, level 3 widens the cyan sweep, level 4 adds a sequential returning cut, and level 5 adds gold sparks. Whetstone mastery adds a gold edge and the existing damage/area bonus. Combo timing scales with cooldown; Comet Blade and its giant third swing are removed.
