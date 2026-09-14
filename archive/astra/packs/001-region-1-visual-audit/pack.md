# Pack 001 - region-1-visual-audit

Upload the numbered panels to Astra (not `sheet.png`, which is only a thumbnail index for humans).
Panels are nearest-neighbour scaled; the label strip on each shows its number, source and scale.

| # | file | source | scale | size |
|---|---|---|---|---|
| 01 | `01-whole-region.png` | meadow tiles 0,0 size 176x100 | 1x | 2816x1600 px at 1x |
| 02 | `02-castle-lumen.png` | meadow screen, top-left tile 73,4 | 3x | 480x270 px at 1x |
| 03 | `03-outer-ward-plaza.png` | meadow screen, top-left tile 73,23 | 3x | 480x270 px at 1x |
| 04 | `04-town-gate-and-arrival.png` | meadow screen, top-left tile 73,38 | 3x | 480x270 px at 1x |
| 05 | `05-farm-and-windmill.png` | meadow screen, top-left tile 40,58 | 3x | 480x270 px at 1x |
| 06 | `06-orchard.png` | meadow screen, top-left tile 113,50 | 3x | 480x270 px at 1x |
| 07 | `07-kingshill.png` | meadow screen, top-left tile 73,68 | 3x | 480x270 px at 1x |
| 08 | `08-willow-pond.png` | meadow screen, top-left tile 11,72 | 3x | 480x270 px at 1x |
| 09 | `09-ford-and-stone-bridge.png` | meadow screen, top-left tile 139,64 | 3x | 480x270 px at 1x |
| 10 | `10-fallen-oak-gate.png` | meadow screen, top-left tile 0,74 | 3x | 480x270 px at 1x |
| 11 | `11-vault-hollow.png` | meadow screen, top-left tile 133,83 | 3x | 480x270 px at 1x |
| 12 | `12-title-screen.png` | astra/packs/001-region-1-visual-audit/frame-title.png (game frame, captured at 3x, normalised) | 3x | 480x270 px at 1x |
| 13 | `13-outer-ward-with-hud.png` | astra/packs/001-region-1-visual-audit/frame-ward.png (game frame, captured at 3x, normalised) | 3x | 480x270 px at 1x |
| 14 | `14-fight-on-the-arrival-green.png` | astra/packs/001-region-1-visual-audit/frame-combat.png (game frame, captured at 3x, normalised) | 3x | 480x270 px at 1x |
| 15 | `15-level-up-screen.png` | astra/packs/001-region-1-visual-audit/frame-levelup.png (game frame, captured at 3x, normalised) | 3x | 480x270 px at 1x |
| 16 | `16-shrine-menu.png` | astra/packs/001-region-1-visual-audit/frame-menu-shrine.png (game frame, captured at 3x, normalised) | 3x | 480x270 px at 1x |

Actors composited for scale (not a game screenshot): hero at 88,33, hero at 88,50, slime at 85,53, shroomp at 91,54, hero at 88,76, shroomp at 84,72, slime at 93,78, bat at 80,79, shroomp at 96,73

Built with: `python tools/astra.py pack region-1-visual-audit "crop:meadow:0,0,176,100=Whole region" "screen:meadow:73,4=Castle Lumen" "screen:meadow:73,23=Outer Ward plaza" "screen:meadow:73,38=Town gate and arrival" "screen:meadow:40,58=Farm and windmill" screen:meadow:113,50=Orchard screen:meadow:73,68=Kingshill "screen:meadow:11,72=Willow pond" "screen:meadow:139,64=Ford and stone bridge" "screen:meadow:0,74=Fallen oak gate" "screen:meadow:133,83=Vault hollow" "img:astra/packs/001-region-1-visual-audit/frame-title.png=Title screen" "img:astra/packs/001-region-1-visual-audit/frame-ward.png=Outer Ward with HUD" "img:astra/packs/001-region-1-visual-audit/frame-combat.png=Fight on the arrival green" "img:astra/packs/001-region-1-visual-audit/frame-levelup.png=Level-up screen" "img:astra/packs/001-region-1-visual-audit/frame-menu-shrine.png=Shrine menu" --actors hero@88,33;hero@88,50;slime@85,53;shroomp@91,54;hero@88,76;shroomp@84,72;slime@93,78;bat@80,79;shroomp@96,73`
