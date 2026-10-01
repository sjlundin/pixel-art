# Weapon and character sweep

Status: implementation plan and design guidelines, September 16, 2026.
The player goals below are agreed direction from Sebastian's discussion. Specific abilities,
upgrade examples and controls are proposed starting points for implementation and playtesting.
The implementation update below records delivered work; proposed combat revisions remain planned.

September 18 implementation update: the [damage/utility collector and Performance panel](../features/COMBAT_PERFORMANCE.md)
are implemented and tested, completing stage 1's observation tools. Current/last expeditions,
regional rates, damage/utility details and build context are accessible with K or visible controls.
Ordinary comparison sessions are next; no combat redesign or balance improvement is claimed.

Read with [Game direction](GAME_DIRECTION.md), [Art quality guide](ART_QUALITY_GUIDE.md),
[Must fixes](MUST_FIXES.md), [Architecture](../ARCHITECTURE.md) and
[working rules](../AGENTS.md). This brief governs the upcoming weapon sweep; existing progress,
story and save contracts remain the baseline until an explicitly scoped change replaces them.

## 1. The experience we are building

Every weapon and character should give the player a satisfying reason to choose it throughout
the game. A favourite can change jobs as the game gets harder: Sword may begin as a main killer
and later earn its slot by interrupting a charge and opening a path through a crowd.

Movement remains central. Both a build focused on automatic attacks and a build focused on
deliberate techniques should be enjoyable. Automatic combat still asks the player to position,
gather, dodge, steer and collect. A successful build must not routinely turn dangerous encounters
into standing still inside an impenetrable ring.

Character strengths can serve different goals. A particularly strong movement option may come
with weaker immediate killing power, especially at the start of an expedition, while excelling
at collecting scattered quest objects, reaching a recovery window, or surviving a pursuit.
Balance that tradeoff through combat capability. Do not introduce character-specific XP penalties
or higher level requirements to compensate for mobility; slower levelling is not a design target.
These movement strengths must appear in real quests, not only in a character's description.

Fireball's chosen fantasy is **wildfire**: ignite a crowd, move to bring more enemies into reach
of the spreading fire, then enjoy the result. Lucky explosions are an exciting addition to a
dependable weapon.

Meta progression should make familiar weapons worth rediscovering. The exciting reward is
learning a new use, finding a technique or discovering an enemy interaction, alongside permanent
power. New heroes and unlocks should expand the player's favourites.

Primary pillar: **builds that change play**. Supporting pillars: readable survival, places worth
knowing, and a home that remembers useful discoveries.

## 2. How we ensure everything has a place

Before tuning a weapon, write its short role card:

| Question | What a useful answer looks like |
| --- | --- |
| Why would I choose this? | Sword opens a nearby lane and interrupts a committed attacker. |
| What movement does it reward? | Approach at an angle, cut, then use the opening. |
| When does it feel excellent? | A charger threatens the route to a quest object. |
| What does it struggle with? | Several distant threats; an uninterruptible boss. |
| Why take it on a developed save? | Reliable local control still helps a powerful ranged build travel. |
| What other build can use it? | A mobile Fireball build that needs room to turn its pursuing crowd. |
| What evidence shows its value? | Actual damage, successful interrupts, and an observed route opened. |

Every weapon needs a useful base form, an exciting developed form, and more than one credible
build context. Those contexts can use the existing ranks, passives and evolution; this does not
require two new branches for every weapon.

Every character needs a recognizably different approach, a useful quest situation, and credible
loadouts beyond the starting weapon. Preserve existing hero-exclusive access during the sweep;
broader access would be a separate progression decision.

Use these rules when judging a change:

- A synergy amplifies an already enjoyable weapon. A rare passive or lucky proc cannot be what
  finally makes its basic attack work.
- Damage, control, coverage, reliability, mobility and objective usefulness all matter.
  Lower damage is acceptable when another contribution is clear and worth the occupied slot.
- A stated niche must occur often enough in the authored journey to be worth choosing.
  An ideal laboratory setup alone does not earn a weapon a place.
- Strengths should create decisions. Huge coverage, reliable single-target damage, safety and
  effortless use should not all accumulate on the same option without meaningful tradeoffs.
- Preserve recovery windows, incomplete coverage and enemies that require movement.
  Short moments of holding a position are welcome; sustainable stationary safety is not the target.
- Each weakness leaves a usable response: reposition, combine weapons or change the approach.
  Avoid entire regions that invalidate an otherwise coherent build.
- Enjoyable ordinary play is the completion gate. Matching damage totals is not the goal.

