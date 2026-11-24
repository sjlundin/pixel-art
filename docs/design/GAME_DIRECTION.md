# Game direction — Meadow Survivors

Status: direction for new work, established by the September 15, 2026 review. This is a working
contract for agents, not a claim that every quality target is already met. Read
[the review](QUALITY_REVIEW.md), [art quality guide](ART_QUALITY_GUIDE.md) and
[must-fix queue](MUST_FIXES.md) alongside it. The user's current task takes precedence.

**Updated October 6, 2026: field and arena.** Sebastian's October 2 playtest found that the blended
game worked against itself. Travel felt mindless, searching under swarm pressure was frustrating,
quest outcomes swung on upgrade luck, and every return felt like starting over. The fix,
playtested twice and adopted, alternates the two halves instead of blending them. The rules are in
[FIELD_SLICE.md](../features/FIELD_SLICE.md). `?classic=1` still plays the old blend. Where this
document and the classic sections below disagree, field and arena wins.

## 1. The player promise

**Explore a calm, inhabited realm at your own pace and open it with the tools you earn; prove
yourself in contained arenas with a build grown inside them; help its people; return home with a
reason to set out again.**

The strongest identity is an authored adventure (the field) punctuated by survivors combat (the
arenas). The farm, garden, companions, ritual, camp and ancient tree should be things players
remember and talk about. More weapons, regions and stat ranks only help when they strengthen that
journey.

### Field and arena, the two modes

| | Field (overworld regions) | Arena (dungeons, boss rings, the Covenant Candle, defence fights) |
| --- | --- | --- |
| Purpose | Exploring, finding, unlocking; Zelda pace | Survivors pressure, build-making, boss patterns |
| Enemies | Hand-placed packs that guard places, leash home and stay down for the expedition | Summoned through sigils, in waves the arena owns |
| Growth | Acorns, keys, tools, story; **no XP, no levels** | Levels from the arena's own gems, starting from the **clean kit** |
| A fall | An ordinary death | Costs that attempt only; the field build comes back |
| Gates | Tools and story (the Ember Lantern burns brambles) | Opens when its story prerequisite is met |

Design rules that follow from it:

- **Tools open the world.** Dungeon prizes are tools or techniques that change movement or open
  places, such as the Ember Lantern or the Warden's Oath. They are not stat bumps, and they are
  shared by every hero so nobody repeats a dungeon per hero.
- **Arenas cannot be pre-levelled.** Every arena starts from `G.kit` (hero, mastery, shrine stats,
  departure boosts) and never from what the field carried in.
- **Bosses are patterns.** Every big attack is telegraphed and meant to be rolled through; a hit
  costs a full heart. A new boss names its tells, its phases and the roll answer.
- **The field is never a timer.** Do not add clocks, waves or escalating spawns to field regions;
  pressure belongs in arenas.

Hard difficulty remains deliberate. Improve the information and the decisions before changing the
numbers. A death should teach a positioning mistake, a threat pattern or a preparation choice.
Hidden rules, lost upgrade rewards and unreadable effects do not count as difficulty.

## 2. Four pillars and the decisions they require

| Pillar | Do more of this | Reject this |
| --- | --- | --- |
| Places worth knowing | A landmark introduces a local problem; solving it changes the place or its inhabitants. Example: rescuing Morrel restores a useful presence in town. | A larger field of repeated props with three interchangeable collection markers. |
| Readable survival | Movement, attack timing, terrain and build choices explain success. Show the next dangerous action before it lands. | Stacking more overlapping warnings or invisible scaling to manufacture difficulty. |
| Builds that change play | A weapon teaches a movement pattern: sword positioning, boomerang return steering, orbit spacing. Upgrades reinforce or transform that pattern. | More nearly identical damage dealers, or unlocks that dilute useful offers without a compensating choice. |
| A home that remembers | Rescues, restored places, discoveries and purchases have visible, reliable consequences. | Progress that looks permanent until a death or reload unexpectedly removes it. |

Every feature brief must name one primary pillar and the player behavior it improves. “Adds content”
and “looks more polished” are insufficient purposes.

## 3. Current playable journey

