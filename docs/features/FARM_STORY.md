# Completion update (2026-09-11)

Superseded on 2026-09-15: completing Lanternrest or rescuing Morrel offers Go Home or Keep Exploring. Players can continue with their current build, walk back into town, or recall home with H. Returning banks Lanternrest as a permanent starting point; continuing does not enable the old all-or-nothing risk mode. See [Expedition return](EXPEDITION_RETURN.md).

# Meadow quests and town companions

The introduction begins with the hero thinking about fetching a map from Tam beside
the south gate. New players must accept his map and farm lead before leaving town.
His quest marker and the HUD lead to the conversation; acceptance opens the atlas
guide before setting off to find Morrel at Windmill Farm. Existing saves retain
their previous travel access. See [the map introduction](MAP_ONBOARDING.md).
Morrel explains the beacons, then tells the player that Violet protected him during
his escape.

Quest 1 is lighting all three meadow beacons. Morrel waits at Windmill Farm.
Once the beacons are lit, talk to him to return to town together. This completes
the outing without a death and grants one free Red Tonic. The apothecary stays
closed, with a note directing the player to Morrel, until Violet is rescued.
Beacon completion persists if the player dies or reloads before returning to him.
There is no required fountain visit or water collection.

Morrel stands beside the fountain in the town square after recruitment. Talk to
him there to hear that somebody needs help at Kingshill. This reveals Violet near
the boss arena. Talk to Violet and accept her request to begin quest 2: defeat the
King. Neither proximity nor the night timer can trigger the meadow boss before
that conversation. Subsequent attempts retain the accepted rescue quest.
Violet stays hidden until quest 1 is complete and Morrel gives his town lead.
Both her town appearance and the meadow boss require the completed first quest,
even when a save contains later rescue or hero unlock flags.

Defeating the King recruits Violet permanently. Morrel leaves the fountain and
returns to his apothecary, reopening it with potions and supplies on display. Return home through the normal
post-boss choice or waystone and find her in the square. Talk directly to Violet
or another unlocked companion to select that hero. The currently played hero has
no duplicate standing in the square. Greta at the dojo points players to their
companions. Established saves retain previously unlocked heroes; a prior meadow clear also
counts as Violet being rescued for reopening the shop.

The Fairy Spring remains optional: lighting the farm beacon enables one full heal
per run. Visiting at full health preserves the heal. Quest progress, recruitment
and hero selection are isolated per save file and survive reloads.

Validation: `node tests/runtime/farm_story.cjs`, `node tests/runtime/meadow.cjs`
and `node tests/browser/farm.cjs` (Playwright on NODE_PATH). The browser check
covers both quest menus, the town square, direct hero selection, save/reload and
save-file isolation. Screenshots are in `scratch/farm-story/`.

## Beyond the meadow: Lanternrest

After recruitment, Violet explains that the creatures came from Whispering Woods,
but the southeast gateway must be stabilized first. Her lead offers Violet's
character selection and sends her to Grand Wizard Alder. Complete the ring-filling
[Covenant Candle ritual](GATEWAY_RITUAL.md), then open the chest to unlock the
Duplicator and Fallen Oak departure. Violet carries the candle; any hero can
take the Woods trail afterward. Existing saves retain their earlier travel access.
This starts a fresh Woods expedition without repeating King Shroomp. Continuing
through the meadow's western gate preserves the existing expedition and build; carried discoveries
still require safe return, without activating the retired all-or-nothing risk mode.

At Lanternrest, examine the overgrown waystone to begin a six-briarling encounter.
Only those six enemies count; ordinary spawns pause during the encounter. Defeat
them and interact again to restore the stone and choose home or further exploration.
The Woods guardian and night clock wait until the camp is restored. Afterwards,
the Hollow Oak is the main objective; the Spore Garden and beacon vault are optional.

Returning safely banks Lanternrest as a permanent starting point. Restoring it
alone grants neither a permanent camp nor a region clear. Pressing on puts this
discovery at risk; death, abandoning the run, or reloading before a safe return
requires reclaiming it. Once banked, the camp stays restored on later expeditions
and remains a return point. Camp choices never open the region's southern gate.
Lanternrest is not an invulnerable hub or a free heal.

Older saves with Violet already selected receive her trail lead automatically.
Previously banked Woods clears receive the Lanternrest starting point. Progress
remains isolated per save file.

Validation: `node tests/runtime/story_progression.cjs` covers the complete chain,
loss/retry, unlock boundaries and veteran saves. `node tests/browser/story.cjs`
checks the built demo, reload persistence and save isolation in Chrome. Screenshots
are in `scratch/story-progression/`. Full player-driven difficulty tuning remains
separate from these progression and visual checks.
