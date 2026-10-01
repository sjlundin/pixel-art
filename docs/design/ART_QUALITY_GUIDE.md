# Art quality guide

Use this guide for new art, world composition, effects and interface work. Read it alongside
[game direction](GAME_DIRECTION.md), the [quality review](QUALITY_REVIEW.md) and
[must fixes](MUST_FIXES.md). [ART_DIRECTION.md](ART_DIRECTION.md) contains the palette and
authoring conventions; its historical small-hero and recolor-only instructions do not describe
the current approved heroes. The current baseline below resolves those ambiguities.

These standards guide subsequent work; proposed improvements are not claims about implementation.
No blanket approval step is added for routine contributions.

## 1. The visual promise

**An inviting botanical realm, expressive adventurers and strange creatures, with combat that
remains readable under pressure.** The garden feels tended, the farm feels worked, and the Woods
feel old and inhabited. Landmarks make the journey memorable. A threatening situation can still
contain charming creatures and warm colors; difficulty does not require a horror treatment.

Lean into distinctive silhouettes, living places, local animation and clear material shapes.
Improve weak scenes through fewer, stronger forms. Add detail only to improve identification,
atmosphere or a player's decision.

## 2. Current production baseline and deliberate exceptions

| Area | Preserve and reuse |
|---|---|
| Playable heroes | Pip, Fern and Violet: 48×48 authored source, `pixelDensity: 2`, 24×24 logical footprint. Keep their current designs. Pip has the refined **plain blue cap**; do not restore its former star emblem. |
| Other actors | Match the production family being edited. The hero upgrade is not a mandate to redraw every NPC, enemy or pickup at density 2. |
| Ground and scenery | Ground remains 16×16. Existing architecture and major vegetation have native sizes beyond 32px. Match neighboring production assets and their material treatment. |
| Palette | Actors retain the fixed palette. Meadow and Woods have established environmental override ramps in `art/99_meadow_polish.lua` and `art/99_whispering_woods.lua`; reuse the appropriate family. |
| UI | The 960×540 menu layer already has readability-oriented UI colors beyond the sprite palette. Reuse shared UI colors and components; do not invent a separate palette for each feature. |
| Atlas | The painterly realm illustration is a deliberate map-art exception. Keep it within the atlas, with legible pixel UI and consistent location/state markers. It is not the rendering target for gameplay sprites. |
| Transparency | Authored actor pixels have hard transparency. Existing shadow/glow colors and runtime alpha, flashes, rotation and landscape blending are rendering treatments. These are not permission to anti-alias new sprite contours. |

Use the same production hero sheet for gameplay, town appearances, rescue encounters and full-body
previews. Small portraits are separate UI assets but must depict the same approved character.
Preserve authored timing: Pip's eight-frame walk and Fern/Violet's four-frame walks are intentional.
Request poses by animation name, not remembered frame numbers.
Physical source dimensions control sheet cropping; logical dimensions control world placement.
See [hero density](../features/HERO_DENSITY.md).

## 3. What the current frames teach

The September 15 browser review provides local reference images:

- [Lanternrest](../../scratch/tests/2026-09-15T13-00-37-900Z-VSQJm9/environment/lanternrest.png):
  subdued ground separates Pip clearly, but repeated outlined oval crowns expose the canopy stamps.
- [Quest offer](../../scratch/tests/2026-09-15T13-00-37-900Z-VSQJm9/quest-dialogue/02-quest-offer.png):
  readable actions coexist with repeated objective text and large administrative headings. The
  speaker and place should contribute more than another copy of the instruction.
- [150-enemy stress frame](../../scratch/tests/2026-09-15T13-00-37-900Z-VSQJm9/pip-refinement/combat-150-refined.png):
  crossing charge warnings, hit flashes and numbers dominate Pip. This is a **synthetic stress
  scene**, not evidence that ordinary spawning produces this exact encounter.
- [World atlas](../../scratch/tests/2026-09-15T13-00-37-900Z-VSQJm9/map-atlas/01-world.png):
  illustration and gameplay use different detail languages. Consistent geography and interface
  framing should connect them; neither needs an indiscriminate style conversion.

These ignored artifacts are local audit evidence. Regenerate equivalent scenes for subsequent changes.

## 4. Characters, materials and color

Preserve Pip's cap/scarf identity, Fern's green hood and journal, and Violet's bent purple hat,
lilac hair and cyan staff. Refine a weak contour or motion without replacing the character.
New enemies must be distinguishable by silhouette and communicate their behavior: a heavy body
for a tank, a directional pose for a charger, a visibly airborne form for a flyer. A recolor
alone is insufficient when a variant requires a different response.

Keep top-left light, crisp contours, readable faces and two or three tones per material. The
current hero outline is one **source** pixel. Compare it in the actual world before changing
outline thickness. Keep ordinary enemy two-frame walks and the shared `poof` death effect.

Color roles support shape and motion:

- Cyan/blue identifies established magic and objective cues.
- Gold/yellow identifies selection, rewards and positive attention.
- Red identifies damage and urgent danger.
- Warm windows and lanterns identify shelter; Woods pink identifies its fungal environment.

