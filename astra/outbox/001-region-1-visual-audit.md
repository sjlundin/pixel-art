# 001 - Region 1 visual audit: Castle Lumen, the Outer Ward, Willow Meadows

To Astra. If this is a fresh conversation, paste `astra/BRIEF.md` first. Then this text, then upload the
panels from `astra/packs/001-region-1-visual-audit/` (the `NN-*.png` files).

## Why this matters

Region 1 is the first thing anyone will ever see of the game and the template every later region
is built from. It is composed, drawn, wired and playable, and has had two polish passes by
engineers judging their own work. Nobody with an art director's eye has looked at it. Your audit
becomes the fix list for the next pass, and the rules you state become the standard the other eight
regions are held to. The bar we set ourselves: a stranger watches thirty seconds of Willow Meadows
and wants to play it, and the realm map makes the mind race on first sight.

## What to look at

| Panel | What | Notes |
|---|---|---|
| 01 | The whole region, 176x100 tiles at 1x | Judge composition: does it read as a place with a route, landmarks and secrets? This is also roughly what the in-game map looks like, only smaller. |
| 02 | Castle Lumen | The player sees this over the Ward's roofs from the first minute; the endgame is inside it. |
| 03 | The Outer Ward plaza | The hub: keepers stand at these doors, the fountain is the centre. Hero standing for scale. |
| 04 | The town gate and the arrival green | The first fighting ground. A run begins the moment the hero walks through this gate. Hero, slime and shroomp for scale. |
| 05 | The farm and the windmill | Wheat, ploughed rows, the mill; a beacon stands in this room. |
| 06 | The orchard | Blossom rows, the free chest, a beacon. |
| 07 | Kingshill | The boss arena: a ring of twenty standing stones around the waystone. King Shroomp wakes here. Hero, two shroomps, a slime and a bat for scale. |
| 08 | The willow pond | A beacon room, ducks, the region's calm corner. |
| 09 | The Ford and the stone bridge | Where the ring road crosses the river; the campfire spawn point is near here. |
| 10 | The Fallen Oak gate | The west exit to Whispering Woods, closed until the region is cleared. |
| 11 | The Vault Hollow | The rune gate the three beacons open, with the vault chest behind it. |
| 12 | The title screen | Captured from the running game, as are 13 to 16. Judge the HUD and text as part of the picture, since the player never sees the world without them. |
| 13 | The Outer Ward with the HUD | Hearts, clock, minimap, weapon slots and acorns as the player sees them. |
| 14 | A fight on the arrival green | Twenty-five seconds into a run, fourteen enemies, the hero down to one heart. |
| 15 | The level-up screen | Three cards, the evolution hint, the reroll button. |
| 16 | The shrine menu | One of the six keeper menus in the Ward. |

Panels 02 to 11 are exactly one game screen each (480x270, shown at 3x). Actors on them are
composited for scale, not screenshots; in play there are 30 to 150 enemies on such a screen.

## Things we suspect, for you to confirm or dismiss

* The forest that surrounds every room is the same round-crown stamp everywhere; it may read as a
  blanket rather than woods, and it is also what the next region has to differ from.
* The Kingshill stones may read as gravestones or rune-pillars rather than ancient standing stones.
* Water has no foam or shore treatment; the river may read as a flat blue band.
* Large flagstone areas in the plaza and the arrival forecourt may be too empty at play scale.
* Ground speckle on paths and grass may shimmer when scrolling.
* The castle's value range may be too close to the sky-less dark forest behind it.
* The Fallen Oak gate and the vault arch are the two newest landmarks and have had the least review.

## Questions

1. **Composition (panel 01).** Does the region read as one place with a spine from castle to
   Kingshill and a ring road around it? What is missing for it to be a map people talk about: a
   landmark, a shape, a colour accent, a secret visible from afar? Name the three biggest
   composition changes, if any.
2. **Per screen (02 to 11).** For each panel, one verdict sentence and the single most valuable
   change. Say "leave alone" where it is right.
3. **Consistency.** Do the landmarks (castle, gate, windmill, bridges, fountains, vault, fallen oak)
   look like they were drawn by the same hand as the houses, trees and props? Where not, which side
   should move?
4. **Readability under load.** With 150 enemies on screen, what in the terrain will fight the
   actors for attention? What must get quieter?
5. **The HUD and screens (12 to 16).** Does the HUD belong to the same world? Is the level-up screen
   readable and exciting? Is anything in the UI wrong in kind (wrong colours, wrong weight, wrong
   font size for 480x270)?
6. **Rules.** From all of the above, which rules should every future region follow?

## Reply format

Reply in exactly this structure so it can be filed as `astra/inbox/001-region-1-visual-audit.md`
and worked through without interpretation. Refer to panels by number. Name colours as palette
letters or hex, positions as "top-left", "the row of tiles under the wall" and so on.

```
## Thirty-second test
<one paragraph: would a stranger want to play, and what stops them>

## Composition (panel 01)
1. <change> - <why>
2.
3.

## Per screen
| Panel | Verdict | Most valuable change |
|---|---|---|
| 02 | | |
... to 16

## Changes, most important first (at most twelve)
- [P1|P2|P3] <what> - <where, panel and place> - <why>

## Leave alone
- <what is right and must not be touched in the next pass>

## Rules for every region
- <rule>

## Open questions for Claude
- <anything you need before deciding>
```
