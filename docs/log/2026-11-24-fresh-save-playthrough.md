# 2026-11-24 - Fresh-save playthrough, Maple Garden to a banked Lanternrest (field and arena)

The first full run of the story spine since field and arena became the default (the September run was the old blend).
Purpose: a polish list drawn from what the journey actually does. No game code was changed in this session.

## How it was played, and what that does and does not prove

* The built game (commit `fa287d5`) in the app's browser pane at `localhost:8765/demo/index.html?dbg=1&headless=1`, on an
  empty `localStorage` (no file existed). File 1.
* **Every action was a real `keydown`/`keyup` event** (arrows, Enter, Escape, E, Q, R, M, Shift, digits). No warps, no
  invulnerability, no injected progress, kills or upgrades. The clock was advanced with `__MS.tick` because the page ran
  headless.
* **Diagnostic-assisted.** A helper read `__MS` state (positions, collision, enemy and hazard data) and chose the keys:
  path-finding for walking, a kiting rule for crowds, and a dodge rule that walks out of telegraphed attacks or rolls
  through them. It reacts on the frame an attack is announced, which no person does. So this run proves the journey is
  **completable and coherent**; it says little about how hard it is for a human. Helper: `scratch/playthrough/bot.js`
  (the arena and fight rules were added interactively in the page and are not all in that file).
* Two harness nudges, neither affecting play: the result screen's one-second input delay was skipped by setting its
  timer (`__MS.tick` does not advance it), and the canvas transform was reset once after a helper call hit the tool's
  time limit mid-frame.
* Not played: the Ossuary push puzzle and its secret Reliquary (optional; covered by `browser/crypt_rooms`), Alder's
  grimoire in town, anything in the Woods beyond Lanternrest, touch input, `?classic=1`.

## The run

Three expeditions, about 18:45 of expedition clock, 472 kills, 182 acorns earned. Four arena falls, no field death.

| Expedition | What happened |
| --- | --- |
| 1, Pip, 1:34 | Tam's map and guide, Morrel at the farm, three beacons, back to Morrel, Go Home. Reached 1 HP on the third beacon while walking straight through packs; fine once the helper stopped to fight. |
| 2, Pip, 12:34 | Morrel in town, shrine (Might). Violet at Kingshill. **King's ring: fell twice in the summoning** (spinies), won the third attempt in 2:45 (two hits from the King). Kept exploring. **Crypt in one visit, 6:50**: Hall of Shutters fell once then cleared, Ember Lantern, chapel, Bell Hall key, B2 vault, lever, cistern, gallery and Compass, secret spring (healed 4 to 8), **Gravekeeper first try, 70 s, no damage**, **Warden first try, 105 s, 3 of 8 HP left**. Burned the thorn wall, found the Woods gate shut, walked home. |
| 3, Violet, 4:35 | Violet's quest, shrine (Armor, Might 2, Cooldown, Area, Haste, Wisdom). Reached Alder at 1 of 5 HP. **Covenant Candle first try, flame never below 100.** Chest. Walking west, **the King's ring sealed again and she fell in it**. Woods, Lanternrest's six briarlings in 12 s, waystone restored, Go Home. `META.camps.lanternrest = 1`. |

## Findings

Ordered by how much they hurt the journey. "Seen" means on screen in this run; "read" means confirmed in code.

### Flow

1. **The King's ring ambushes later expeditions.** Seen and read (`wakeBosses`, `spawning.js`): the meadow's state is
   `sleep` again each expedition, so walking through Kingshill re-seals the ring with no prompt and no way to decline.
   Kingshill sits on the natural line from town to the south and west. As Violet, on the way to the Woods, this cost a
   fall. If re-fighting the King is meant to be available, it should be asked for, not walked into.
2. **After the crypt the objective sends you to a shut gate.** Seen: leaving the crypt the objective is `BURN THE THORNS
   ON THE FALLEN OAK TRAIL (Q)`. Doing it flips the objective to `TALK TO VIOLET - A FLAME BEFORE THE WOODS`, and the
   Woods gate behind the thorns is closed with nothing on screen saying why. A detour across the whole map for nothing.
