# Art Direction – Meadow Survivors

> **Current production standard:** read [ART_QUALITY_GUIDE.md](ART_QUALITY_GUIDE.md) first.
> It resolves the legacy 16px-hero, recolor-only skin, cap-emblem and uniform animation rules below.
> Playable heroes are native 24px (density 1) redraws of their approved designs, including Pip's plain cap (2026-10-02; the 48px/density-2 sheets are retired). Established
> scenery/UI palette families, large production landmarks and the illustrated atlas are explicit
> exceptions; preserve their scope. The tables below remain detailed palette/pipeline references,
> not permission to revert current artwork. See [the review](QUALITY_REVIEW.md).

The look: a bright, friendly 8/16-bit Nintendo-style overworld under attack. Saturday-morning
cartoon, not gothic horror. Enemies are cute-menacing (grumpy, fanged, googly-eyed), never gory.
Everything must read at a glance while 150 things move on screen. Original characters only:
evoke the Nintendo feel through palette, proportion and charm, never by copying an existing character.

## 1. Canvas and scale

| Thing | Size | Notes |
|---|---|---|
| Playable heroes | 24x24 source, density 1 | Approved designs redrawn natively; same pixel size as enemies and tiles. |
| Enemies, props, large pickups | 16x16 baseline | Preserve approved larger production assets. |
| Small pickups, UI icons, orb | 8x8 | Gems, coins, hearts. |
| Boss, tree, big FX (explosion, level-up) | 32x32 | The only routine exception. |
| Sword arc | 24x24 | One-off; a 16px arc was too cramped. |
| Tall projectiles | 16x24 | Lightning. |
| Whip lash | 32x16 | Wide one-off; HUD icon lives in its own `icon` anim. |
| Title logo | 96x32 | UI only. |
| Landmark architecture | any | Castle pieces, great trees, cathedrals. See below. |

The old universal 16px default / 32px cap is retired. Preserve current production sizes;
use ART_QUALITY_GUIDE.md for approved hero, scenery, landmark and UI exceptions.

**The landmark exception.** Architecture that the world is arranged around may be as large as it
needs to be, because a castle drawn at 32x32 is a cottage. Authorised on 2026-09-09 for landmarks,
characters and bosses that the smaller cap would not do justice. Current landmarks: `castle_keep`
144x128, `castle_spire` 32x112, `castle_gate` 80x96, `castle_tower` 32x80, `castle_bastion` 48x64,
`town_gate` 48x48, `waterfall` 16x64. Rules for them:

* Compose them procedurally from shared functions (masonry course, battlement, roof course, arched
  window, banner), never as a typed grid. A 144x128 keep typed by hand cannot stay consistent with
  a 16x48 wall segment, and the shared functions guarantee it does.
* A landmark is anchored at the bottom-centre of one tile and drawn in the y-sorted pass, so it
  overlaps upward into the screen. That is how a keep behind a wall reads as being behind it.
* Repeating parts (curtain wall) are one tile-wide sprite that tiles horizontally, so a wall can be
  any length.
* Keep the palette and the top-left light. Pale ashlar is `w L E k K`; blue slate roofs are
  `c B b`; gold is `Y o`; lit windows are `Y o` and unlit ones `k K`, never mid-blue, or they read
  as banners.
Sheets are horizontal strips (frame `i` at `x = i * w`), one sprite per sheet.

**Playable-character standard (2026-10-02, replaces 2026-09-15).** Pip, Fern and Violet are
native 24 × 24 sprites at density 1 (`art/15_heroes_24.lua`: `pip_24`, `violet_24`, `fern_24`),
so their pixels match the 16px enemies and tiles. Sebastian retired the 48px/density-2 heroes:
their finer pixels looked pasted in from another game. New playable heroes use 24px, the fixed
palette, hard transparency and a 1px `K` outline, hand-authored (a downscale is only a sketch).
The renderer's density support stays for other uses; the old sheets remain for comparison.
Use the same hero sheet for gameplay, town, rescue encounters and full-body menu previews.
Animation lengths may differ; preserve authored per-frame timing and a non-looping hurt pose.
Pip keeps the refined Star Scout artwork and eight-frame walk. Fern uses the Wayfinder
and Violet the Bent-Hat Witch artwork from the existing density studies, with four-frame walks.
Sources and rebuilding: `docs/features/HERO_DENSITY.md`.

## 2. Palette (fixed)

Endesga-32 based. Every pixel uses one of these letters (defined in `tools/build.lua`). Do not
invent colours; if a sprite truly needs one, use the per-sprite `colors` override and say why in a comment.