The production registry contains **Willow Meadows and Whispering Woods**. Haunted Hollow and
Reedmarsh are future destinations. The wider realm in WORLD.md remains a world plan, not a list of
playable regions. Never implement from the retired four-region grid in GAME_DESIGN.md.

Fresh-save story spine:

1. Start in **Maple Garden**, the inhabited hub in the Outer Ward beneath Castle Lumen.
2. Meet Tam at the south gate; accept the map and the Windmill Farm lead. Learn the map through its
   existing guide. Departure requires accepting this introduction.
3. Find Morrel; accept the beacon objective, light the three beacons and speak to him again.
4. Return to town and speak to Morrel by the fountain for the Kingshill lead. Find Violet at
   Kingshill, accept her encounter and defeat King Shroomp in his stone ring (an arena).
5. With the King fallen, the **Sunken Crypt** stair opens. Its armory holds the **Ember Lantern**
   (Q); its Warden leaves the **Warden's Oath** (the roll riposte).
6. Speak to Violet in town, select her, and meet Grand Wizard Alder at the southeast arch. Complete
   the **Covenant Candle ritual** (135 active seconds, an arena), then claim the Duplicator
   chest. Alder joins Maple Garden and gifts seven special weapon recipes there; the western
   Woods lead opens with the chest.
7. Burn the thorn wall across the Fallen Oak trail with the lantern (it stays open for good);
   restore Lanternrest and return safely to secure that starting point.
8. Explore the Woods (field, with arena defence fights): the Ranger Journal at the lodge, the Root
   Archive/book, local errands and the Hollow Oak ring.
   Follow each objective's own prerequisites; do not turn every available side quest into a new gate.

The current Violet-only ritual is an explicit story exception to the general freedom to choose a
hero. Preserve that implemented exception; it does not authorize adding hero locks to every region.
Old saves retain the access their migrations grant. Do not force returning players through new
onboarding or take away existing unlocks to make their state resemble a fresh file.

### Expedition contract

- Leaving town begins the expedition and consumes queued one-run boosts once.
- Region travel retains the expedition and build. Map previews do not enter regions or consume time.
- Completing supported major objectives offers **Go Home** or **Keep Exploring**. Keeping the build
  does not enable the retired all-or-nothing risk mode.
- Walking into town banks and ends the expedition. H asks Recall home? first; answering yes flies
  the hero out at once and nothing interrupts it. Planning screens pause combat. Returning starts a
  fresh temporary build.
- Fast travel starts from town to discovered built-zone waypoints. A walking destination is guidance,
  not automatic movement or field teleportation.
- Entering an arena snapshots the field build and starts from the clean kit; leaving it (clear or
  fall) hands the field build back. A fall in an arena never ends the expedition. A shrine revive
  is once per expedition, not once per arena.
- A fall in the crypt wakes the hero at its stair with the crypt reset. Doors and keys reset with it,
  an open question for Sebastian (FIELD_SLICE.md).

Sources: `run.js`, `update.js`, and the Expedition Return, Gateway Ritual and Quest Journal feature
notes. Do not restore a sealed town gate, portal-only banking or “Press On risks everything.”

## 4. Progress must have an explicit lifetime

The following is the **verified current compatibility baseline**, not a newly designed penalty
system. It assumes storage succeeds and the normal current path where `G.risk` remains false.
MF-06's progression/wording portion is covered by 24 current/legacy outcome cases and browser
input checks; [evidence and limitations](../features/PROGRESSION_CONTRACT.md). Storage failures now
show persistent nonblocking feedback, retain per-file pending writes and retry safely; unsaved
rewards use in-memory wording. [Recovery and isolation evidence](../features/STORAGE_RELIABILITY.md)
completes MF-06, which is VERIFIED. The matrix below describes successful persistence; keeping the
page open during a failure is necessary to retain pending progress until recovery.

