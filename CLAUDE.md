# Meadow Survivors – pixel art project

Nintendo-flavoured pixel art pack plus a playable Vampire Survivors–style demo. Art is text grids
in `art/*.lua`, built into `.aseprite` files by Aseprite's Lua API, exported to sheets, bundled into
`demo/index.html`.

Before touching art, read in this order:

1. `docs/ART_DIRECTION.md` – palette letters, drawing rules, animation conventions, category specs, backlog.
2. `docs/ADDING_ART.md` – definition format, grid helpers, build/export/preview commands, how to wire sprites into the game.
3. `README.md` – folder layout and the current contents list (keep it updated).
4. `docs/WORLD.md` before touching the overworld: the realm is designed map-first in `tools/realm_map.py`; build it area by area to finished quality, never as a procedural grid.

Non-negotiables: 16x16 default, 32x32 hard cap; fixed palette (`tools/build.lua`); 1px `K` outline
on characters, none on ground tiles; face right, engine flips; enemies have exactly one 2-frame
`walk`; death is the shared `poof`; original designs only, no Nintendo character copies.

Aseprite lives at `C:/dev/aseprite/build/bin/aseprite.exe`; always run it with `-b`. Always look at
a scaled preview (`tools/preview.lua`) before calling a sprite done.

Working model: `PLAN.md` is the master plan and is updated at the end of every session. Aesthetics
belong to Astra (a ChatGPT art director who sees only images); Claude plans, codes and writes every
prompt for Astra through the `astra/` mailbox (`astra/README.md` has the protocol, `tools/astra.py`
the tooling). Outsource visual judgement to Astra with a review pack instead of deciding looks
yourself; record what Astra decides in `astra/DECISIONS.md` before applying it.