## 3. Roles for the existing weapon roster

These are target identities for the sweep, not descriptions of every current implementation.
Start with the three core weapons; use the remaining rows to prevent overlap during later passes.

| Weapon | Satisfying job and movement | Developed contribution | Watch for |
| --- | --- | --- | --- |
| Star Sword | Cut an opening in front of you; step through it. | Directional knockback, melee interrupts, reach and a deliberate returning cut. | Permanent stagger, complete circular protection, becoming compulsory insurance. |
| Fireball | Ignite a gathered group; lead fresh enemies toward burning targets. | Wildfire spreads through a crowd and continues working while you reposition. | Requiring Violet or Duplicator; unlimited chains; a stationary fire carpet. |
| Boomerang | Arrange enemies along the outward and returning paths. | Reward good return steering and long moving encounters. | Best immediate defence, boss damage and crowd clearing all at once. |
| Super Star | Brush enemies with a close orbit while weaving past them. | Mobile close-range damage with spaces between passes. | An automatic invulnerable inner ring. |
| Thunder | Reach a separated threat while moving around the main crowd. | A distinct remote strike or later branching payoff. | Claiming reliable priority targeting while it still picks randomly. |
| Battle Axe | Place a heavy arcing hit over the front of a crowd. | Concentrated punishment for bulky targets and packed arrivals. | Becoming a differently drawn Hammer; generic damage as its whole identity. |
| Bob-Bomb | Leave danger behind, then lead pursuit into it. | Delayed traps and deliberate crowd gathering; explosive payoff. | Becoming the same spreading-fire weapon as Fireball. |
| Magic Orb | Keep pressure on a moving or escaping target while you reposition. | Pursuit; evolved gathering that sets up another weapon. | Homing doing every targeting job better; passive permanent crowd clumping. |
| Unholy Book | Meet enemies with a wider moving perimeter and redirect them. | Spacing support for a travelling build. | Complete coverage that makes standing still safest; duplicating Super Star. |
| Sky Hammer | Line up a straight lane and deliver a forceful hit. | Break up an approaching front so the player can relocate. | Giving every impact Sword's melee interrupt without a separate design reason. |
| Vine Whip | Present your flank and catch enemies along a long lateral line. | Side control that supports passing and turning. | Becoming a wider Sword with none of its positioning costs. |
| Ice Bloom | Place a delayed chill where you intend to move next. | Temporary control for repositioning, collecting or a survival objective. | Permanent control loops; treating low damage as failure by itself. |

An identity that needs targeting or behaviour changes must include those changes in its task.
Naming Thunder a priority killer, for example, does not make its current random selection reliable.

### Star Sword: useful openings throughout progression

Keep the held sword, directional sweep and existing melee interrupt identity. Develop the
weapon's own reach enough for its base role to remain useful; Candle extends that role.
Knockback should move the front line somewhere the player can use, with opportunities to advance
or turn afterward. Increasing displacement forever can scatter targets and make collection worse.

Early example: Pip approaches a small group diagonally, sweeps the nearest enemies and follows
the opening to collect gems. Developed-save example: Fern carries Sword beside a ranged weapon,
interrupts a lunging enemy near a quest object and moves through before the next wave arrives.

Potential growth expressions: a longer forward sweep, a returning cut that covers the exit,
or a technique that advances through a short legal movement path. Broader reach is welcome
while remaining directional. Do not make its late identity a huge permanent protective circle.

Keep boss knockback and interrupt immunity unless a separately authored encounter explicitly
changes it. Sword may contribute less control against a boss and still help with its surrounding
ordinary enemies. It also needs a usable damage contribution when no interruptible target exists.

Availability baseline: Star Sword is already eligible in the shared level-up and chest pool
when an unowned weapon slot is available. The sweep must test real offers as the pool grows;
invisibility through offer dilution and lack of desirability are different problems.

### Fireball: wildfire from a dependable first impression

Proposed first version: a hit ignites its target; a small, readable ember transfer can ignite a
nearby enemy under a dependable rule. The first rank should demonstrate the idea. A hit should
also matter on its own against an isolated enemy.

Example: Violet lights the front shroomp, circles the group so new arrivals bunch beside it,
then crosses toward the opening as the embers move through the gathered crowd. A scattered
fast group is harder to ignite efficiently, giving the player a reason to shape its movement.

Potential upgrades extend spread reach, improve the transfer opportunity, add another ember
branch, or give a deliberate flare through already-burning targets. Choose a small readable
sequence; the initial sweep does not need every version.

