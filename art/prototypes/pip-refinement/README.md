# Pip — Star Scout refinement

A second, more deliberate translation of Pip's Star Scout concept into **48 × 48** authored pixels. It keeps the same 24-world-pixel display footprint. The first study remains available for comparison; Fern and Violet have not been revised in this pass.

![Original, first study and refined Pip](comparison.png)

## What changed

- A fuller cap with a folded, trailing tip, a smaller gold star and no cyan rim highlight.
- A larger, turned face with swept orange hair, asymmetrical eyes, a shaped cheek and a small smile.
- An offset stance, compact tunic and clearer scarf silhouette. The idle sword sheath was removed; the actual game still draws Pip's attacking sword.
- An eight-frame walk with alternating contact and lifted feet, bent knees, counter-swinging arms, body compression and a delayed scarf tip.
- Breathing/blink, hurt and talking studies, on eight independently editable layers.

![Eight-frame walk study](walk.gif)

This revision is now the approved production Pip design. They are closer in shape and personality to the concept, but the illustration's fine shading and fabric detail have deliberately been simplified. All opaque pixels use the existing production palette. The user approved adopting this 48px revision for Pip on 2026-09-14. It establishes the direction for future hero work; other heroes retain their existing production art.

## Inspect in the real game

Open `/demo/pip-review.html` through the repository server. The page shows the original 24px Pip, the initial 48px study and this revision at equal display sizes, with pose, facing, silhouette and individual walk-frame controls.

The embedded encounter runs an unchanged build of the actual game. It supports 30, 80 or 150 initially spawned enemies, the real collision/AI/weapon code, the existing debug auto-evade behavior, and manual movement. The fixture starts with Star Sword level 4, Fireball level 3 and Super Star level 3, and suppresses further automatic waves so the chosen population is controlled. Ordinary health, enemy damage and collision remain active; enemies can be killed and the player can die. Level-ups use the existing debug tick behavior to select upgrades automatically. This is a readability fixture, not a normal progression or balance benchmark.

Pause and swap artwork to compare the same positions, HP and time. Paused random camera shake is held stable too. The iframe uses private in-memory storage from before the game's initialization, including save migration and last-file selection. It does not touch real localStorage.

Both the production game and this iframe now use a **960 × 540** backing canvas, with a 2× drawing transform and logical world coordinates retained. The replacement sprite reports the original 24 × 24 logical dimensions and draws its 48 × 48 source into that footprint. The game's existing depth sorting, sword ordering, foot anchors and collision functions remain in charge. Production uses the separate `pip_refined` sheet; `garden_pip` remains the original comparison baseline.

At a desktop width of 960px, each new sprite pixel is one display pixel, while environment pixels are two display pixels. The responsive mobile view necessarily scales the whole encounter down; use the desktop view to judge native detail.

## What the fight revealed

The cap, face direction and scarf are clearer cues than the first study's small details. However, in the densest fixture, synchronized enemy warnings, spell effects and floating numbers can cover Pip almost completely. The 150-enemy capture at 0.25 seconds still had 147 enemies present. Pixel density alone does not solve foreground clutter; effects and damage-number placement need a separate design pass if this direction is adopted.

## Source and rebuild

- `art/13_pip_refined.lua`: imports this committed strip and timing into the production pipeline.
- `tools/pip_refinement_art.py`: integer-coordinate pixel drawings and poses.
- `tools/build_pip_refinement.py`: palette/margin/frame validation, strips, comparisons, GIF, Aseprite roundtrip and private game snapshot.
- `tools/import_pip_refinement.lua`: editable layered Aseprite import.
- `demo/pip-review.html`, `.css`, `.js`, `pip-review-combat.js`, `pip-review-memory.js`: comparison UI and isolated real-game adapter.
- `pip-48-v2.png`: horizontal strip, 15 frames.
- `pip-48-v2.aseprite`: eight layers, four animation tags.
- `layers/`: individual transparent strips.
- `manifest.json`: prototype frame durations and logical size; not the production manifest format.

```powershell
python tools/build_pip_refinement.py --production
python tools/serve.py 8765
# Open http://localhost:8765/demo/pip-review.html
```

Art rebuilding needs Pillow and Aseprite (`ASEPRITE` environment variable or the existing default Windows executable). `--preview-only` regenerates the game snapshot using Python alone. During another session's asset rebuild, `--use-built-game` explicitly uses the existing `demo/index.html` instead; `scratch/pip-refinement/preview-source.json` records which source was used. No silent fallback occurs.

Frames 0–3: idle (650/500/650/120ms); 4–11: walk (85ms each); 12: hurt (160ms); 13–14: talk (160/180ms). The GIF format rounds timing to its 10ms units; the HTML preview and Aseprite use the authored durations.

## Verification

The builder checks hard alpha, fixed-palette membership, transparent margins, eight distinct walk frames, animation tags and pixel-exact export of all 15 Aseprite frames. Enlarged art and the walk contact sheet were inspected.

`node tests/browser/pip_refinement.cjs` checks the 30/80/150 populations through three seconds of real simulation, matched-frame swaps, frozen camera shake, logical size, eight walk poses, mirroring, keyboard movement, memory-only saves, desktop/mobile layout and browser errors. Screenshots and counts are in `scratch/pip-refinement/`. Pass `--use-built-game` only to deliberately test against the saved game bundle during concurrent rebuilds.
