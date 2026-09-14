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

Working model: Sebastian hands out the work and makes the aesthetic calls; Claude builds what is
handed out and judges its own art against the scaled preview and `docs/ART_DIRECTION.md`. `PLAN.md`
keeps the dated session log; add an entry at the end of every session. The `astra/` folder and
`tools/astra.py` are the archived mailbox of a retired ChatGPT art-director experiment (2026-09-10 to
2026-09-14): no prompts, review packs or `astra/DECISIONS.md` entries are needed any more.
