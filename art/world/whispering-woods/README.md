# Whispering Woods — production art pack 01

**September 11 integration update:** a separate 176×100 playable Woods region now uses this pack.
The Fallen Oak travel link, three beacons, vault and Hollow Oak encounter are wired into the demo.
See `docs/WHISPERING_WOODS.md` in the repository and `demo/woods-review.html` for current runtime
status. The 80×60 art study and delivery notes below describe the original asset-pack milestone.

The next zone is **Whispering Woods**, the western tier-two journey through Willow Meadows’ Fallen Oak. Its onward route runs south through the Lych Gate into Haunted Hollow. This follows the castle-first geography in `docs/WORLD.md` and the forest art motifs in the Lumenwild painting: an immense hollow oak, pink glowcaps, dark teal crowns, water, timber shelters and warm lanterns.

**39 sheets · 127 named entries · 176 frames.** The count includes construction pieces, 16 path connectivity masks, 16 animated shore masks, four shore corners, foliage variants and object states. It does not mean 127 unrelated objects.

## Open the delivery

The output directory is `art/world/whispering-woods/` in the repository. All links below are relative to that directory (and work in the downloaded pack).

- `index.html`: offline animated catalog with search, family filters and motion control.
- `whispering-woods-pack.zip`: portable exported pack plus Lua/Python authoring sources.
- `manifest.json`: exact names, dimensions, tags, durations, origins and file links.
- `sprites/`: 127 untrimmed transparent PNG strips, one per named entry.
- `sheets/`: 39 full horizontal sheets and their Aseprite JSON files.
- `aseprite/`: 39 editable sprite documents with verified frame-tag ranges.
- `whispering-woods.aseprite`: 1280×960 assembled review document with ground, object and hero-reference layers.
- `zone-scene.png`: 80×60-tile review composition; `hollow-oak.png`, `arrival-camp.png`, `root-vault.png`, `lych-gate.png` and `spore-garden.png` are 480×270 views enlarged exactly 2×.
- `contact-landmarks.png`, `contact-objects.png`, `contact-terrain.png`: first-frame library boards.
- `review/animation-1.png` through `animation-6.png`: every animated cel at exactly 6×.
- `scene-layout.json`: editable art-layout sketch and placements. It is not a runtime region JSON.
- `validation.json`: build and assembly checks.

## Color and silhouette

The Woods are a sheltered blue-green afternoon, with daylight still reaching the clearing floor. They should feel enchanted and inviting before they feel dangerous. The dominant region accent is pink fungus; amber points mean human shelter, and cyan remains the objective/magic cue.

Three devices separate them from Willow Meadows: taller oak trunks with long hanging moss, continuous scalloped teal canopy with visible root buttresses at the edges, and clusters of pink fungi concentrated around old wood. Silver birches and hollow snags interrupt the oak silhouette. Floors stay restrained around combat space; detail gathers at clearings’ edges.

The `C` table in `99_whispering_woods.lua` explicitly defines the local environmental overrides. This extends the existing meadow landscape practice: teal foliage and water, subdued moss floors, weathered timber and green-grey stone. Original palette colors remain on all enemies, critters, the boss and woodcutter. Native integer pixels, top-left lighting, crisp silhouettes and the project’s existing shadow alpha are retained. The large oak, canopy stamps, spring and buildings use the existing environment/landmark size exception.

The old map painting remains a mood and landmark reference. Its normalized region coordinates are not the current castle-first geography and must not become collision coordinates.

## Landmark plan

| Place | Position in a future 176×100 Woods region | Visual / purpose |
|---|---|---|
| Lanternrest | East, inside the Fallen Oak arrival | Lit lodge, tent, stacked logs, woodcutter and tools; recognizable start camp. |
| Mosswater Crossing | East-centre | Wide timber bridge with separate repeatable rail pieces; connects two loops. |
| The Hollow Oak | Centre-west | 192×192 rooted tree with a lit hollow, lanterns and pink fungi; open arena on its southern side. |
| The Root Archive | Northwest | 96×96 root-and-stone arch, repeatable closed/open root barrier, chest; three-beacon vault. |
| Mirror Spring | Northeast | Leaf-carved 64×80 fountain above a blue pool; one beacon court. |
| Spore Garden | Southwest | Fungi, an offering table and broken columns; optional story detour and free chest. |
| The Lych Gate | South | A slate roof held between old trunks; threshold to Haunted Hollow. |

The delivered 80×60 composition compresses these landmarks to review art relationships. It is not the planned 176×100 playable map. The floor sketch connects the east arrival to all six landmark approaches and three beacons. Main route shoulders are nine tiles wide, with three-tile dirt centers; those dirt centers are visual paths, not the intended full collision corridor. The illustrated bridge is seven tiles deep including its edge area. Runtime prop footprints and gate states still need a gameplay pass.

