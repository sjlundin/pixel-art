# Pack 002 - landscape-palette-decision

Upload the numbered panels to Astra (not `sheet.png`, which is only a thumbnail index for humans).
Panels are nearest-neighbour scaled; the label strip on each shows its number, source and scale.

| # | file | source | scale | size |
|---|---|---|---|---|
| 01 | `01-fixed-palette-actors-ui-fx-pickups.png` | palette fixed | 1x | 512x376 px at 1x |
| 02 | `02-landscape-set-terrain-canopy-landmarks.png` | palette landscape | 1x | 512x188 px at 1x |
| 03 | `03-kingshill-as-the-game-shows-it.png` | meadow screen, top-left tile 73,68 | 3x | 480x270 px at 1x |
| 04 | `04-kingshill-with-the-original-fixed-palette-tiles.png` | meadow screen, top-left tile 73,68 (original fixed-palette tiles, ungraded) | 3x | 480x270 px at 1x |
| 05 | `05-town-gate-as-the-game-shows-it.png` | meadow screen, top-left tile 73,38 | 3x | 480x270 px at 1x |
| 06 | `06-town-gate-with-the-original-fixed-palette-tiles.png` | meadow screen, top-left tile 73,38 (original fixed-palette tiles, ungraded) | 3x | 480x270 px at 1x |
| 07 | `07-hero-on-the-graded-ground.png` | sprite hero, anim idle, 2 frames at 16x16 | 6x | 38x20 px at 1x |
| 08 | `08-shroomp.png` | sprite shroomp, anim walk, 2 frames at 16x16 | 6x | 38x20 px at 1x |
| 09 | `09-slime.png` | sprite slime, anim walk, 2 frames at 16x16 | 6x | 38x20 px at 1x |
| 10 | `10-king-shroomp.png` | sprite king_shroomp, anim walk, 2 frames at 32x32 | 6x | 70x36 px at 1x |

Actors composited for scale (not a game screenshot): hero at 88,76, shroomp at 84,72, slime at 93,78, bat at 80,79, shroomp at 96,73, hero at 88,50, slime at 85,53, shroomp at 91,54

Built with: `python tools/astra.py pack landscape-palette-decision "palette:fixed=Fixed palette (actors, UI, FX, pickups)" "palette:landscape=Landscape set (terrain, canopy, landmarks)" "screen:meadow:73,68=Kingshill as the game shows it" "oscreen:meadow:73,68=Kingshill with the original fixed-palette tiles" "screen:meadow:73,38=Town gate as the game shows it" "oscreen:meadow:73,38=Town gate with the original fixed-palette tiles" "sprite:hero:idle=Hero on the graded ground" sprite:shroomp:walk=Shroomp sprite:slime:walk=Slime "sprite:king_shroomp:walk=King Shroomp" --bg landscape --actors hero@88,76;shroomp@84,72;slime@93,78;bat@80,79;shroomp@96,73;hero@88,50;slime@85,53;shroomp@91,54`
