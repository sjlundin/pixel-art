# 2026-10-06 – Crypt seal you can see, a sign to read, one message row

Asked by Sebastian: a locked door on the crypt until the King falls with a sign that hints at it; fix the HUD
texts that overlapped (quest lines, hints, prompts); one clean row, one text at a time; freeze while talking and
reading.

## Built

* **Sealed crypt door.** `crypt_entrance` (art/99_crypt.lua) has a second anim, `sealed`: a plank door with two
  iron bands at the foot of the steps, the King's spores grown over the join as a purple crust with a keyhole,
  a few specks on the stone. `field.js` switches the prop's anim with `kingFallen()` every frame, so it opens the
  moment the King dies. Looked at 8x (scratch/crypt_entrance_x8.png) and in game.
* **The sign.** `tools/regions/meadow.py` puts a `sign` prop and a `crypt_sign` object at tile 120,81 beside the
  stair. `setupField` adds it as a field keeper with `menu: 'note'`, so E opens it like Morrel's note (a menu,
  which update.js already holds the world still for). `signText('crypt')` names the King and points west to the
  stones; after he falls it says the spores crumbled and hints at the lantern and thorns.
* **At the sealed door:** the old repeating banner is gone. The gate carries `sealed` text that shows on the
  message row, and the Enter [E] button only appears for open gates.
* **One message row** (`hud.js` `hudMessage`/`drawMessageRow`): one boxed line (wraps to at most 3) above the
  slots, one source at a time, in order: banner, what you stand at (waystone home, gate), a new objective, the
  town line, a WEAK TO discovery. This replaces four separate draws at four heights (notice box, discoveries,
  prompt line, "not built yet" line). A new objective's 6 seconds only count down while it is on the row.
* **Banners take turns** (`spawning.js` `banner`/`tickBanner`): the newest shows at once, one it cut short
  (shown under 1.6 s) comes back after it, a queued one gives way after 1.6 s, the same words never queue twice.
* Note menus drop the acorn counter and the repeated footer line; their hint reads "ENTER OR ESC: STOP READING".

Talking already froze the game (any keeper menu returns early in `update`); reading the sign uses the same path.

## Verified

* `npm run check`: 39/39 runtime suites, including the new `runtime/crypt_seal` (sealed state and art, row
  text, no Enter button, the stair goes nowhere, sign opens as a note, opens after the King, banner turn-taking,
  objective waits for the row). `runtime/hud_treasure` now allows the arrival banner its turn before the
  objective counts down (12 s instead of 7 s).
* `npm run test:browser`: 35/36. New `browser/crypt_seal` passes with real E/Escape keys and a fillText probe
  showing only one row line; screenshots in `scratch/tests/2026-10-06T09-19-21-018Z-aN6XXj/crypt-seal/` (sealed
  door, bubble over the sign, the note, one banner of two, the open stair) were looked at.
* `browser/pressure_clocks` fails before my code can matter: it clicks game x=448 for the pause button, which
  sits at x=450..474 (`fieldControls`); both values date from `e4598bd`. Not touched; the owner should move the
  click to 455 or so.

## Not done

* Floating world texts (+ACORN, PACK CLEARED, SMALL KEY) still pop over the scene; they were not the complaint.
* Nothing committed: hud.js, update.js, spawning.js, field.js (untracked), meadow.py and the tests also carry
  another session's uncommitted field-and-arena work, so a path-scoped commit cannot separate them.