Define ignition, refresh, transfer, expiry, death and re-ignition before implementation. Ensure
a small enemy dying immediately can still deliver the intended first-rank payoff if the design
relies on that target spreading fire. Bound spread generations, simultaneous effects and repeated
target ignition. The player should be able to identify the origin and follow the result.

Reconcile this with the existing fire resonance burn and Inferno evolution. Specify whether
resonance strengthens, refreshes or adds a distinct effect; do not accidentally apply duplicate
burns. Give Inferno a clear escalation beyond whatever the base weapon now does.

Violet's Hex remains a separate character contribution. Wildfire must work on Pip and Fern.
Duplicator should create more ways to seed fire, with controlled overlap on one target, rather
than being the entry ticket to viable damage.

### Boomerang: retain the pleasure of steering

Preserve its outward/return identity. Compare ordinary use with deliberate return steering.
If it dominates both, examine coverage, repeated contacts and reliability together before
another isolated damage nerf. No exact adjustment is prescribed in this brief.

Example: Fern passes across a clearing, then changes direction so the returning blades cross
the group pursuing her. An immediate threat beside her should create a different decision
from waiting for the return. An eventual Recall technique can exploit a path she has prepared.

Changes should preserve a satisfying ordinary throw while making mastery visible. Do not
introduce awkward catching chores solely to punish a popular weapon.

## 4. Passives, upgrades and meta progression

Give common modifiers a useful, visible expression. Different weapons may benefit differently;
the player should understand the difference without discovering that an apparently general
upgrade does nothing.

| Modifier | Examples to explore | Guideline |
| --- | --- | --- |
| Area / Candle | Sword reach, Fireball impact/spread footprint, Boomerang cutting width, Ice Bloom radius. | Change real coverage consistently with art. Orbit enlargement must not create an accidental dead zone or automatic wall. |
| Amount / Duplicator | More projectiles; a distinct echo cut for an appropriate melee weapon. | Translate carefully and explain the offered benefit. Avoid multiplying both every swing and every sub-hit unintentionally. |
| Might / Whetstone | Stronger hits and explicitly defined damage-over-time growth. | State which effects inherit damage; avoid hidden repeated scaling through chains. |
| Cooldown / Hourglass | Automatic cadence under today's rules; possible technique recovery in a later prototype. | Keep one clear meaning until a deliberate stat redesign is tested. |
| Move speed / Wing Boots | Better approach, return steering, pursuit shaping and travel. | Movement value can emerge naturally; do not add arbitrary speed-to-damage conversion everywhere. |
| Health, collection, experience and Luck | More room for mistakes, easier collection, faster build growth and better drops. | These can support the expedition without directly scaling each weapon. |

Use weapon ranks to deliver the core identity. Passives lean into a style; evolutions provide a
recognizable transformation. Every weapon should remain worth using when a desired passive
does not appear. This is especially important with four passive kinds and three starting
weapon slots, plus the earned fourth slot.

Meta progression examples:

- A discovered Sword technique changes how a familiar weapon opens a route.
- A learned Fireball formula changes a modest spreading flame into a richer wildfire.
- Hero mastery opens a new expression of the character's playstyle while the original
  version remains satisfying.
- A bestiary discovery helps the player choose a loadout for a return journey.

Prefer discoveries, existing mastery and the Codex as delivery channels. Avoid a separate
currency, mandatory grind track or large collection of extra passive offers for this sweep.
New unlocks must improve possible builds without making desired offers disappear into a bigger pool.

Keep current formula access and existing-save knowledge during the core pass. Alternative
evolution paths are a later candidate, not a reason to silently change recipes or take learned
formulas away. If an effect changes, update descriptions and compatibility deliberately.
Do not promise all twelve recipes as learnable in the current slice.

## 5. Characters and two enjoyable levels of combat involvement

The character provides an approach that works with several weapons. Its starter is an inviting
introduction to that approach. Treat the following as prototype examples, not new shipped perks.

| Character | Direction | Cross-weapon and quest examples |
| --- | --- | --- |
| Pip | Reliable openings and recovery from pressure. | Guard can prepare the next useful attack, whether a Sword cut or Fireball. He can create room around an objective, then move; avoid rewards for standing still or deliberately farming damage. |
| Violet | Readable magical buildup and an eruption the player can anticipate. | Wildfire and other weapons can contribute to her buildup. Explore a dependable Hex opportunity with luck as an extra. Keep her own effect distinct from Fireball. |
| Fern | Movement and repositioning with a recognizably agile option. | A short quickstep could help fetch objects, escape pursuit or steer a return. With Sword she cuts while passing. Particularly strong mobility may trade off against early killing power. |

