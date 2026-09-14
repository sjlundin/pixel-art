# Arcana asset library

An optional visual library for Meadow Survivors: **18 sheets, 62 frames** in the fixed palette.
The sprites are built and bundled as available artwork. Nothing references them in game rendering,
weapon definitions, menus, dialogue logic, prop registration, collisions or region placement yet.

## Contents

| Source | Sheets | Contract |
|---|---|---|
| `art/61_arcana_fx.lua` | `arc_rune_circle`, `arc_frost_bloom`, `arc_ember_burst`, `arc_leaf_blessing`, `arc_comet`, `arc_crescent`, `arc_spell_glint` | Four frames each; 32px large FX, 16px projectiles/glints. `burst` tags are one-shot at 80ms/frame; `fly` loops at 80ms, rune `idle` at 120ms, glint `idle` at 180ms. |
| `art/99_arcana_world.lua` | `arc_rune_lantern`, `arc_crystal_cluster`, `arc_floating_tome`, `arc_scrying_well`, `arc_mooncap_cluster`, `arc_sealed_scroll` | Two frames at 500ms. 16px props, 32px well. Bottom-centre visual anchor; no collision metadata. |
| `art/82_arcana_ui.lua` | `arc_ui_panel`, `arc_ui_slot`, `arc_ui_spells`, `arc_ui_dialogue`, `arc_ui_markers` | 24px panels/slots; 16px icons/bubbles; 8px markers. Symbols only. |

Panels have `normal`, `selected`, `quiet`; slots have `normal`, `selected`, `locked`.
Both use four-pixel borders; slice at 0/4/20/24 on each axis. Keep the middle free of ornament.
Spell icons have `tome`, `flask`, `wand`, `leaf`, `frost`, `ember`. Dialogue has animated `talk`
(three frames at 220ms), plus static `quest`, `gift`, `ponder`. Markers have `next`, `choice`,
`complete`, `new`. All static states are separate tags, never animations to cycle through.

Magic uses cyan/blue; selection and rewards use yellow; ember/frost/leaves retain their material
colours. Effects have transparent centres where practical and no shadows. Projectiles face right.
The existing shared `poof` is unchanged. The sample dialogue is presentation copy, not a new quest.

## Build and review

`python tools/build_arcana.py` runs the standard Aseprite builder for these three files, merges only
their sprite entries into the main manifest, exports only these sheets and builds
[`export/arcana/index.html`](../../export/arcana/index.html). Set `ASEPRITE` to override the binary.
`--catalog-only` refreshes presentation files from existing exports, without running Aseprite.

The catalog has per-sheet animation tags, play/pause, reduced-motion support and meadow/night
backgrounds. PNG, JSON and editable Aseprite downloads link to the standard production paths.
`overview.png` shows the family; `all-frames-6x.png` shows every frame via `tools/preview.lua`;
`dialogue-study.png` demonstrates an enlarged nine-slice panel and an authored garden vignette.
The vignette is a review composition, not a playable region.

`npm run test:browser -- arcana` checks catalog controls, loading, mobile overflow and export
frame/tag/timing agreement. Review its screenshots as well as the six-times sprite plate.
Delivery verification and report paths are in `docs/log/2026-09-14-arcana-assets.md`.
