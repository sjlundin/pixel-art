# 2026-11-23 - The Drowned Vaults, finished (phase 3 of CRYPT_DEPTHS.md)

Sebastian asked for polish; B2 of the Sunken Crypt was the roughest thing on the story path. One session, on the
shared checkout, nothing committed (the tree still holds every session's work since 2026-10-02).

## Built

* **B2's look.** Cold cyan lamps instead of torches (landing, cistern, gallery, pit; the Warden's Hall keeps its fire),
  a green-black gloom and a light green grade per room (`cryptGloom`, `crypt_fire.js`), hanging moss on wall faces,
  fallen masonry, drips on puddles. B1 is unchanged.
* **Lightless Vault**: actually dark (gloom 0.94, hero light halved), stay-lit braziers, ghosts announced when they wake.
* **Cistern**: the drain is animated and waits for the hero to stand in the room (`crypt_water.js`).
* **Sinking Gallery**: crumbling slabs, pit falls, slabs that grow back after 5 s (`crypt_pits.js`, new fragment).
* **Forgotten Spring**: drawn (pool, crystals) and working: one full heal an expedition (`crypt_secrets.js`).
* **The Gravekeeper**: drawn and fighting (`crypt_gravekeeper.js`): shovel slam, skull toss, the buried at half health.
* Art: `art/99_crypt_vaults.lua` (lamp, vine, rubble, crystal, spring, skull, gravekeeper); `water_low` added to
  `crypt2_tiles` in `art/99_crypt_depths.lua`. Region: `tools/regions/crypt.py` (lamps, moss, rubble, crystals).

## Verified

* `npm run check`: tooling plus **45/45 runtime suites** (new `runtime/crypt_b2`; `crypt` and `crypt_floors` updated for
  the drain that waits for the hero).
* Browser: `crypt_b2` (new), `crypt_rooms`, `crypt_seal`: 3/3, seed `meadow`,
  `scratch/tests/2026-11-23T13-21-10-540Z-OiU65h/` (the final run). Looked at, in the run before it
  (`...13-18-44-623Z-YA44Uc/`): the B2 rooms, the vault dark and lit, four drain frames, the shake, the fall, the spring
  glowing and still, the Gravekeeper's slam, skulls and summons, and a B1 room and the Warden's Hall for comparison.
  The only change between the two runs is a pale glow on guardians (`render_crypt.js`); its frames were not opened.
* Art looked at 8x beside the Bone Knight and the torch (`scratch/b2_prev.png`).

## Not done, and one thing to know

* **Aseprite is not installed on this machine** (`C:/dev/aseprite` does not exist; a search of C: found none). The new
  sheets were rasterised by running `tools/build.lua` unmodified under LÖVE's LuaJIT with a small stand-in for the
  Aseprite API (kept outside the repository). That stand-in reproduced 24 existing crypt sheets pixel for pixel, so the
  PNGs are what Aseprite would write. Missing until a real build runs: `aseprite/*.aseprite` and `export/*.json` for
  the seven new sheets, and `aseprite/crypt2_tiles.aseprite` is one animation behind its PNG. The eight manifest lines
  were inserted in the build's format. On a machine with Aseprite:
  `aseprite -b --script-param only=99_crypt_vaults.lua,99_crypt_depths.lua --script tools/build.lua`, then
  `sh tools/export.sh`.
* No whole-dungeon playthrough with ordinary controls yet (phase 4). The Gravekeeper's numbers are a first setting and
  have not been played by a person. B2 has no sound beyond beeps.
* Open calls for Sebastian: (1) a fall in the crypt wakes you at the floor's arrival and keeps progress (built), while
  `GAME_DIRECTION.md` still says the crypt resets; (2) dropped slabs growing back is an addition to the plan, to prevent
  a strand; (3) the thrown skulls ignore the mausoleum.
