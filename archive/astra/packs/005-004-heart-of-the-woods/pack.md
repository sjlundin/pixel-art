# Pack 005 - 004-heart-of-the-woods

Upload the numbered panels to Astra (not `sheet.png`, which is only a thumbnail index for humans).
Panels are nearest-neighbour scaled; the label strip on each shows its number, source and scale.

| # | file | source | scale | size |
|---|---|---|---|---|
| 01 | `01-ranger-lodge-in-game.png` | scratch/heart-woods/01-lodge.png (game frame, captured at 3x, normalised) | 3x | 480x270 px at 1x |
| 02 | `02-captain-encounter.png` | scratch/heart-woods/03-captain.png (game frame, captured at 3x, normalised) | 3x | 480x270 px at 1x |
| 03 | `03-native-sprites-at-6x.png` | scratch/heart-woods-sprites.png | 1x | 1188x816 px at 1x |

Built with: `python tools/astra.py pack 004-heart-of-the-woods "img:scratch/heart-woods/01-lodge.png=Ranger lodge in game" "img:scratch/heart-woods/03-captain.png=Captain encounter" "img:scratch/heart-woods-sprites.png=Native sprites at 6x"`