| Progress | Safe return | Death / abandon to title | Reload during an unfinished expedition |
| --- | --- | --- | --- |
| Accepted quest flags and map-guide progress | Keep saved flags | Keep saved flags | Keep saved flags |
| Discovered zone waypoints; Ford Camp | Kept immediately when discovered/lit | Kept | Kept |
| Completed three-beacon flag, Morrel rescue, Violet rescue, gateway power and Duplicator unlock | Keep their immediately saved milestones | Keep already saved milestones | Keep already saved milestones |
| Earned expedition acorns; region clears and corresponding mastery | Bank on ending | Currently also bank through `endRun(false)` | Only previously banked progress survives; the active run is not a resumable save |
| Carried Woods book, Ranger Journal (unlocks Fern), completed Woods errands | Secure through the home-only branch | Unsecured discoveries are lost; acceptance remains; earned errand acorns still bank | Unsecured discoveries and active expedition acorns are lost |
| Restored Lanternrest camp | Secure through the home-only branch | Restoration is lost unless a Woods clear banks; that clear unlocks the start on the next `newGame` | Restoration is lost; a previously banked Woods clear still unlocks the start |
| Levels, selected upgrades, field pickups, individual beacon flames, active encounter progress | Reset for the next expedition | Reset | Reset |
| Field and arena: Ember Lantern, Warden's Oath, the burnt Fallen Oak trail, the King fallen (crypt open), banked ember caches | Unlocked permanently, shared by every hero | Kept | Kept |
| Field and arena: cleared packs, burnt glade brambles | This expedition; they return on the next | Same | Same |
| Field and arena: an arena's levels and choices | Gone when the arena ends; the field build returns | A fall costs only the attempt | Gone |
| Permanent shrine/power-pool purchases and unspent supplies | Keep | Keep | Keep |
| Supplies consumed on departure; free Duplicator rank | Supply remains spent; gift rank ends with the expedition | Same | Same; no refunded supplies or retained gift rank |

Do not infer that every quest object behaves like the last one you implemented. Individual partial
collections may be expedition state even when their completed milestone is permanent. Book recovery
at home and handing the book to Elwin are separate steps.

The three-beacon **quest flag** persists; the actual flames reset in the next world. Morrel is
recruited when his completed quest is confirmed, even if the player keeps exploring. Violet's
King rescue, gateway power and the Duplicator pool unlock are immediate milestones. The gifted
Duplicator rank is temporary. Completed Woods errands grant ordinary expedition acorns alongside
a separate discovery that requires safe return. The Lanternrest fallback above is existing
compatibility behavior, not a new reward. Legacy Meadow/Hollow clears also retain their existing
Violet/Fern eligibility; no new loss policy or save migration was added.

For every reward, use one of these plain descriptions where relevant:

- **Unlocked permanently** — saved at this interaction.
- **Carry home to secure** — still at risk until safe return.
- **This expedition** — part of the temporary build.

The death and home screens must report what actually happened, including carried discoveries.
“Saved” requires a successful write. Do not rebalance loss rules as a side effect of fixing text.

## 5. Combat and pressure

### A threat needs a readable contract

For each enemy or encounter, specify: tell → dangerous action → recovery → useful player response.
The tell must remain visible with the intended crowd, terrain, friendly weapons and night tint.
The damage footprint should agree with what the player sees. Respect the existing melee interrupt
rules and boss immunity; new exceptions need a concrete combat purpose and visible feedback.

Preserve viable routes through combat spaces. A path passing a flood-fill check is not enough:
test it against real crowds and the hero's visible feet. Place encounters so players can understand
the exit, the safe movement space and the direction of incoming threats.

### Explain what makes the world harder

In field and arena, field enemies never scale (`enemyMinutes()` is 0) and an arena's enemies scale
with that arena's own time from minute 0. The paragraph below describes `?classic=1`.

In the classic game, ordinary enemy stats use expedition time, enemy pools use regional elapsed time, and the
visible countdown can wait for quest readiness. The ritual has its own waves and local enemy stats.
These are separate systems. Do not add another timer until their relationship is explained and
tested through an ordinary fresh-save journey.

New pressure phases need a visible cue and a defined start, stop and retry rule. Time spent reading
a paused map or dialogue must not count as poor play. Difficulty tuning requires observed deaths
and encounter data, not the presence of a green automated test.

### Builds and reward integrity

The [weapon and character sweep](WEAPON_CHARACTER_SWEEP.md) plans movement-driven weapon roles,
wildfire, character/technique experiments and an expedition performance panel. It distinguishes
agreed player goals from proposed mechanics and implementation gates; none is marked shipped.

- Keep three starting weapon slots, the earned fourth slot and four ordinary passive kinds.
  The current ritual gift has a reserved-slot exception; do not generalize it to arbitrary rewards.
