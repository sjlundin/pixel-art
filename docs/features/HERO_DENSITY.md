# Playable-character pixel density

> **Retired 2026-10-02.** The heroes are now native 24px at density 1 (`art/15_heroes_24.lua`);
> see ART_DIRECTION.md section 1. The text below records the 48px standard that preceded it.

Pip, Fern and Violet share **48 × 48 source pixels, `pixelDensity: 2`, and a
24 × 24 logical world footprint**. This is the standard for future playable heroes.
Keep the fixed palette, hard transparency and one-source-pixel outline. Author the
additional detail directly at 48px. Preserve each animation's authored frame durations.

## Production artwork

| Hero | Production sheet | Source | Walk |
|---|---|---|---|
| Pip | `pip_refined` | `art/prototypes/pip-refinement/pip-48-v2.png` | 8 frames, 85ms each |
| Fern | `fern_density` | `art/prototypes/character-density/fern-48.png` | 4 frames, 110ms each |
| Violet | `violet_density` | `art/prototypes/character-density/violet-48.png` | 4 frames, 110ms each |

Fern's Wayfinder and Violet's Bent-Hat Witch reuse the existing authored studies.
Their idle/blink lasts 900/150ms, hurt is a non-looping 160ms pose, and talk has two
150ms frames. Fern retains the open journal pose. These animations have not received
Pip's later eight-frame refinement; equal density does not require equal frame counts.

`HEROES` owns sheet selection. Gameplay, town residents, rescue encounters, title
previews and full-body hero menus use it. Existing portrait icons remain separate UI art.
The 960 × 540 backing canvas preserves source detail while world coordinates remain
480 × 270. Collision, movement stats, weapons and saved hero identifiers are unchanged.

## Rebuild

```powershell
python tools/build_character_density.py --production
python tools/build_pip_refinement.py --production
```

The first command regenerates the layered studies, imports Fern and Violet through
`art/14_hero_density.lua`, exports their production sheets and rebuilds the game.
The second rebuilds refined Pip through `art/13_pip_refined.lua`.
Both use `$ASEPRITE` or the repository's default Aseprite installation.

## Verification

Run `npm run check` and `npm run test:browser -- hero_density pip_production`.
The browser suites check source pixels in both facings and white flashes, logical
dimensions, timing, full-source menu crops, town/rescue bindings, combat and keyboard
movement. Inspect the generated report's `hero-density/` screenshots.
The later [combat readability pass](STABILIZATION_UX.md) separates damage feedback, preserves
threat paths and adds named result poses. The density migration itself did not solve that issue.