A movement ability must respect collision, authored gates and encounter boundaries. It cannot
skip story locks, bypass the candle ritual's rules or imply obstacle traversal that is unsupported.
Invulnerability is not assumed. Define preparation, movement, landing, interruption and recovery.
Test tight paths and touch controls, not only an empty field.

Automatic-focused example: Fireball plus a control weapon; the player gathers pursuit, chooses
turns and uses terrain while attacks do the work. Active-focused example: a player prepares
burning targets and saves a technique for a dangerous arrival. Both should complete ordinary
content. Greater input frequency can reward skill without making the quieter style a trap.

Mobility-focused example: a character reaches scattered pickups and escapes the returning crowd,
finishing a fetch objective with fewer kills. Judge the completed objective, damage taken and
navigation as well as damage dealt. Preserve kill requirements where quests already have them.

### Techniques and cooldown: prototype before expanding

Use techniques to make a decision the normal attack does not already make:

| Prototype | Deliberate decision |
| --- | --- |
| Sword: advancing sweep | Commit to opening this nearby route now. |
| Fireball: kindle / flare | Trigger the payoff in a crowd already prepared with fire. |
| Boomerang: recall | Bring the blade back through the route prepared by movement. |

Default prototype to evaluate: keys 1–4 activate the technique of the corresponding carried
weapon, with matching pointer/touch buttons and one shared technique cooldown. Build the
three examples in a development fixture before deciding whether to extend techniques to the roster.
Normal attacks continue automatically. Ability availability must be explicit; do not ship empty,
misleading technique buttons on unsupported weapons.

All weapon techniques consuming the same recovery creates a choice between situational answers.
If one technique is nearly always preferable, change its purpose or constraints before adding
more buttons. If selecting among four actions is cumbersome, compare a single equipped technique
on one button. Decide using actual combat input; the final binding is not settled by this document.

A character's unique movement option may have its own recovery, distinct from weapon techniques.
Prototype it separately so every hero does not acquire the same mandatory dash. If independent
movement plus techniques crowds the controls or removes too much danger, simplify before expanding.

Do not split Attack Speed and Cooldown during the first weapon pass. Evaluate the active prototype
first. If both build styles benefit from the distinction, a later change can make Attack Speed
govern automatic cadence and Cooldown govern techniques, with an explicit rule for character
movement recovery. That change must address existing Hourglass/shrine purchases, descriptions,
passive-slot pressure and old saves. A new stat earns its place through a different enjoyable build.

## 6. Discoverable strengths in enemies, places and quests

**Steel is a damage element. Melee is a delivery method.** Sword and Boomerang can both deal
steel damage; Boomerang does not therefore inherit Sword's melee interruption.
The game already discovers elemental weaknesses/resistances and has melee interrupts.
Melee-specific damage vulnerability or a breakable defence would be additional scoped work.

Teach relationships through material, behaviour and visible response. A dry leafy creature
invites an experiment with fire. A committed lunge invites a timed cut. When the experiment
works, show a restrained reaction and remember the finding in the bestiary. Discovery should
be something the player notices and can use again.

Example of a proposed later interaction: a creature braces against distant projectiles but
exposes a joint while preparing an attack; a melee hit breaks that stance. This requires an
authored tell, recovery and bestiary entry. Do not assign an invisible melee bonus and call it
discovery. Define how element and delivery interactions combine before adding both to one enemy.

Use the existing Meadows and Woods for the first sweep:

- Gathered shroomps and briarlings can demonstrate wildfire.
- Existing interruptible attackers can demonstrate Sword's route-opening role.
- Clearings and returning pursuit can demonstrate Boomerang steering.
- Fetch routes and temporary survival situations can demonstrate mobility and control.

Use actual current populations when choosing test locations; do not silently add hypothetical
enemies to a region just to make a comparison work. Authored future situations can be proposed
afterward. Vary opportunities inside each region, since players carry their build between regions.
Regional preference should emerge from inhabitants, terrain and tasks rather than hidden global bonuses.

## 7. First implementation: expedition performance panel

Add a dedicated visible **Performance [K]** button and keyboard shortcut. K is unused in the
current input routing; recheck when implementing. Support pointer and touch through the same
visible hit areas. Reuse the existing menu family and paused-panel behaviour.

The panel is for inspecting a run during development. It should also be understandable without
developer knowledge: clear source names, honest labels and optional detail. Keep it read-only;
no stat editing or automatic balance recommendations. No network service or save history is needed.