- A consumed heal must not secretly occupy a permanent passive slot.
- Each earned level grants exactly one choice, including a magnet collecting several levels at once.
- A purchased upgrade must affect the next departure without needing a reload or hero switch.
- Describe what changes at the offered rank. Distinguish adding a weapon, upgrading it and evolving it.
- Preserve the Codex discovery loop: Alder gifts the grimoire and seven formulas in town after
  the ritual; Elwin's recovered book adds its power and formula. Old saves retain
  legacy access. Twelve developer recipes do not mean twelve learnable recipes in this slice.
- Before adding a shared-pool weapon, assess offer dilution with current slot caps and rerolls.
  New content should increase viable choices, not merely make a coherent build harder to assemble.

## 6. Quest, navigation and writing contract

Quest offers and accepted encounters use: available → explicitly accepted → active → ready to
resolve → completed. Preserve existing exploration-first discoveries, such as recovering the book
before receiving Elwin's lead; this pattern must not add new prerequisites to finding objects.
An encounter retry resumes the accepted quest. Opening dialogue or reading a journal never starts
a fight by accident. Keep optional objectives visibly optional.

Use one authoritative objective description across dialogue, journal, map and HUD. After a quest
step changes, those surfaces must agree on action, destination and reward lifetime. An unavailable
destination explains the actual prerequisite. A future region says it is unfinished; it must not
look like a solvable gate.

For a quest offer, write:

1. One characterful sentence explaining the local problem.
2. One action and named destination.
3. The useful reward and any return-home requirement.
4. A clear accept action and a clear way to leave.

Do not repeat the objective in a heading, body, subtitle, portrait strip and footer. Reserve numbers
and mechanical detail for decisions that need them. Alder can explain how to protect the candle;
ordinary dialogue should sound like a person inhabiting the place.

Use these names consistently: **Maple Garden** for the playable home; **Outer Ward** for its place
in the realm; **Candle** for the area passive; **Covenant Candle** for Alder's quest item;
**Sand Glass** for the purchased clock boost; **Hourglass** for the cooldown passive.
Do not create a new currency or a near-identical item name to solve a local UI problem.

## 7. Pacing and scope

The next milestone is a coherent, trustworthy two-region slice. Work through MUST_FIXES.md before
expanding the realm or adding another progression layer.

In field and arena, new content grows as a pair: a field area whose packs and gates make it worth
crossing, and an arena (dungeon or ring) whose prize opens the next field. Before building a pair,
name the tool, what it opens in places already built, and the boss's roll answer.

New areas should contain an approach, recognizable landmark, local problem, meaningful combat
decision, consequence and return connection. Vary objectives through the movement they require:
route planning, holding a space, managing pursuit, finding a changed place. Repeating the same
three pickups with new nouns is not enough.

Keep the existing mandatory map introduction, but evaluate its length through first-session play.
Aim for one new concept at a time and a useful action immediately after explaining it. Let the
player experience a weapon's distinctive upgrade behavior before asking them to care about a large
future recipe tree. These are pacing goals, not authorization to remove accepted story gates.

Record time to first movement, first fight, first choice, first meaningful objective and first
return. Record why players open the map and where they become lost. Do not invent a universal
minute target without that baseline.

## 8. Agent task card and completion gate

Copy this into the task notes before implementation:

```text
Player problem:
Primary pillar and intended player behavior:
Existing implementation/reference to extend:
Exact change and files owned:
Progress lifetime / encounter start-stop-retry rules:
Ordinary, failure, repeat and old-save acceptance cases:
Reference views and real-input scenario:
Tests and evidence to collect:
Known limitation or design decision still unresolved:
```

Use the smallest existing pattern that meets the task. Do not create a new menu style, reward
category, global state flag or art density merely because it is locally convenient.

Complete relevant code checks and browser suites; open the report and inspect the images.
Verify controls with real input. For pacing or difficulty changes, also play the affected segment
without debug advantages. State precisely which evidence supports function, appearance and
playability. A synthetic scenario is useful evidence, but must be labelled as one.

Reject a delivery if a core case fails, a reward's lifetime is unexplained, a critical threat or
instruction is unreadable, or its “done” claim depends only on a generated screenshot nobody viewed.