Friendly fire can remain orange. Hostile fire also needs the common danger contour or timing cue;
color cannot be the only distinction.

## 5. Rooms, routes and environmental detail

Compose each hand-authored room around a purpose and landmark, with visible approaches and exits.
Use the room/corridor structure in [WORLD.md](WORLD.md), then verify collision and combat;
documented dimensions alone cannot establish crowd movement.

Ground tiles should remain approximately 90–96% flat color, following the existing terrain
families. Put roots, flowers, tools and litter where their presence tells a story: at an old
trunk, workbench, field edge or waterline. Leave movement and interaction approaches legible.

Break forest repetition with grouped crown masses, irregular outer contours, occasional gaps
and distinct tree species. Reduce the number of internal outlines competing with the forest's
outer edge. Adding small bright marks to every crown amplifies the repetition.

Keep regional differences: formal garden planting, orderly farm rows, tangled Woods margins.
Connect these places through recurring stone, timber, lighting and grounded shadows. A garden
building and a farm barn can have different roofs while sharing believable doors, foundations
and material ramps. Architecture should support place identity rather than a generic building kit.

Author collision separately from artwork, then check their agreement. Trees block at trunks;
buildings block at grounded walls and footings. Roofs and crowns may overlap upward, but cannot
hide the only usable approach. A visually open bridge lane must be walkable. Ambient plants
must not acquire collision accidentally. Review tall landmarks from both approach directions.

## 6. Combat and rendering hierarchy

The player must first locate their body and feet, then read immediate danger and available movement
space. A surrounded player must still see the threat boundaries; the visual standard does not
require every position to have an escape. Nearby enemies and projectiles follow; interaction cues, rewards and ambient decoration
must fit around that information.

For new or revised effects:

1. Preserve visible boundaries and timing for every active threat. Do not fix clutter by making
   dangerous attacks invisible or quietly reducing enemy counts.
2. Keep large friendly effects open or sufficiently translucent to see actors and attack cues.
3. Keep discovery sentences away from the player's immediate movement area. Existing weakness
   announcements already occur on discovery; several simultaneous discoveries can still collide.
4. Consolidate overlapping damage feedback where appropriate. More numbers do not guarantee
   more useful feedback.
5. Keep ambient motion local and subordinate. Reduce decorative accents during dense encounters
   if needed; preserve the distinctive wildlife and habitat behavior elsewhere.
6. Check day, night and reduced-motion presentation. Reduced motion must retain attack meaning.

Review movement as well as stills. Do not add bloom, shake or particles as an automatic quality pass.

## 7. Interface direction

Keep a consistent hierarchy for title, body, status, hint and action across dialogue, upgrades,
journal, atlas and results. Reuse the existing menu helpers; when improving shared components,
review all affected screens. The atlas may retain its quieter frame, while colors, selected
states, icons and control wording remain related to the rest of the interface.

Main menu body text should normally use the established 14–16 source-pixel scale on the 960×540
layer. Wrap, shorten or paginate important copy; do not keep shrinking it until it fits. Small
auxiliary labels may be smaller, but essential actions must remain readable at the compact view.

Give a quest offer one title, a characterful line, useful objective/reward information and an
explicit action. Avoid repeating the instruction in the heading, description and dialogue footer.
Use one state vocabulary across world, journal, map and conversation. Distinguish selected,
disabled and completed states through text or symbols as well as color.

## 8. Agent task recipe and acceptance

Before editing, write a short task card:

- **Purpose:** what will the player identify, feel or understand better?
- **Reference:** which current production asset or scene establishes the family?
- **Contract:** source dimensions, density, palette, anchor, collision, animation names/timing.
- **Scope:** exact authored files and the views/states affected.
- **Evidence:** the native view, moving interaction and difficult case to inspect.

Build from authored sources and regenerate outputs. Follow [ADDING_ART.md](../guides/ADDING_ART.md)
and [repository rules](../AGENTS.md); preserve unrelated shared-checkout work.

| Gate | Pass | Fail |
|---|---|---|
| Native read | Identity and key information read at 960×540 output and a compact gameplay view. | The result works only in a magnified asset plate. |
| Silhouette/material | Fits its production family; meaningful forms survive without interior detail. | Detail disguises an unclear contour or unrelated material treatment. |
| Placement | Feet, shadows, doors, collision and sorting agree during actual movement. | Floating bases, hidden interactions or apparent openings that block movement. |
| State | Facing, hurt, interaction, locked/open and other relevant states use correct art/timing. | A correct idle image masks broken animation or hardcoded frame assumptions. |
| Stress | Player location, immediate warnings and available movement space remain readable with relevant combat effects. | Effects or labels dominate the actor and conceal actionable information. |
| UI | Essential text, actions and focus are readable without overlap at normal and compact sizes. | Important text shrinks unpredictably or decoration obscures state. |

Run the relevant checks and browser suites, open the generated report, and inspect its images.
Report suite names, seed, artifact path and limitations. A synthetic stress pass supplements
ordinary play; a catalog or screenshot capture alone does not establish gameplay quality.