### Player and developer flow

Open from field play, Pause and expedition outcome screens. Opening pauses simulation and
measurement; closing returns to the previous state without firing an attack or resuming an
already-paused outcome. Clear held movement/attack input when changing the overlay. Suppress
opening during boss introductions and modal reward/dialogue interactions unless safely integrated.

Keep the live combat HUD compact. The button opens detailed numbers; do not add a permanent
damage chart over enemy tells. Reflow the existing controls at compact sizes rather than
stacking another overlapping rectangle onto them.

### Minimum useful view

| Information | Purpose |
| --- | --- |
| Expedition active duration, current region, hero and mastery | Establish the run being compared. |
| Weapon rank/evolution, passive ranks, shrine ranks and preparation | Make the build context visible. |
| One row per weapon; separate hero-effect and pickup rows | See where damage actually comes from. |
| Actual damage, share of total, kills, active time owned, damage per active second owned | Compare contribution while exposing acquisition timing. |
| Primary / technique / burn / chain damage detail | Understand what makes an option strong. These subdivide its total. |
| Successful interrupts and accepted knockback applications | Show useful Sword/control contributions alongside damage. |
| Enemies slowed and elapsed time under an effective slow; guard activations | Surface directly observable utility. |
| Technique uses and character movement activations when implemented | Observe active play without inventing a value for it. |

Keep weapon rows in slot order initially so the panel does not imply the highest-damage weapon
is automatically best. Show zero-damage utility sources. Use a dash for rates before any active
ownership time has elapsed. Put detail on a selected row or another page; keep readable text sizes.

Offer whole-expedition and current-region totals. Attribute an event to the region where it
happened; revisits add to that region's total. Regional shares use regional damage totals, and
regional rates use active ownership time in that region, accumulated across visits. Record
lightweight acquisition, rank, evolution,
passive and region checkpoints, so a final-rank weapon is not presented as having dealt all its
damage at that rank. A detailed checkpoint viewer can follow the first panel.

Damage per active second owned includes walking, aiming, cooldown recovery and times with no
target while the expedition simulation is active. It excludes pauses, city time, introductions,
dialogue and outcomes. Do not divide only by seconds in which a hit landed. A later pickup's rate
still reflects later enemies and build support; acquisition timing does not make two runs identical.
This measurement clock observes simulation and must not change any existing pressure or quest clock.

### Damage and utility attribution contract

Record damage at the central health application point, after resolved weaknesses, resistance
and critical effects. Count health actually removed, capped at the target's remaining positive
health. Rejected hits, already-dead enemies and introduction immunity contribute nothing.
Capture once before recursive arcs or kill-triggered effects can change the target again.

Carry explicit effect ownership and channel information through projectiles, orbiters,
explosions, burns and chain children. Keep initiating trigger context separately:

| Event | Damage owner |
| --- | --- |
| Fireball impact and that Fireball's wildfire | Fireball, separated into impact and wildfire channels. |
| A weapon technique | Its weapon, technique channel. |
| Resonance burn or arc | The triggering source, marked as resonance damage. |
| Violet's Hex explosion | Violet; retain the initiating weapon as context only. |
| Bomb-crate explosion and effects it directly creates | Pickup effects. A resulting Hex is still Violet. |
| Cluster Bomb child | Bob-Bomb, child-explosion channel. |
| Character movement skill with a damage component | That character, separate from carried weapons. |

Each damage event belongs to exactly one owner. Channels sum to that owner's total; owner totals
sum to expedition damage. Trigger associations are explanatory and must not be added again.
A Fireball that triggers Hex must not receive both its own damage and Violet's damage.
Element, effect sprite and presentation flags are insufficient to identify ownership.

Current burn state has one stored damage value and timer per enemy. Attribution must follow
the existing refresh/replacement rule during instrumentation. Carry the winning source with
the winning effect. Do not introduce burn stacking as a side effect of measuring it.
Future wildfire must define its own stacking/refresh policy explicitly.

Count a kill once for the source that delivers the lethal damage; show assist/trigger context
only as detail if added later. Do not treat kill count as a full measure of contribution.

Successful interrupts come from an actual interrupted action. Knockback counts require an
accepted nonzero response after immunity/resistance; label them as applications, not distance
travelled or damage prevented. Slow duration is time actually spent slowed while alive; refreshing
a slow does not grant the entire requested duration again. Count combined slow coverage once,
and attribute source-specific coverage only where effect ownership is known. Count actual guard
and movement events; do not estimate hypothetical deaths prevented.

