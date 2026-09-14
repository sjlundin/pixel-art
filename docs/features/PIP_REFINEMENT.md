# Pip: higher-density art refinement

The user approved refining one hero at 48 × 48 before expanding the higher-density approach. Pip's Star Scout concept now has a second authored pixel version: a folded blue cap, turned face, weighted stance and eight-frame walk with arm/scarf follow-through.

**Review:** [Pip comparison and live combat](../../demo/pip-review.html). **Assets, scope and build instructions:** [Pip refinement](../../art/prototypes/pip-refinement/README.md).

The review compares the production 24px sprite, the first 48px experiment and refined Pip at equal display sizes. The combat fixture uses the actual game with 30/80/150 initial enemies, normal collision and damage, and three equipped weapons. A private 960 × 540 backing canvas preserves source pixels while the hero keeps the original 24-world-pixel footprint. All modifications to sprite drawing and buffer size live in the review adapter, outside `src/game/`; real save data is isolated by a memory-only storage shim installed before game initialization.

Visual assessment: the revised cap/scarf and face direction establish a stronger identity, but dense attack warnings, effects and floating text can still hide the hero. The encounter therefore supports pausing and switching artwork on the same frame, including stable camera shake. Higher density has not been adopted as the production standard, and effects readability has not been changed.

The builder verifies palette, margins, distinct poses and an exact Aseprite roundtrip. The dedicated browser suite checks simulation preservation during art swaps, 30/80/150 populations, motion, input, storage isolation and responsive layout. See the [session note](../log/2026-09-14-pip-refinement.md) for the validation run and snapshot provenance.