```
K 181425 outline / darkest      W ffffff white          w c0cbdc pale grey
k 3a4466 dark slate             E 5a6988 slate          L 8b9bb4 light slate
R e43b44 red     r a22633 dark red      p f6757a pink
O f77622 orange  o feae34 gold          Y fee761 yellow
G 63c74d green   g 3e8948 dark green    h 265c42 forest
c 2ce8f5 cyan    B 0099db blue          b 124e89 navy
P b55088 magenta v 68386c plum          u c98ee6 lilac
N b86f50 brown   n 743f39 dark brown    t e4a672 tan
S f5cba0 skin    s d9a066 skin shadow
D 5e3a4c dusk maroon   Z ff0044 hot pink accent
a 18142566 soft shadow (alpha)   A ffffff80 soft glow (alpha)
.  transparent
```

Established colour roles, keep them consistent:

* Grass ground `G` with `g` marks. Dirt `t` with `s` specks; `s` is also the dirt/grass edge line.
* Historical hero palette: blue cap, red tunic, brown boots. Playable heroes now use their approved
  independent designs; Pip's cap is plain. The old star-emblem requirement is retired.
* XP gems: blue (`c B b`) = 1 xp, green (`G g h`) = 3 xp, red (`p R r`) = 10 xp.
* Danger and boss UI = `R`. Rewards, level-up, selection = `Y`. Magic and the XP bar = `c B b`.
* Bones and ghosts `W`/`w`. Shadows use `a`.

## 3. Drawing rules

1. **Outline.** 1px `K` around the whole silhouette. Inside the shape only outline features that
   need separation (eyes, mouth, belt, a limb crossing the body). Ground tiles have **no** outline;
   props placed on the ground (bush, rock, sign) **do**.
2. **Light from top-left.** Base colour plus one shadow tone on the bottom-right (`P` then `v`,
   `G` then `g`). One or two `W` highlight pixels top-left at most. No gradients, no dithering
   except the deliberate checker fade on FX.
3. **Eyes are the character.** Standard eye is 2x2: top row `K W`, bottom row `K K` (pupil with a
   highlight top-right). Angry = a 1px `K` brow above. Single-pixel red or yellow eyes for creepy
   things (skeleton `R`, bat `Y`).
4. **Proportions: chibi.** Head is 55 to 65% of the sprite height, body short, feet 2px tall at the
   very bottom. Characters stand on row 15 (16px) or row 31 (32px) so feet line up in-game.
5. **View.** 3/4 front view facing **right**. The engine flips for left; never draw a left-facing
   variant. Projectiles also face right; the engine rotates them.
6. **No anti-aliasing, no sub-pixel intent, no transparency** other than `a`/`A` for shadow and glow.
7. **Silhouette first.** Squint test: each enemy must be distinguishable from every other by shape
   alone (round cap, blob, wings, sheet with scallops, skull and ribs, spiked ball).
8. Keep 1px of transparent margin where possible so rotated or flipped frames don't clip.

## 4. Animation conventions

The table records legacy small-sprite conventions. For playable heroes, the production standard
in section 1 overrides frame counts, poses and timings; use named animations, never numeric offsets.

| Anim name | Used by | Frames | Timing |
|---|---|---|---|
| `idle` | hero, pickups | 2 (pose + blink or sparkle) | 900 ms then 150 ms |
| `walk` | hero, enemies, boss | hero 4 (`A B C B`), enemies 2 | 110 ms hero; 120 to 300 ms enemies (slower = heavier) |
| `hurt` | hero | 1 (X eyes) | 300 ms, no loop |
| `fly` | projectiles | 2 to 4 | 60 to 150 ms |
| `swing` `strike` `hit` `poof` `boom` `burst` | one-shot FX | 3 to 4 | 60 to 80 ms, `loop = false` |
| `spin` | coin | 4 (wide, half, edge, half flipped) | 100 ms |
| `flow` | water | 2 | 500 ms |

Two-frame enemy walks are made by **bobbing**: frame 2 = frame 1 shifted 1px with the feet swapped
or squashed (see `shroomp2`, `ghost2` in `art/20_enemies.lua`). Slimes squash and stretch instead.
Flying things bob in code, so keep their frames at the same height. Death is always the shared
`poof`; do not draw death frames.

## 5. Category specs

**Playable hero.** Native 24x24 redraw of the approved design, named `idle` / `walk` / `hurt` / `talk`
animations and original timing. Keep the established logical collision and shadow placement;
the retired recolor-only skin restriction does not apply.

**Enemies.** 16x16, one `walk` anim of 2 frames, 3/4 view facing right, feet on the bottom row
(flyers: keep 4 empty rows below so the shadow offset works). One dominant hue per enemy; never
reuse another enemy's hue-plus-shape pair. Personality via brows and mouth. Archetypes the game
uses: walker (slow, many), hopper, flyer (erratic), tank (slow, dark, 2 damage), charger (rolls
straight at you), ranged (future).