Examples for verification:

- A nearly defeated enemy grants only its remaining health as damage credit.
- Fireball kills it, Hex damages neighbours, and later burn ticks occur: every event has one
  correct owner and all totals reconcile.
- Sword interrupts a charge; Boomerang later kills that enemy. Both useful contributions appear.
- A Sword acquired late displays its actual ownership time and recorded acquisition point.
- A boss refuses knockback; that attempt grants no successful-knockback credit.
- Turning the collector on or off produces the same combat outcome with the same seeded inputs.

### Reset and lifetime contract

The requested reset is **entering Maple Garden / the city**, not changing field regions.
The active counters must be empty as soon as city entry completes.

| Transition | Required behaviour |
| --- | --- |
| New game in town | Empty active record; no collection from town activity. |
| Departure, including departure to a discovered waypoint | Begin one fresh expedition record. |
| Region crossing, revisit, boss completion then Keep Exploring | Preserve totals; append region/context checkpoints. |
| Revival during the expedition | Preserve totals. |
| Ritual start/retry/finish inside the expedition | Preserve totals; mark encounter boundaries so its special pressure is identifiable. |
| Physical city entry | Freeze the completed result once, then immediately clear active counters. |
| Successful recall / Go Home | Freeze once and clear active collection as the expedition ends; town starts empty. |
| Death | Freeze the result for the outcome screen. No further accumulation; the next expedition starts empty. |
| Abandon to Title | End collection; no active record carries into a new expedition. |
| Reload or save-file switch | Fresh active record; no stale data from another run or file. |

To allow inspection after returning, keep at most one immutable, session-only **Last expedition**
snapshot, explicitly separate from **Current expedition**. City opens Current expedition with
empty values and an optional Last expedition view. It never resumes accumulation. Clear the
snapshot on file switch/reload; no persistent history is part of this pass.

Reset through the actual lifecycle. Physical city entry currently calls goHome from update
before returnToWard creates the next game. Resetting only in returnToWard is too late. Repeated
end/return calls must not replace a useful last snapshot with an empty duplicate.

Later conveniences, only if needed: export the selected snapshot with build fingerprint and
seed when available; an upgrade timeline; per-enemy detail; a rolling recent interval.
None is required before the first ordinary-play comparison.

## 8. Artist guidelines and handoff

Make purpose visible through silhouette, movement and impact response before damage numbers.
Upgrade the weapon's signature, with the hero's feet, hostile tells and exits always readable.

| Weapon / effect | Visual contract |
| --- | --- |
| Sword | Recognizable held blade; a directional cyan-white edge; clear opening after impact. A returning cut is a separate readable motion. Preserve visible recovery and unprotected directions. |
| Fireball | Distinct ignition, burning and ember-transfer states. Sparse embers show where spread travels. Brief flares punctuate a chain; avoid continuous orange ground coverage or opaque enemy silhouettes. |
| Boomerang | Rotating blade, sparse outbound/return trails and a readable turn/catch. Preserve the established gold outbound and cyan return distinction, with motion cues that also work without relying on colour. |
| Bomb | Readable fuse and delayed blast footprint; visually different from wildfire spreading between targets. |
| Axe / Hammer / Whip | Overhead arc, straight force and lateral lash respectively. Their trajectories should identify them in a mixed build. |
| Stars / Book / Orb / Thunder / Ice | Close passes, wider perimeter, pursuing light, remote strike and delayed chill respectively. Control effects must leave the controlled enemy's next action readable. |
| Character movement | Preparation, travel, landing and recovery; an honest endpoint and visible body. Trails must not imply unsupported movement through walls. |

Use material and behaviour clues for weaknesses. A newly discovered response gets one restrained
announcement and a recognizable impact/recoil cue; repeated hits should not repeat paragraphs.
Resistance needs readable feedback too. A different required enemy response needs more than
a recolour. Steel and melee must not share an ambiguous icon or label.

Techniques need ready, unavailable, active and recovery states. If cooldown is shared, show
one shared resource and consistent unavailable states across buttons. Keep weapon techniques
visually distinct from a character's separate movement recovery. An invalid activation should
explain the immediate reason without consuming the ability unless that commitment is intentional.

Production contracts:

- Preserve Pip's plain blue cap/scarf, Fern's hood/journal and Violet's bent hat, lilac hair and
  cyan staff. Use the approved 48-by-48 sources at density 2 and the 24-by-24 logical footprint.
- Preserve the fixed actor palette, hard sprite transparency, source-pixel outlines and
  authored animation timing. Existing runtime alpha treatments remain available for readability.