3. **The result screen does not say what you won.** Seen twice. After an expedition that rescued Violet, cleared the
   meadow, and won the Ember Lantern and the Warden's Oath, HOME SAFE reads `No carried discoveries`. After the first
   it does not mention Morrel or the tonic. Both show `Book recovery and giving the book to Elwin are separate steps`,
   about content a new player has not met.
4. **The Go Home / Keep Exploring choice arrives two seconds late**, after the King falls, when the player is already
   walking away.

### Words that describe the old game

5. **Shrine blessings promise twice what they give.** Seen and read (`SLICE_SHRINE`): Might says `+8% weapon damage`,
   the modifier went 1.00 to 1.04. The same holds for Armor (`+1 heart`, gives half), Haste, Cooldown, Area, Magnet,
   Wisdom.
6. **Field text still talks about levels and builds.** Seen: `Keep this expedition build`, `Levels and selected powers
   last this expedition`, `LEVEL 1` on results; Violet's quest says `gather upgrades on the way to the southeast rune
   arch`, where the field gives none and the ritual starts from the clean kit.
7. **Jargon before it means anything.** Seen: `BEACON GATE OPEN. RITUAL UNLOCKS THE CHEST.` on the third beacon of the
   first quest; `Gateway and Duplicator pool: unlocked permanently; the gift rank lasts this expedition`.
8. **The Warden has two names.** Seen: his health bar says `BONE KNIGHT`; the room, the objective and the banner say
   the Warden.
9. `OPEN THE CHEST BEHIND THE ARCH`: the chest stands in front of the arch, between the two stones.

### Things drawn over other things

10. **The vault's lever is under the corner map.** Seen: the lever closet is in the room's north-west corner, exactly
    where the crypt's corner map is drawn; the hero and the lever are both hidden while pulling it. (Mine, from
    2026-11-23: the lever's place predates the check, but B2 polish should have caught it.)
11. **A boss's health bar covers the hero at a north door.** Seen in the Gravekeeper's Pit on entry.
12. **A keeper's marker covers the hero's head** when the hero stands just above the keeper (Tam, Violet).
13. **Map buttons wrap their labels**: `Waypoints [E]`, `Set destination [Enter]`, `Read objective / details` break onto
    two lines inside their buttons; the title screen's controls line runs off both edges at this pane's size.
14. Floating arena text (`THE RING OPENS. YOUR ARENA POWER FADES.`, `THE CANDLE POWER FADES`) has no backing and lands on
    top of sprites.

### Balance observations (not changed; difficulty is Sebastian's)

15. **A boss gets tankier the longer you spend in the crypt.** Read and seen: `spawnBoss` scales health by arena minutes.
    The Warden woke with 1302 HP before his pattern multiplier, 28% over base, after 4.6 minutes in the crypt. Exploring,
    solving the Ossuary or hunting secrets is paid for at the boss.
16. **The ring's summoning is deadlier than the King.** The helper fell twice to spinies in the last 20 s of the
    summoning and took two hits from the King in two minutes. Arena levelling is slow: level 5 after 2:45.
17. **The other arenas were easy for a helper that dodges on the announcing frame**: Gravekeeper and candle untouched,
    Lanternrest's camp in 12 s. A person will find them harder; none of these numbers were played by one.
18. **The Sinking Gallery never threatens a hero who keeps walking**, and the chapel is solved in 8 s from two spots.
19. One Warden contact cost 3 HP in his `walk` state, where the rules say a body costs half a heart and an attack a full
    one. Seen once, not traced.
20. Violet at 5 HP with a level-1 fireball is mauled by ordinary field packs on the road to Alder (arrived at 1 HP).

### Small

21. Quest reminder banners repeat after the event they refer to (`QUEST ACCEPTED...` again after beacon 1; `GATEWAY
    KINDLED! OPEN THE CHEST` again after the chest is open). Beacons can be re-lit after the quest, with banners.
22. Morrel uses his offer line (`I came for herbs...`) when the quest is being handed in.
23. The crypt entrance is a single stair tile in a hedge row; nothing marks it as the dungeon the story is pointing at.

## What worked

Tam's map guide is clear and short. The field is calm and readable. The crypt holds together as a dungeon: every lock
had its key, the corner map, Compass and objective line always said where to go, and both floors look like different
places. The drain, the dark vault, the spring and the Gravekeeper all behaved in ordinary play as built. Progress
survived every fall, and the final save holds what the screens said it would.
