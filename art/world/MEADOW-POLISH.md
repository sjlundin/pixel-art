# Meadow assembly art pass

The actual `tools/regions/meadow.py` region and `demo/game.js` renderer have been updated together. `export/meadow-polished/index.html` presents the before/after map and close-ups. The old overview is preserved as `export/meadow-polished/before.png`.

Changes: a stepped wooded headland replaces the empty northern shelf; a 416Ã—176 composite palace connects the keep and cloisters; 64Ã—64 village architecture gives buildings more presence; 48Ã—48 canopy stamps overlap on the forest terrain with deterministic variation; quieter terrain ramps, gardens, crop rows, reeds, lilies, and petals distinguish areas. Paths leave broad grass shoulders and an open Kingshill centre. The market keeper approach has been moved off the town wall. Large-prop culling now uses sprite dimensions to prevent the palace disappearing at the screen edge.

New source: `art/99_meadow_polish.lua`. It uses local colour overrides for the landscape, leaving existing actor palettes unchanged. Larger canopy and architecture stamps are explicit environment exceptions to the original small-sprite convention; collision is still authored separately. House footprints use 3Ã—2 ground tiles, not their full drawn roof area. The new landscape water retains two-frame animation.

`art/world/meadow-polished.aseprite` contains the full 2816Ã—1600 assembly in two editable raster layers (ground; y-sorted props and canopy). It is a generated review document, not an Aseprite tilemap. Tile and prop definitions remain the rebuildable source of truth. Save hand-edited variants separately before rebuilding.

Validation: the region generator verifies terrain reachability; `node tools/check_meadow_runtime.cjs` constructs the actual game world, checks sprite/tag references and 16 objective/keeper approaches using runtime prop collision, then performs a render smoke check with a mock canvas. It is not an interactive playtest. Close-ups are visually inspected through the same tile/prop renderer.

Rebuild order: Aseprite `tools/build.lua`; export the `mw_*` sprites with the ordinary Aseprite sheet exporter; `python tools/regions/meadow.py`; `python tools/export_meadow_polish.py`; Aseprite `art/world/save_meadow_polish.lua`; `python tools/build_demo.py`. Run the runtime check after changes to geometry, anchors, or collisions.


## Opening-area revision — September 10

`art/99_opening_landmarks.lua` adds native-size environmental architecture: 144×112 town gate, 144×160 eight-frame windmill, 80×72 animated fountains, 64×88 pulsing elder waystone, 96×96 trail gate, 144×112 fallen-oak western threshold, 96×112 vault arch, 32×48 ring stones, and separate stone/timber bridge parapets. These are authored pixel grids, exported through Aseprite; they are not enlarged 32×32 images.

The arrival fork now connects the farm and orchard. A paved forecourt, planted commons, small reflecting pool, mill apron, furrowed fields and localized activity clusters add detail. Kingshill's centre has fewer blocking props. The main bridge has five clear travel rows; the orchard footbridge has three. The vault's three-tile barrier opens together while its side footings stay solid. The menu preview fits larger assets to its available space.

The previous assembly for this revision is `export/meadow-polished/before-opening.png`. The comparison page includes arrival, crossings, fallen oak, vault, farm and hill close-ups. Both still and runtime renderers use the same landmark mappings and main-bridge paving selection. The generated Aseprite scene is refreshed from the final assembly.

Verification: terrain reachability and runtime checks pass for all 16 objective/keeper approaches; the test also verifies every bridge lane, the full vault opening, persistent side footings and both exit openings. A runtime render smoke check passes. Visual inspection used assembled crops. Interactive Firefox inspection was unavailable because the computer-use tool stopped for unsupported browser URL policy enforcement; no interactive combat playtest is claimed.


## Live browser follow-up

The in-app browser is now working. `demo/map-review.html` provides eleven landmark shortcuts and collision-respecting one-tile walk controls through the real game renderer. The embedded debug review mode animates scenery without combat or writing saves. The ordinary game remains available separately.

Live inspection found and fixed the windmill yard canopy obscuring the hero, insufficient camera headroom for its sails, a break in paving through the town gate, an undersized village shrine, and the bridge parapets sorting in front of a hero standing on the deck side. The mill yard now has a wider clearing and a connecting farm lane; approach camera framing fades with distance. The shrine is an 80×96 four-frame asset with a recessed animated crystal.

Rechecked the windmill and shrine in the browser after rebuilding. Walked the hero against the stone bridge's north railing: movement stopped and the corrected sort kept the hero visible. Browser console showed no warnings or errors. Runtime reachability, bridge width, and gate-opening checks pass. This is interactive visual/collision verification, not a complete combat balance playtest.