- Reuse production weapon families and dimensions where suitable. Work in authored Lua and
  source fragments; rebuild derived sheets/exports. Do not repaint generated files.
- The artist and developer agree on anchor, logical scale, named animations, active footprint
  and timing. A bigger effect cannot advertise reach that the hit detection does not have.
- Reuse shared slate/gold menu components. Performance rows and cooldown information must remain
  readable at compact size without competing with field combat.

For each weapon handoff, include a base reference, upgrade sequence, effect-state strip,
footprint overlay for developer review, and a mixed-combat preview. Review native gameplay,
compact gameplay, day/night and reduced motion. Inspect moving gameplay as well as stills.
Use ordinary encounters and a clearly labelled stress case.

Reject a visual delivery when the player cannot locate their feet, identify the next dangerous
action, understand where their attack landed, or see usable movement space. More particles,
screen shake or white flashes are not evidence of greater impact.

## 9. Developer implementation map and working rules

Keep changes in the smallest owning fragments. Re-read and coordinate shared integration files
before editing; several sessions already work in this checkout.

| Area | Existing source / intended work |
| --- | --- |
| Definitions, ranks, passives, evolutions | [data_weapons.js](../../src/game/data_weapons.js); keep stable weapon IDs. |
| Hero traits, mastery, shrine and pool access | [meta.js](../../src/game/meta.js), [levelup.js](../../src/game/levelup.js). |
| Attack motion, hits, explosions, guard | [weapons.js](../../src/game/weapons.js), [render_weapons.js](../../src/game/render_weapons.js). |
| Damage, interruption, kill procs | [combat.js](../../src/game/combat.js); explicit attribution at application and effect creation. |
| Burns, movement, city boundary | [update.js](../../src/game/update.js); effect ownership and lifecycle coverage. |
| Expedition start/end, recall, travel | [run.js](../../src/game/run.js); idempotent performance lifetime hooks. |
| Element/delivery responses and enemies | [data_enemies.js](../../src/game/data_enemies.js), combat and enemy update behaviour. |
| Buttons, paused panels, rendering, input | [ui_controls.js](../../src/game/ui_controls.js), [ui_pressure.js](../../src/game/ui_pressure.js) as a pattern; input.js, render.js, debug.js. |
| Weapon and effect sources | [40_weapons.lua](../../art/40_weapons.lua), [41_weapons_wave2.lua](../../art/41_weapons_wave2.lua), [60_fx.lua](../../art/60_fx.lua); approved hero sources for any new poses. |

The combat_stats.js collector and ui_combat_stats.js/render_combat_stats.js panel are implemented,
registered in ORDER.txt and mapped in Architecture. Keep presentation separate from combat.js
and weapons.js as the sweep proceeds.

Important integration details:

- Attribute before recursive shock damage or kill-triggered Hex. Preserve combat order and
  randomness; the collector must not draw random numbers.
- Carry source metadata through region-stored enemies/projectiles and delayed children.
- The explosion helper's quiet flag controls presentation and is not a reliable damage-channel
  or proc-policy identifier. Use explicit metadata.
- Reuse interruptEnemy's actual success result. Respect existing boss/tank responses.
- Keep runtime counters bounded and aggregate events; a frame-by-frame event log is unnecessary.
- Keep rendering read-only. Opening the panel, taking a screenshot or resizing cannot mutate stats.
- Route 1–4 by game state if techniques are introduced; reward/menu selection and combat must
  not consume the same input twice. Verify keyboard, pointer/touch and focus-loss behaviour.
- Preserve slots, earned choice queues, reward lifetimes, formula knowledge, stable save IDs
  and the Violet ritual's existing story exception. Any changed contract needs its own task.

## 10. Implementation order and evidence gates

This is a staged sweep. No damage spreadsheet or target multipliers are prescribed yet.
The performance panel supplies evidence; it does not choose the game's desired behaviour.

