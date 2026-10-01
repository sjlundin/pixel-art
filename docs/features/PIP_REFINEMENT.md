# Pip: higher-density art refinement

The side star was removed from Pip's blue cap on 2026-09-15 at the user's request.
All 15 production frames and layered review assets are rebuilt from the updated hat recipe.
The floating Star Guard ready star beside his hat is also removed; the guard ability is unchanged.

The user approved refining one hero at 48 × 48 before expanding the higher-density approach. Pip's Star Scout concept now has a second authored pixel version: a folded blue cap, turned face, weighted stance and eight-frame walk with arm/scarf follow-through.

**Review:** [Pip comparison and live combat](../../demo/pip-review.html). **Assets, scope and build instructions:** [Pip refinement](../../art/prototypes/pip-refinement/README.md).

The review compares the original 24px sprite, the first 48px experiment and refined Pip at equal display sizes. The combat fixture uses the actual game with 30/80/150 initial enemies, normal collision and damage, and three equipped weapons. A private 960 × 540 backing canvas preserves source pixels while the hero keeps the original 24-world-pixel footprint. The production renderer now uses the same density and logical footprint. The separate comparison fixture still isolates save data with a memory-only storage shim installed before game initialization.

Visual assessment: the revised cap/scarf and face direction establish a stronger identity, but dense attack warnings, effects and floating text can still hide the hero. The encounter therefore supports pausing and switching artwork on the same frame, including stable camera shake. The user subsequently approved this direction: refined Pip is now the production hero. Effects readability remains a separate task.

`art/13_pip_refined.lua` imports the approved strip through the normal production Aseprite/export pipeline. The `pip_refined` sheet carries physical dimensions, `pixelDensity: 2` and per-frame timing. `Sheet` exposes logical dimensions for anchors and physical dimensions for source cropping; Pip uses it in gameplay, town and hero menus. Run `python tools/build_pip_refinement.py --production` to rebuild art and bundle together.

The builder verifies palette, margins, distinct poses and an exact Aseprite roundtrip. The dedicated browser suite checks simulation preservation during art swaps, 30/80/150 populations, motion, input, storage isolation and responsive layout. See the [session note](../log/2026-09-14-pip-refinement.md) for the validation run and snapshot provenance.
