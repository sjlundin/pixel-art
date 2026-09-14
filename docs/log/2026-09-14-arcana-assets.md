# Arcana assets — 2026-09-14

Built an art-only library of 18 native sprite sheets / 62 frames: seven spell/ambient effects,
six enchanted props, and five menu/dialogue sheets with multiple named states. Sources are
`art/61_arcana_fx.lua`, `art/82_arcana_ui.lua`, `art/99_arcana_world.lua`. Editable Aseprite,
transparent PNG strips and tagged JSON were generated with the standard builder, limited to
these sources. `export/manifest.json` gained 18 entries, bringing its count to 282.

`tools/build_arcana.py` reproduces the exports and `export/arcana/` review catalog. The catalog
provides animation controls, alternate tags, backdrop selection, reduced-motion support,
download links, an overview and a staged dialogue/garden composition. The feature contract is
`docs/features/ARCANA_ASSETS.md`; README and architecture additions describe the new assets/tool.

## Verification

- Baseline `npm test`: 17/17 runtime suites passed, seed `meadow`, report
  `scratch/tests/2026-09-14T10-03-55-033Z-dXGW4G/index.html`.
- Full asset build completed: 18 sheets / 62 frames. Aseprite needed to run outside the sandbox
  to read its palette configuration. The initially stalled process was stopped afterward.
- Inspected `export/arcana/all-frames-6x.png`, `overview.png` and `dialogue-study.png`.
  All sprites use the fixed palette, native sizes and nearest-neighbour enlargement. The sample
  dialogue font was corrected to a bitmap font after its first visual review.
- `npm run check`: bundle parsed; 9 Python + 4 Node tooling checks; 18/18 runtime suites passed,
  seed `meadow`, report `scratch/tests/2026-09-14T10-38-47-116Z-33BFwa/index.html`.
  The extra runtime suite arrived from another session during this task.
- `npm run test:browser -- arcana quest_dialogue weapons environment`: 4/4 passed, seed `meadow`.
  Opened report `scratch/tests/2026-09-14T10-41-13-543Z-WjyNM0/index.html` and inspected all three
  Arcana screenshots (desktop, selected UI states, mobile), `quest-dialogue/02-quest-offer.png`,
  `weapon-review/magic.png`, and `environment/garden-pond.png`.
- Catalog test covers loading/JS errors, real play/pause and selection controls, reduced-motion
  startup, mobile overflow, all 18 sheet frame/tag/duration contracts and every download path.

## Scope and shared checkout

No game source, gameplay rules, balance, quests, collision data, input routing or authored maps were
changed by this task. The new sprites are available for future visual integration; none are placed
in the playable world or substituted into existing menus/spells. The vignette is an art study.
Pre-existing and concurrent map/test/tooling changes were preserved. README and architecture were
patched narrowly; no commits or staging were performed.