| Stage | Deliverable | Gate before continuing |
| --- | --- | --- |
| 1. Observe | Performance collector, button, panel and reset behaviour. | Source totals reconcile, utility events are truthful, all home paths reset, combat is unchanged by instrumentation. |
| 2. Establish a baseline | Ordinary runs with current Sword, Fireball and Boomerang; role cards for the roster. | Record build, route, deaths, quest result and why each option felt useful or weak. Clearly separate synthetic fixtures. |
| 3. Sweep the core | Dependable wildfire; Sword's moving utility and growth; Boomerang's steering role. | Each has a desirable base form and developed contribution across real encounters, without a stationary safety solution. |
| 4. Sweep the remaining roster and passives | Resolve overlapping roles; make modifier effects honest and useful. | Each weapon earns a slot in real contexts; late pickups and ordinary offer dilution are covered. |
| 5. Prototype active and mobility options | Three weapon techniques and one character movement example. | Both automatic-focused and active-focused play are enjoyable; shared cooldown yields situational choices; mobility helps a real objective. |
| 6. Deliver meta discoveries | Selected new uses through mastery, Codex or existing discovery paths. | Rewards are exciting, available at sensible points and compatible with existing saves; no unnecessary offer dilution. |
| 7. Complete the sweep | Tune from observed play; finish art, descriptions, controls and documentation. | Functional, visual and ordinary-play evidence agree with each completed role card. |

Stages 1–4 support the existing two-region slice. Before expanding progression in stage 6,
resolve the relevant remaining MUST_FIXES gates. At writing, MF-07 still lacks full ordinary
fresh-save/unfamiliar-player evidence and MF-11 still requires contradictory guidance cleanup;
recheck current status rather than assuming this brief closes either. Stage 5 is a bounded
prototype, not authorization to expand the realm or roll out another progression layer.

### Practical comparison sessions

Use fresh, partially progressed and developed saves. Include Pip, Violet and Fern where available;
use labelled fixtures for combinations a fresh save cannot legitimately reach. Include ordinary
mixed builds, late weapon acquisition, builds without Duplicator, and the popular synergy.

For a controlled comparison, hold the route, enemy setup, build context and seed where possible,
then change the option under review. Keep an ordinary expedition alongside those fixtures.
Do not declare balance from one run, a boss dummy, max-rank DPS or an unattended bot.

Observe gathering a crowd, isolated threats, a crowded passage, a boss with its actual supporting
enemies, a fetch route and a survival situation. Use encounters that exist; label invented
prototype situations. Record what the player actually did with the weapon or mobility.

Include a deliberate stationary attempt in a pressured encounter. If it becomes a sustainable
default, identify the coverage/control loop and revise that interaction. Briefly standing safely
in a cleared space is not a failure and does not call for an anti-idle punishment system.

For each comparison, save a short observation:

~~~
Build / hero / progression / route / seed when available:
Weapon or ability under review and intended job:
What felt satisfying; what movement it encouraged:
Damage and utility observations from the panel:
Objective result, damage taken, deaths and recovery:
Did one passive, character or active feel mandatory?
Did stationary play become the safest sustained approach?
What changed next, and why:
~~~

### Required verification

For implementation, run npm run check and the relevant browser suites. Add focused collector
runtime cases for attribution, overkill, delayed/recursive damage, utility, clocks, lifecycle and
unchanged seeded combat. Add browser coverage for Performance input, pause/resume, compact layout,
source details and real city entry. These new suites are planned, not already available.

Extend existing weapon, Sword, Ice Bloom, controls_focus, combat_readability, world_travel,
expedition_return and preparation coverage where their behaviour is touched. Exercise
gateway_ritual and book/progression coverage for changes affecting those contracts.

Open generated browser reports and inspect the relevant screenshots. Verify new actions through
real keyboard and pointer/touch input. Inspect moving gameplay and authored art previews.
Record suite names, seed, report path, ordinary-play observations and limitations in the delivery note.
A green runtime suite proves behaviour, not that a weapon is fun or its effects are readable.

## 11. Per-weapon task and completion checklist

Use this card when taking a weapon from the sweep:

~~~
Weapon / character:
Owner and exact authored files:
Player problem and primary pillar:
Current behaviour and reference:
Target role, movement and useful quest/encounter:
Base form and developed-save contribution:
Good situation and understandable limitation:
Two credible build contexts; behaviour without the ideal passive:
Rank / passive / evolution changes:
Element versus delivery-method rules:
Technique relationship, if any:
Damage/effect ownership and useful counters:
Art silhouette, states, footprint, timing and readability:
Progress, unlock and old-save compatibility:
Ordinary / failure / repeat / maximum-coverage acceptance cases:
Runtime, browser, moving review and ordinary-play evidence:
Remaining uncertainty:
~~~

Mark a weapon complete only when the team can demonstrate why it is desirable, how it rewards
movement, how it remains useful after meta progression, and what it gives up. For a character,
also demonstrate a useful objective situation and a credible non-starter loadout.

The outcome we want: players return home thinking about a new combination or discovery they
want to try, and their old favourites still offer a reason to set out again.
