# 002 - One palette or two: the landscape-versus-actor split

To Astra. If this is a fresh conversation, paste `astra/BRIEF.md` first. Then this text, then upload the
panels from `astra/packs/002-landscape-palette-decision/`.

## Why this matters

Every sprite in the game was drawn in one fixed palette of 32 colours (panel 01). The recent
landscape pass changed that for terrain only: new ground, canopy, house and landmark art was drawn
in a softer, lower-contrast set of about fourteen colours (panel 02), and the *older* terrain sheets
(paths, cobbles, cliffs, water edges, farm, stairs) were copied and recoloured so that their
fixed-palette greens, tans, blues and greys map onto that softer set; the game draws the recoloured
copies. Actors, weapons, pickups, FX and the UI were not recoloured; they stay in the saturated fixed
palette.

The result is what the game shows today: panels 03 and 05. The same two screens with the original,
unramped tiles are panels 04 and 06. Panels 07 to 10 show the hero, two enemies and the first boss
standing on the new ground at 6x.

This is the single decision that touches the most work. Every future region's tiles, every
landmark, and possibly every actor depend on it, and the plan's atmosphere pass (per-region colour
grading, dusk light, glow) is a different piece of engineering depending on your answer. We will not
draw another tile until you decide.

## What to look at

| Panel | What |
|---|---|
| 01 | The fixed palette: letter and hex under each swatch. Actors, UI, FX and pickups use only these. |
| 02 | The landscape set the polish pass introduced for terrain, canopy and landmarks. |
| 03 | Kingshill as the game renders it now: ramped terrain, fixed-palette actors composited for scale. |
| 04 | The same screen with the original fixed-palette tiles, no ramp. |
| 05 | The town gate and arrival green as the game renders it now. |
| 06 | The same screen with the original tiles. |
| 07 to 10 | Hero (idle), Shroomp (walk), Slime (walk), King Shroomp (walk) on the new ground, 6x. |

## Questions

1. **Does the split work?** On panels 03 and 05, do the actors sit *in* the world or *on* it? Is the
   contrast between saturated actors and a quieter ground a strength for a game where the player
   must track 150 things, or does it read as two art styles glued together?
2. **Which ground is right?** Comparing 03 with 04 and 05 with 06: which reads better as a place,
   which reads better under a crowd, and what does each get wrong?
3. **Decide.** Choose one, or propose better:
   * **A. Keep the split as a rule.** "The world is graded, the actors are not." The landscape set
     becomes an official second palette for terrain and landmarks only, with the exact hex values
     you approve. Actors never use it.
   * **B. One palette, the fixed one.** Terrain goes back to the fixed 32 colours; the polish pass
     keeps its shapes (bigger canopy, houses, landmarks) but is re-keyed to those letters.
   * **C. One palette, extended.** Add a small number of landscape ramps (you say which hex values
     and how many) to the fixed palette so both terrain and actors may use them, and re-key both
     sides so the world is one continuous set.
   * **D. Grade at runtime instead.** All art stays in the fixed palette; a per-region colour script
     (a ramp like today's, but designed by you per region and time of day) is applied to terrain
     when the game renders. Actors may or may not be graded per your rule. This makes the landscape
     set a *colour script*, not art, and the atmosphere pass becomes the mechanism.
4. **Hex values.** Whatever you choose, give the exact colours: for A, the approved landscape set;
   for C, the added ramps and which letters they replace or join; for D, the Willow Meadows daytime
   ramp (fixed colour to graded colour, pairs) and whether actors get a lighter version of it.
5. **Rules for actors.** With your decision in place, is there anything actors should change to sit
   in the world (outline colour, shadow alpha, a rim light)? Say exactly what, or "nothing".

## Reply format

```
## Verdicts
1. Split (panels 03, 05) - <one sentence>
2. Ground (03 vs 04, 05 vs 06) - <one sentence>

## Decision
<A, B, C or D, or your own, in one paragraph: what and why>

## Colours
<the exact hex list or pairs the decision needs, with the letter each maps to>

## Changes, most important first
- [P1|P2|P3] <what> - <where> - <why>

## Decisions
- <rules Claude follows from now on when drawing terrain, landmarks and actors>

## Open questions for Claude
- <anything you need before deciding>
```
