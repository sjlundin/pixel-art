# Woodland refinements and optional errands

Built 2026-09-11. This pass enriches the existing Woods; it does not advance the
Root Archive campaign or gate the main quest behind side content.

## The Scattered Toolkit

Talk to Rowan beside the woodcutter lodge in Lanternrest. Recover his rope near
the ranger lodge, whetstone south of the Root Archive, and pruning knife at the
eastern Spore Garden. Active discoveries appear on the field atlas. Each item
has its own native 16x16 sprite and disappears when collected.

Return all three to Rowan for 12 carried acorns. His recovered tools appear beside
the camp. Return home safely to preserve completion; the tools stay recovered on
future expeditions and the reward cannot be farmed by talking again.

## Lanterns on the Water

Examine the offering place on Mirror Spring's southern shore. Light three lanterns
on its walkable banks and return to the offering place for 8 carried acorns and a
full heal. The blessing waits if health is full and can be used once per expedition.
The third lantern stands on the open north bank, across the pond from the offering
place; follow either bank around the water to reach it. Its former southern position
was obscured by the forest canopy.
After a safe return, the spring remembers completion: all three lanterns stay lit,
and the healing service is available on later outings without repeating the quest.

Both errands are optional and leave the guardian, gates, beacons and Fern story
independent. Unfinished discoveries and completion are lost on death. Acorns follow
the game's existing expedition banking rules. No new save file or reset is required;
the completion flags are `woods_tools` and `woods_lanterns`. Acceptance is saved
immediately in `woods_tools_accepted` and `woods_lanterns_accepted`, so retries and
reloads never require picking up the errand again. J opens the quest journal.

## Visual refinement

Mirror Spring has framing elder trees and birches, white flowers, bluebells, moss,
shore details and animated lanterns. The Spore Garden has taller fungal trees,
foxgloves, root arches, fallen wood and floating spores. The archive approach and
camp edges gain small planted beds. Four taller trees add depth without narrowing
the roads. The region has 746 authored props and 18 checked approaches.

The existing Woods kit supplies most of this pass. New sheets are `ww_lost_tools`
(three 16x16 entries) and `ww_spring_lantern` (32x32, one unlit and two lit frames).
The complete pack now has 43 sheets, 134 named entries and 186 frames. Lua sources,
Aseprite documents, sheets, metadata and pack previews were rebuilt together.

## Verification

`tests/runtime/woods_errands.cjs` covers both errands, duplicate reward prevention,
once-per-run healing, collected/illuminated art states, home banking, death/retry
and independence from regional completion. `tests/browser/woods_errands.cjs`
checks real Chrome menus and scenes and verifies restored light after save reload.

The existing Woods, Fern rescue, story progression and map checks pass. Every floor
tile remains connected and all 18 approaches pass runtime collision checks. Sprites
were inspected at 6x; browser screenshots are in `scratch/woods-errands/`. No external
art-director verdict or full player balance playtest is claimed.

Rebuild with the standard Woods build/sync/map/demo commands in
`docs/features/WHISPERING_WOODS.md`. Run browser checks with Playwright on `NODE_PATH`.
