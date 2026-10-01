# Violet's first quest: The Covenant Candle

After Violet's rescue, her first town conversation explains that the southeast
Meadow arch still leaks the magic that brought creatures from Whispering Woods.
Accepting the lead offers Violet's character selection. Gather upgrades on the
journey and meet Grand Wizard Alder at tile (148, 86), outside the existing arch.
His offer entrusts Violet with a Covenant Candle and starts the summoning only
when confirmed. Other heroes receive a reminder to bring Violet.

The Wizard opens the arch so Violet can enter the hollow. Survive **135 active
seconds (2:15 internally; no numerical ritual timer)** inside a **112-pixel radius** centered on the chest at (148, 92).
The summoned ward powers the gateway. It is not a new region or destination.

## Encounter and balance

| Phase | Ring progress | Group every 4.5 seconds | Creatures |
|---|---|---|---|
| First spark | First sixth | 2 | Shroomps, slimes, briarlings |
| Roots answer | Second sixth | 3 | Shroomps, slimes, briarlings |
| Stones answer | Third sixth | 4 | Shroomps, slimes, briarlings |
| Veil thins | Fourth sixth | 5 | Briarlings, bats, shroomps, ghosts |
| Hold the flame | Fifth sixth | 6 | Briarlings, bats, shroomps, ghosts |
| Final summoning | Last sixth | 7 | Ghosts, briarlings, bats, skeletons |

There are 30 scheduled groups while continuously inside, up to **135 creatures**, capped at **36 alive**.
Spawns use reachable offscreen positions. Ordinary wandering crowds are cleared
at the start and ordinary spawns and the Meadow night/boss clock pause during the
ritual. Summons start at 105% base speed. Each phase adds 18% of base enemy health
and 2.5% of base speed; ritual
enemies deal one health point per hit. These values use ritual progress, so travel
time and earlier retries do not silently inflate difficulty. Summons give double
XP to support build growth in the shorter encounter, with normal bonus drops. The player keeps the build they brought and can level up throughout.

The candle has **100 flame**. An actual, unblocked hit costs **28 flame**, independently
of health damage. Invulnerability and guard protect both. Inside the circle, it
recovers **2 flame/second** after six seconds without a hit. Leaving drains
**12.5/second** and pauses ritual progress: eight seconds outside extinguishes a full
candle. Four closely spaced hits also extinguish it; one hit takes about twenty
seconds to recover fully. A dedicated HUD shows flame health and
an explicit return-to-circle warning. The perimeter fills clockwise in cyan from the top;
unfilled gold dots keep the boundary visible. No numeric ritual countdown appears in the
HUD, dialogue, journal or Clocks panel. The candle travels beside Violet.

Scheduled groups still spawn outside the circle; only progress pauses. Ordinary expedition and
regional pressure continue during attempts, although the summoned enemies use local scaling.
The [Clocks panel](STABILIZATION_UX.md) explains this and the post-ritual return to ordinary spawning.
Menus, journal and other pauses freeze the encounter. Extinguishing, death,
returning home or leaving the region ends the attempt and removes its summons.
Speak to Alder to retry at full flame and zero progress. Acceptance survives
death/reload; partial ritual time does not. A completed ward persists immediately,
including when the player has not yet claimed the chest.

## Chest, story and saves

After success, open the existing chest behind the arch. The Duplicator is a
guaranteed gift, including if the passive inventory is full: +1 projectile this
run, plus a permanent unlock for future upgrade offers (max level 2). It is not
automatically equipped on subsequent expeditions. The gift cannot be repeated.
Alder leaves the arch and joins Maple Garden east of the fountain at tile (94, 33).
His farewell explains the move. A READY journal quest, gold minimap pin and atlas
quest target lead to his gift: a permanent grimoire with seven weapon evolution
recipes and C-to-open Codex access. Taking the gift opens the Codex. He remains a
local Waypoints point of interest afterward and can reopen it on later visits.
The Woods route remains open even if the gift has not been collected.

The Root Archive book still grants the Holy Book power and its eighth recipe via
Elwin. Existing book/legacy unlocks remain available. Saves that already claimed
the ritual chest get Alder in town and can claim the gift without replaying it.

New saves earn Woods departure and the Duplicator here. Versionless saves retain
their old vault offers and existing Woods travel access; they may still do the
quest. Existing owned unlocks are preserved. `gatewayVersion` / `gatewayLegacy`
identify migration; `story.gatewayLead`, `gatewayAccepted`, `gatewayPowered`,
`gatewayReward`, `alderGrimoire`, learned `book.formulas`, and `unlocks.amount` persist per save file. The journal and map
track Violet, the Wizard, the active candle and finally the chest.

Alder uses the existing wizard NPC sheet with the floating Arcana tome; the
ritual uses existing Arcana runes plus pixel geometry for the carried candle.
Thunder and Orb remain with their current vendor pending separate weapon quests.

## Verification

`tests/runtime/gateway_ritual.cjs` covers acceptance, candle rules, a full 135-second
simulation, pause, failure, death, reload, reserved reward capacity and save isolation.
`tests/browser/gateway_ritual.cjs` uses real keyboard input for dialogue, character
selection, arch traversal, journal pause and retry, with screenshots for each stage.
The story progression suites also traverse this quest and the town gift before Lanternrest.
The browser suite checks normal/compact ring views, the town minimap, journal/map
link, gift acceptance, recipe paging/access and reload.

Historical September 15 balance smoke test (the old 270-second version): a simple local avoidance bot with a modest level-3 arrival
build (Fireball 2, Super Star 1), no shrine bonuses and no invulnerability completed
2 of 6 seeded attempts (`wick`, `alder`); the others failed at 108–160 seconds.
A level-1 arrival with random upgrades failed all six attempts at 85–152 seconds.
The September 17 shortened encounter uses 11% more frequent groups, 5% extra base
movement speed and double XP. Ground creatures remain through the first half to
allow a build to develop before flying threats. A six-seed level-3 avoidance-bot
smoke test completed one attempt and failed five at 87–132 seconds; this is not a
measured human completion rate. See the September 17 session note for evidence.
