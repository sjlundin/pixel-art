# Hero density experiment

**Production update (2026-09-15):** Fern and Violet now use these authored strips in the game.
Pip uses his subsequent refinement. The historical study notes below describe the original
experiment; the renderer now preserves 48px detail at a 24px world footprint. See
[the production standard](../../../docs/features/HERO_DENSITY.md). Rebuild with
`python tools/build_character_density.py --production`.

Three newly authored **48 × 48** pixel heroes, compared with the existing **24 × 24** sprites. Doubling both axes gives four times the source pixels. The comparison keeps the display footprint equal.

Open the animated preview at `/demo/character-density.html` on the local repository server. It includes idle/blink, walk, hurt and talk studies, left/right facing, pause and a garden comparison toggle. The garden is an exported image, not a running game simulation.

![Equal-display-size comparison](comparison.png)

## Direction

- Pip: Star Scout (A), with a shaped blue star cap, scarf, red tunic and a small sheathed sword. The sheath avoids duplicating the runtime sword swing.
- Fern: Wayfinder (C), with a green hood, poncho, back-mounted bow and open journal.
- Violet: Bent-Hat Witch (A), with a broad bent hat, pale hair, short cape, belt book and cyan crystal staff.

These are initial pixel translations of the concept boards, not exact reproductions. Stronger shape and equipment detail bring the concepts closer; the fixed production palette and tiny frame still require substantial simplification. Fern's walk-with-open-book is a motion study, not a final combat pose. No art direction has been approved by saving these studies.

## Files

Each hero has a `*-48.png` horizontal strip and a `*-48.aseprite` source with cloak, body, head and equipment layers. `layers/` holds the individual transparent strips. `manifest.json` describes the prototype animation sequences and per-frame durations; this is a separate preview format, not the game's manifest.

Nine frames: 0–1 idle/blink (900/150 ms), 2–5 walk (110 ms each), 6 hurt (160 ms), 7–8 talk (150 ms each). Frames have hard transparency and only the existing production palette. The extra resolution is deliberately confined to this experiment, outside the ordinary 32px actor cap, in response to the request for increased density.

Authoring recipes: `tools/build_character_density.py` and `tools/import_character_density.lua`. Run from the repository root:

```powershell
python tools/build_character_density.py
python tools/serve.py 8765
```

The builder writes only this prototype folder. Requires Pillow and the existing Aseprite executable at `C:/dev/aseprite/build/bin/aseprite.exe`. Source pixels are authored directly with integer-coordinate drawing primitives; these are not enlargements of the old sprites or downsampled image-generation outputs.

## Rendering implication

The live game renders the world to a 480 × 270 backing canvas. Drawing a 48px sprite into a 24px rectangle on that canvas would discard the additional density. The garden comparison uses the existing environment export at two display pixels per world pixel, keeping the new 48px sprite at its native size and the old 24px sprite at an integer 2× scale. Both occupy 24 world pixels.

A live-game integration would need a world backing canvas of at least 960 × 540 (with logical world coordinates retained), or an equivalent rendering approach that preserves sprite detail and depth ordering. This experiment changes no runtime rendering, collision, saves, production sprites or menus.

## Checks

- Compared enlarged sprites and inspected desktop/mobile browser screenshots.
- Verified three layered Aseprite sources export pixel-for-pixel to all nine frames of their PNG strips, with matching animation tags.
- Builder checks fixed-palette membership, hard alpha and nonempty frames; checked distinct blink and walk poses.
- Browser checked all six comparison panels, density toggling, mirrored facing, all pose controls and no page errors or mobile horizontal overflow.

The walk cycles are first-pass studies; crowded-combat readability and a renderer change have not been playtested.