## Contents

| Family | Assets |
|---|---|
| Ground and water | Eight floor materials, sixteen connecting paths, sixteen two-frame shore masks, four transparent diagonal corners. |
| Construction | Timber deck and moss deck, north/south rail aliases, post, stair, three stone courses, horizontal/vertical roots, rope fence, root-barrier states. |
| Forest | Four 32×32 tree species/forms, four 48×48 canopy variants, three 80×112 tall oak variants. |
| Landmarks | Hollow Oak, woodcutter lodge, Root Archive, Lych Gate, Mirror Spring. |
| Interactables | Unlit/lit beacon, pulsing waystone, closed/open root chest. |
| Camp and ruins | Log stack, sawhorse, axe block, supply cart, tent, trail sign, hanging lantern, fallen log, root arch, ruin column, offering table, rope coil. |
| Understory | Sixteen botanical/ground props and four animated pink glowcap groups. |
| Ambient life | Squirrel, owl, hedgehog; fireflies, spores, leaf drift and water glints. |
| Characters | Woodcutter guide with idle/talk, Briarling, Acorn Hopper, Lantern Moth, crowned Hollow Oak boss avatar. |

## Placement and animation contract

IDs follow `sheet__tag`, for example `ww_glowcaps__cluster` or `ww_root_chest__open`. Sprite strips start at frame zero locally. `frame_from` and `frame_to` are inclusive indices in the complete sheet. Every frame is untrimmed; advance by `duration_ms`. The supplied Aseprite JSON ranges and durations are validated against the Lua definitions.

Ground, shore, construction and barrier tiles use top-left origins. Props and actors use bottom-centre origins: draw at `(anchor_x - w/2, anchor_y - h)`. Canopy is an overhead/environment layer, not a canopy-sized collision box. The review compositor places rail pieces through a prop-style helper purely for arrangement; the exported construction origin remains top-left.

`path_00`–`path_15`: N=1, E=2, S=4, W=8; a bit means a **connecting path neighbor**. `shore_00`–`shore_15`: the same bits mean **adjacent land**, and the tile is placed on water. `shore_00` is open water. `inner_nw/ne/sw/se` overlay water at a diagonal land contact where cardinal shores do not cover it. Ground/path masks are deliberately simple cardinal construction geometry, not a complete terrain-height solver.

`deck` repeats both axes. `rail_n` and `rail_s` deliberately share the same horizontal railing pixels; placement relative to the bridge supplies the distinction. `stone_cap`, `stone_face`, `stone_base` stack from top to bottom. Use the root-barrier tile across a passage of any width; the vault arch supplies the side architecture. Open/closed art does not change collisions on its own.

Author collision independently: small trunk footprints for trees, lower footings for the arch and gate, ground footprints for buildings and equipment, and explicit water/forest terrain blocking. Flowers, fungi, spores and decorative critters normally remain non-solid. Preserve full approach widths and keep canopy away from the hero’s approach to objectives.

The Hollow Oak scenery is distinct from `ww_hollow_oak_boss`, a 32×32 mobile boss avatar. Proposed enemy roles: Briarling = grumpy leaf walker; Acorn Hopper = eager hopper; Lantern Moth = curious flyer. The moth uses `walk` to match the existing enemy loader and leaves four clear rows beneath its body. These are animation assets only; no AI, attacks, stats or encounter logic are included. The review scene contains no enemy encounter.

## Rebuild and verification

From the repository with Python/Pillow and the existing Aseprite installation:

```powershell
python art/world/build_woods.py
```

In this workstation’s bundled environment:

```powershell
& 'C:/Users/Sebastian.Johansson/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe' art/world/build_woods.py
```

The script borrows the real `tools/build.lua` parser/palette/tag builder, restricts it to `99_whispering_woods.lua`, and writes into this pack. It resets tag endpoints after all frames are present because this Aseprite version extends prior tags while appending frames. Use this exporter to reproduce the verified pack. The standard project-wide build has not been modified. Downloaded Aseprite/PNG/JSON files are portable; the authoring scripts retain the project’s `C:/dev/pixel-art` and Aseprite installation paths and require adjustment on a different checkout.

Checks validate all dimensions, frame counts, exact tag ranges, durations, nonempty frames and changed animated cels. The nine art-layout approaches pass a floor flood-fill. The Aseprite scene round-trip matches the compositor within one RGB level from shadow alpha rounding. Contact boards and scene crops were visually reviewed and canopy silhouettes refined. The live browser catalog was checked for filtering and animation controls.

This delivery does not modify the current meadow, connect its western exit, change saves or banked progression, or implement the Woods as a playable region. Next implementation work is the full authored region, measured arena/prop collision, two-region travel, then encounters and combat playtesting. Generated pack files and the scene are replaced on rebuild; save hand-edited Aseprite variants under a separate name.