**Bosses.** 32x32, 2-frame `walk`, a crown or oversized feature that says "boss". A boss is a
super-sized head of an existing enemy family or a new family. The health bar is drawn in code.

**Weapons and projectiles.** Face right, 16x16 default. Spinning things (boomerang, axe) are 4
frames built with `rot90`. Melee arcs are cyan and white (`c W`). Fire is `R O Y W`. Magic is
`c B`. Frame 0 should work as a HUD icon, or note which frame does (lightning uses frame 1; the sword uses frame 0).

**Pickups.** 8x8 for gems, coins, hearts; 16x16 for chests and items. Two-frame sparkle. Bright
saturated colour with a `W` glint.

**FX.** Prefer procedural (`disc`, `ring`, `outline` helpers) for circles and bursts; hand-draw only
characterful puffs. FX never have shadows. Impact `W Y`, fire `O Y W R`, smoke `w L`.

**Tiles.** 16x16, seamless, no outlines. Ground is 90% flat colour with sparse 1 to 2px marks so
the field doesn't shimmer when scrolling. Autotile set = centre, 4 edges, 4 outer corners, 4 inner
corners; author only the N edge, NE corner and inner-NE, derive the rest with `rot90`. Props are
transparent-background decals with outlines, drawn in the y-sorted layer. Recolor-based biome
construction is historical pipeline guidance, not the current region quality or expansion policy.

**UI.** Current main-flow panels use the shared slate/gold hierarchy in STABILIZATION_UX.md.
The legacy 24x24 sprite panel is 9-sliced with a 4px border; preserve that geometry where used.

## 6. Do and don't

* Do give every enemy a one-word personality (grumpy, sleepy, giddy) and draw the face to match.
* Do check the 6x preview before finishing; if two frames look identical at 6x, the bob is too subtle.
* Don't use shading bands thinner than 1px or more than 3 tones per material.
* Don't draw text into sprites; the demo renders text with Press Start 2P.
* Don't copy Mario, Zelda or Kirby designs. Mushrooms, ghosts, turtles and stars are fine as
  folklore shapes; specific faces, colour schemes and poses of Nintendo characters are not.

## 7. Historical art waves and proposals (not the active queue)

The following conventions describe their original delivery. Current production designs and
ART_QUALITY_GUIDE.md override them. New art scope waits on MUST_FIXES.md.

Done in wave 2 (see `art/*_wave2.lua`, `art/11_hero_skins.lua`): crab, cactus, storm cloud, beetle,
fire imp; Grand Spook and Bone Knight; whip, ice shard, holy book, hammer; key, clock, bomb crate;
pond edges, bridge, desert and snow recolours, gravestones; digit font, rarity slot frames, title
logo; two hero skins.

Conventions set by wave 2:

* Biome sets are separate sprites (`tiles_desert`, `tiles_snow`) that reuse the meadow anim names,
  so `tileInfo()` can swap sheets without renaming tiles. Desert = `G->t g->s t->N s->n`,
  snow = `G->W g->w` (mud path stays). Pond edges follow the path autotile naming (`pond_n`, `pond_ne`,
  `pond_in_ne`, ...) with grass outside, 1px `t` lip, 1px `c` foam.
* Wide weapons (whip 32x16) put the HUD icon in a dedicated `icon` anim as frame 0.
* Historical hero skins were derived from `10_hero.lua` at build time (`dofile`), changing colours
  and rows 0-5 (hat). This restriction is retired for the approved playable heroes.
* The title logo is the one deliberate exception to "no text in sprites".

Done in wave 3, the village hub (`art/90_village_tiles.lua` .. `93_hub_ui.lua`): the between-runs
hub where the player picks a hero, buys weapons and passives, invests acorns in stats and steps
through the portal to start a run. Conventions set:

* **Buildings** are 32x32, `kind = "building"`, front-on with the door at the bottom centre so an
  NPC can stand in front; row 31 is the base outline that meets the ground tile. Shops share the
  body in `91_village_buildings.lua` (`roof()`, `wall()`, `door`, `window`, `sign()`): new shops
  change roof colour, wall material (`plaster`, `stone`, `wood`) and the 10x5 sign icon, nothing
  else. One roof colour per function: slate = smithy, plum = apothecary, red = tavern,
  blue = library, green = hero hall. Landmarks (shrine, portal, stall, well, windmill) are one-offs.
  Ambient life is a 2-3 frame `idle` (smoke, flicker, pulse, swirl, flag), never more.
* **NPCs** are `kind = "npc"`, hero proportions, `idle` = pose + blink (900/150 ms) and `talk` =
  mouth open / closed (120 ms). Held items (flask, mug, purse, shield) are blitted over the body
  with their own outline instead of redrawing the arm. Serene or sleepy characters invert the
  blink (eyes open briefly). Critters get `idle` + 2-frame `walk` like enemies.
