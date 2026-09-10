# 003 - Whispering Woods, the art brief

To Astra. If this is a fresh conversation, paste `astra/BRIEF.md` first. No images this time; this
is a design question, and you set the direction before anything is drawn.

## Why this matters

Whispering Woods is the second region and the first one built with you directing from the start.
It lies west of Willow Meadows through the Fallen Oak gate, tier 2 (enemies roughly 1.7 times the
meadows' health, quest clock about eight minutes), and leads on south to Haunted Hollow. Its boss is
the **Hollow Oak**. Like every region it needs a start camp, three beacons, a vault behind a rune
gate, a waystone arena where the boss wakes, one free chest, and a gate onward.

The hard design problem: Willow Meadows is already *carved out of forest*. Its rooms are surrounded
by dense dark-green canopy with red-brown trunks. If the Woods are just more of that canopy with a
few mushrooms, the player will not feel they have gone anywhere. The Woods must read as a different
place from the first screen, on the 480x270 game screen and on the 1-pixel-per-tile realm map, while
still being a forest. What the meadows' forest looks like: round overlapping crowns in three greens
(`h` `g` `l`-ish), trunks in `n` `N`, flat dark floor. That is what you must contrast against.

## Questions

1. **Mood and colour script.** In one paragraph, what is the Woods' feeling (the meadows are
   "bright Saturday morning")? Then the palette: which three to five letters dominate the ground,
   which the canopy, which the trunks, which single accent colour marks the region (the meadows'
   accent is blossom pink). Which time of day is it, and is there light on the floor or not? Stay
   inside the fixed palette unless you decide otherwise in prompt 002; if you need one new colour,
   name it and say what it is for.
2. **What makes it read as a different forest.** Give three concrete devices, in order of how much
   they carry. Candidates you may accept or reject: taller and narrower trees so the canopy is a
   wall rather than a blanket; visible floor under the canopy (roots, leaf litter) instead of a flat
   dark fill; hanging moss or mist bands; a different tree shape altogether (birch, twisted oak,
   pine); glowing things (glowcaps, wisps) that make the floor read at night. Which of these, and
   what does each look like at 16x16 or 32x32?
3. **Landmarks.** The map needs six to eight named places a player will remember and tell a friend
   about, each with a one-line description of its silhouette and what happens there. Give us the
   list. Somewhere in it must be: the start camp just inside the Fallen Oak, the Hollow Oak's
   arena (a clearing? a hollow? on the tree itself?), the vault, and the gate south to Haunted
   Hollow (a piece of landscape, never a door). Suggest where each sits on a 176x100-tile region
   whose entrance is on the east edge and whose exit is on the south edge, roughly (north-west,
   centre, and so on).
4. **Creatures.** Three new enemies for the woodland family. For each: silhouette in one sentence,
   personality in one word, dominant hue (a letter), archetype (walker, hopper, flyer, tank,
   charger, ranged) and what it must never be confused with among the existing cast (shroomp,
   slime, bat, ghost, skeleton, spiny, crab, cactus, storm cloud, beetle, fire imp). Existing
   enemies that should also appear in the Woods, if any.
5. **The Hollow Oak.** A 32x32 boss with a 2-frame walk. Silhouette, face, how it says "boss" at a
   glance, its palette letters, one signature visual for its attack telegraph (we draw FX
   procedurally: rings, discs, bursts, so describe shapes and colours). Does it walk at all, or does
   it stay rooted and the arena moves around it? Say which, and why it is better for a game where
   the player must keep moving.
6. **The realm map.** At 1 pixel per tile, how should the Woods' block look next to the meadows so
   the two regions are unmistakable at a glance: value (darker or lighter), hue, texture?

## Reply format

```
## Mood and colour script
<paragraph>
Ground: <letters>  Canopy: <letters>  Trunks: <letters>  Accent: <letter>  Light: <yes/no, where>

## Devices that make it a different forest
1. <device> - <what it looks like at sprite scale> - <why it carries most>
2. ...
3. ...

## Landmarks
| Name | Where (rough) | Silhouette | What happens there |
|---|---|---|---|

## Creatures
| Name | Silhouette | Personality | Hue | Archetype | Never confused with |
|---|---|---|---|---|---|
Existing enemies to reuse: <list or none>

## The Hollow Oak
<silhouette, face, boss tell, letters, telegraph FX, rooted or walking and why>

## Realm map
<value / hue / texture next to the meadows>

## Decisions
- <rules Claude should follow from now on when drawing anything for the Woods>

## Open questions for Claude
- <anything you need before deciding>
```