* **Village ground** is `L` cobble with `E` marks; the cobble-to-grass autotile is `street_*`
  with a 1px `E` kerb, mirroring `path_*`. `plaza` (flagstones) and `planks` (interior) are flat
  fills. Low walls and hedges are seamless left-right and outlined top and bottom only.
* **Hub UI**: stat icons are 8x8 with a `K` outline, one hue each. Pips are 6x6 inside an 8x8
  cell (`k` empty, `Y` full, `c` max). `ui_panel_gold` keeps the 4px border of `ui_panel`.
  Originally coins were a separate in-run currency; this is retired and acorns are now the sole currency. Speech bubbles put the
  tail bottom-left and use symbols only (dots, `!`, coin), never text.
* Portraits (`portrait`) are 16x16 busts derived from Pip's; `locked` is the `k` silhouette,
  so `ui_lock` can be drawn over it in code.

Done for 1.0 (`art/94_quest.lua`): `waystone`, the 16x16 quest marker (grey standing stone, cyan rune that
pulses to white, grass tuft base). Props that mark a place on the map get a 2-frame `glow` so they read from afar.

Done for 2.0 "The Realm" (`art/95_realm.lua`): `gate` (bramble wall with a golden lock, tiled 3 wide x 4 deep across
a passage; `open` pulls the vines to the sides), `rune_gate` (the same grid recoloured to stone with cyan runes, seals a
vault), `beacon` (brazier, `unlit` / 2-frame `lit`), `ui_stat2` 8x8 glyphs `reroll` (cyan ring) and `arsenal` (bag).
Conventions: barriers that code removes are drawn as one repeatable 16x16 tile, never as a wide sprite, so any
passage width works; a barrier's `open` frame keeps only what stands at the sides so the ground shows through.
Recolouring a barrier (`recolor`) is the way to get a second material; do not redraw it.

Done for 2.0 region 1 (`art/97_terrain_cliff.lua`, `98_castle.lua`, `99_flora_farm.lua`): the cliff
and canopy autotile sets, Castle Lumen, four trees, the farm tiles, the Kingshill menhir.
Conventions set:

* **Autotile sets** for raised masses use a 16-tile cardinal mask (`t0`..`t15`, N=1 E=2 S=4 W=8,
  a set bit meaning open ground on that side) plus four inner corners (`in_ne`..`in_nw`) and the
  stacked face tiles `ft` `fm` `fb`. Interior variants are `t0b`, `t0c`; without them a wood reads
  as a quilt.
* **Height** reads through a light-to-dark ramp down the south face, never through outlines:
  surface, 1px lip, face body, base shadow. The face body's shadow columns run its full height so
  stacked courses read as one wall, and its horizontal variation repeats every four rows so the
  middle course tiles against itself.
* **Ground tiles stay calm.** A pattern with five values across sixteen pixels reads as a fence.
  Two or three, sparsely broken, reads as stone.
* **Trees** are 32x32, built from `crown()` (an outlined ellipse in three tones, lit top-left) and
  `trunk()`. Species is carried by silhouette alone: round oak, cloud blossom, drooping willow,
  conical pine.

Still wanted:

* Village: interior tiles for a shop screen (counter, shelves with potions and weapons, rug),
  a cat for the tavern bench, a blacksmith `work` anim on a separate anvil, a night palette
  (lit windows on every building, `lamp_post` on), seasonal recolours (snowy village), a mailbox
  and a quest board variant with a `!` paper for new quests.
* Hub UI: a 16x16 icon per shop for tabs (anvil, flask, mug, scroll, gem, portal), a loadout
  slot frame (24x24) with a weapon+passive pairing, stat bar ends, a "run start" button glyph.
* Enemies: ranged variants that actually shoot (storm cloud bolt projectile), a swarm flyer (wasp).
* Bosses: Sand Wyrm for the desert, Yeti for the snow biome (Frozen Crown currently reuses all three crowns).
* Quest: a locked chest variant, a night palette for the four ground sets, a hero-portrait map pin, `gate` variants per
  biome (ice wall, sandstone door), an `open` frame with vines falling (3-frame one-shot).
* Realm placeholders to unseal: Sky Isles tileset (cloud edges, floating platform autotile, wind flowers), Ember Peaks
  tileset (basalt, lava autotile with 2-frame glow, ash grass); a storm hero and a frost-leaning weapon or two.
* Weapons: garlic aura ring, crossbow bolt.
* FX: freeze burst for the clock pickup, whip crack spark as a standalone FX.
* Tiles: desert / snow props for autotile edges (dunes, ice edge), lava biome.
* UI: 5x7 alphabet to match the digits, boss health bar end caps.
