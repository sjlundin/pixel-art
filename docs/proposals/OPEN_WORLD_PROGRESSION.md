# Open-world progression, zone challenges, and travel

Status: **PROPOSED DESIGN AND IMPLEMENTATION HANDOFF — no gameplay changes implemented.**

Written 2026-09-14 after comparing Codex's proposals with Fable's original answer and its revised self-critique. The recommendations below are a synthesis, not an instruction to implement every idea at once. Numerical examples are playtest hypotheses unless explicitly identified as current code values or calculations.

This document is self-contained. A continuing model does not need the original conversation or pasted attachments. Recheck the repository before implementation: source files and existing tests are more reliable than historical claims in design documents.

## 1. The experience we want

The user wants an open world whose zones have distinct challenges. Later zones should demand stronger characters and increasingly substantial objectives. XP and rewards should make entering appropriate content worthwhile, without making extended farming in an easy zone the best preparation for every challenge. Players must be able to move between zones without exploiting transitions or standing on a boundary to become safe.

The recommended principle is:

> Retreating to safety is legitimate. Resetting a challenge while keeping repeatable benefits is the exploit.

The player should be able to:

- Explore a harder zone, recognize danger, and retreat without permanently making the entire world harder.
- Return with a developed build and feel the difference against familiar enemies.
- Prepare a little in easier territory without being encouraged to grind there indefinitely.
- Use terrain, kiting, and retreat as combat tactics.
- Begin a substantial local challenge deliberately, understand its stakes, and abandon it at the cost of unfinished combat progress.
- Return through previously explored areas without losing lit beacons, opened routes, or collected treasures from the current expedition.

Do not force a player to pick a zone or die merely because they linger near a border. Successful border combat is acceptable. Immunity refreshes, broken pursuit, duplicated rewards, and harmless ranged damage against enemies unable to respond are not.

## 2. Recommended decisions and remaining uncertainty

| Topic | Recommended direction | Status |
| --- | --- | --- |
| Zone identity | Authored baseline difficulty; approachable outskirts and harder objective areas | Prototype |
| Global Dread | No permanent difficulty increase caused by entering a deeper zone | Reject for this direction |
| Ordinary crossings | No heal, new invulnerability, reroll, encounter reset, or repeat arrival bonus | Implementation priority |
| Pursuit | Nearby ordinary enemies can cross; territorial disengagement after genuine escape | Prototype |
| Enemy identity | Stats and reward provenance follow the enemy, not the player's current zone | Recommended invariant |
| Borders | One population budget around the player, including pursuers; no hidden reward penalty | Recommended invariant |
| XP | Higher rewards for harder content; full-value preparation headroom followed by a sharp diminishing-return knee | Measure before fixing numbers |
| Cleared areas | Stop escalation and retain enough enemies for combat and the feeling of strength | Prototype |
| Bosses | Short grace period, then visible disengagement and full encounter reset | Prototype |
| Exploration time | No automatic global punishment for a detour | Recommended invariant |
| Objective time | Explicit local commitment; progress requires participation; deadline cannot be refreshed by crossing | Prototype |
| Permanent hunter | Not a general anti-idling system | Reserve for an authored event |
| Long-term character growth | Budget meaningful upgrades across an expedition before adding many tiers | Open design work |
| Direct starts in later zones | Must have a viable preparation route at the actual starting build | Required validation |

These are recommended defaults, not claims of user approval of exact mechanics. They are sufficient to start a small prototype when implementation is requested. Do not bundle the entire world redesign into a transition bug fix.

## 3. Current implementation: what a continuing model needs to know

Primary source: [src/game/*.js](../../src/game/) (fragment map in [ARCHITECTURE.md](../ARCHITECTURE.md)). Related UI: [src/game/ui_map.js](../../src/game/ui_map.js). Generated playable bundle: [demo/index.html](../../demo/index.html), rebuilt with [tools/build_demo.py](../../tools/build_demo.py).

| Area | Current behaviour / useful symbols |
| --- | --- |
| Playable regions | `REGION_ORDER` contains `meadow` and `woods`. Woods is implemented, with `hpMul: 1.7`, its own pool, objectives, and boss. Other listed destinations are future content. |
| Region storage | `G.maps` caches worlds. `G.reg[key]` holds region state including `T`, `night`, `enterT`, beacons, and clear information. |
| Transitions | `enterRegion`, `travelGate`, `fastTravel`. Entity arrays and runtime fields are cached per map; nearby enemies do not currently transfer as pursuers. |
| Arrival protection | `enterRegion` applies `G.player.inv = Math.max(G.player.inv, 2)` on every arrival. It also sets `G.gateCooldown = 1`. |
| Input paths | Automatic walking checks the gate cooldown. Inspect the interaction path through `onPress` and `travelGate` as well; do not assume every caller shares the same guard. |
| Local spawn progression | `updateSpawns` uses `(G.time - curReg().enterT) / 60` for pool selection and spawning. Returning adds time away to `enterT`. |
| Global enemy scaling | `spawnEnemy` uses `G.time / 60` for health, speed, and a damage threshold. `spawnBoss` uses global minutes for boss health. This differs from pool progression. |
| Region countdown | `R.T` is decremented in `updateSpawns`, only for the active region and when its quest prerequisites allow it. Nightfall can wake/buff threats. |
| Time suspension | Menus, map, level-up state, tutorial and boss intro affect simulation. `G.time` does not advance in the safe Ward. |
| Enemy provenance | Spawned enemies already have an ID and `region`; boss death uses `G.reg[e.region]`. Preserve this ownership when introducing physical transfer. |
| XP | Normal death uses `ETYPES[e.type].xp`; bosses produce six 10-XP gems. Coins currently grant 3 XP at pickup. `gainXp` applies `player.xpMul`. |
| Build choices | Three weapon slots initially, a fourth via Arsenal; weapon ranks 1–5 plus evolution; four passive kinds, usually three ranks. `rollChoices` can fall back to healing. |
| Starting progression | New runs start at level 1. Growth grants up to two pending level-ups. Permanent stats, mastery, unlocks and boosts also affect starting power. |
| Waypoints | First entry permanently discovers playable waypoints. `canFastTravel` requires being in town. Fast travel during an existing run preserves its build; a fresh expedition is a separate operation. |
| Safe return | Current world-travel tests cover walking back into town, town safety, and banking. Do not restore the historical sealed-town rule accidentally. |
| Completion | Boss death schedules a choice; current choice handling offers home, not an implemented continued-run choice. Walking between uncleared regions works, but completing bosses successively in one uninterrupted expedition needs an explicit flow change. |

### Verified concern versus unverified reproduction

The unconditional arrival protection is confirmed in source. It is an exploitable ingredient, especially combined with automatic weapons and repeat crossings. Fable described permanent immortality from once-per-second crossing, but that exact player-driven loop has not been reproduced during this document task. Arrival offsets, travel time, and the two input paths matter. Write a reproduction using real input before claiming the complete loop is verified.

### Historical documents and existing tests

[docs/design/WORLD.md](../design/WORLD.md) and parts of [docs/design/GAME_DESIGN.md](../design/GAME_DESIGN.md) still describe older region loading, sealed gates, and press-on behaviour. Use them for world intent, not unquestioned runtime facts. [docs/design/MAP.md](../design/MAP.md) and the recent entries in [PLAN.md](../../PLAN.md) describe connected travel.

[tests/runtime/world_travel.cjs](../../tests/runtime/world_travel.cjs) explicitly expects inactive clocks, enemy HP, encounters, pickups and exploration state to persist. Some assertions will intentionally change if boss resets or independent objective deadlines are added. Change those assertions with a documented reason; do not discard persistence coverage wholesale.

## 4. Correcting the remaining disagreement about clocks

Fable's revision says `enterT += away` refunds accumulated pressure. It does not. It pauses the local elapsed-time calculation while the player is absent.

Example: leave after 120 seconds with `enterT = 0`. Spend 60 seconds elsewhere. On return, `G.time = 180` and `enterT = 60`, so local elapsed time is still `180 - 60 = 120` seconds. No accumulated time was removed.

Distinguish four concepts:

| Clock / state | Purpose | Recommended treatment |
| --- | --- | --- |
| Expedition elapsed time | Statistics and banking calculations | Preserve existing meaning unless separately redesigned; do not use it as a universal enemy multiplier |
| Regional pressure | Ambient spawn composition and modest local escalation | Persistent, capped; pause while away in the first prototype; no automatic reset on re-entry |
| Objective progress | How much defence, ritual, escort, or other work has actually been completed | Advance only under the objective's participation rules |
| Objective deadline / disengagement grace | How long a committed encounter can remain unfinished | Advance during active gameplay across borders until completion or abandonment; pause with the whole simulation |

Pausing regional pressure is not the same as pausing a committed encounter's deadline. Keep them separate in state and code.

### Recommended staged approach

1. First make ordinary enemy scaling consistent with existing local spawn progression. Preserve current inactive-zone pause behaviour and existing quest countdown rules in this limited patch.
2. Cap all intended pressure axes: health, density, speed, damage, and elite mix. A health cap alone is not a cap on total difficulty.
3. Introduce one explicit objective with separate progress, deadline and abandonment rules. Do not silently change every existing story timer.
4. Evaluate migrating broader nightfall pressure to these deliberate commitments. Announce any remaining region-wide timer and its trigger clearly.

Use an accessor with an explicit region key rather than duplicating `G.time - curReg().enterT` everywhere. Future off-region summons, cached actors and transferred enemies must use the correct origin. A direct two-line substitution is insufficient if speed, damage, summons, and boss modifiers remain inconsistent.

Pressure decay after 60–90 seconds away is an optional later experiment, not the initial rule. It introduces a recovery strategy that may be useful or may encourage waiting. Add it only if tests show a need; never call the current pause a decay system.

For a committed objective, entering the safe Ward explicitly abandons the hostile encounter. This avoids freezing its deadline forever because `G.time` stops in town. Opening a menu pauses both sides of combat; it must not allow auto-attacks to continue while the deadline is frozen. Do not use real wall-clock time for these deadlines.

## 5. Zone difficulty and progression structure

### Authored difficulty, not automatic matching to the player

A zone should have a recognizable baseline and enemy roster. The player's level may influence XP eligibility; it should not silently raise every enemy's combat stats to match the player.

Within a zone, use authored areas:

- **Outskirts:** an accessible preparation route, room to retreat, introductory enemies.
- **Interior:** more demanding combinations, elites, worthwhile optional discoveries.
- **Objective locations:** the encounters that require a developed build or stronger play.

An outskirts area remains recognizable and easier for a returning strong player. Do not dynamically turn it into a level-appropriate farming zone.

### Fresh starts and continued expeditions are different balance cases

Test both:

1. A level-1 character uses a discovered Woods waypoint, with only the permanent progression actually needed to reach that unlock.
2. A character walks from the Meadows into the Woods with upgrades and resources already earned this run.

The first needs an achievable build-up route. The second should skip some preparation and progress faster. Do not weaken the interior to make every starting build immediately boss-ready.

Gentler outskirts are a design tool, not proof the starting problem is solved. In the current game, waypoints can be discovered without first earning Growth. Two extra levels also cannot automatically bridge every future tier. Measure time to a viable build, survival, and available upgrades at the minimum legal unlock state.

If a later direct start requires an expedition loadout or an additional earned starting benefit, document it as a separate progression change. Avoid arbitrary hidden minimum levels and avoid forcing the player to repeat the Meadows before every Woods attempt.

### Character growth has a ceiling

XP is an upgrade-choice currency, not a guarantee of continuing power. A level spent on healing is different from an evolution; chests can give power without increasing hero level. The current finite weapon/passive system eventually exhausts meaningful upgrades.

Before planning many increasingly hard zones, specify:

- Intended number of zones and total duration per expedition.
- Number and timing of meaningful upgrade choices, including chests and Growth.
- Expected point of first evolution and approximate build completion.
- Whether late-zone advancement uses additional evolution stages, relics, specialisations, or another bounded system.
- How permanent progression supports later starting routes without making early gameplay trivial immediately.

Default direction: expeditions can eventually span several zones, with a limited number of substantial later growth steps. Do not stretch the existing pool across nine long zones by starving the player of upgrades, or implement permanent run levels merely to fill this gap. Those are larger design decisions.

The current automatic home choice after a boss is a concrete dependency for continued multi-clear expeditions. Prototype the travel and economy independently first; decide a completion flow before evaluating an entire chain of boss clears. Preserve banking and story rewards when changing that flow.

## 6. Crossings, population and pursuit

### Crossing invariants

- No new HP, shield, invulnerability, cooldown reset, reroll or repeat reward from ordinary walking travel.
- Preserve already-earned hit protection for its remaining duration; do not erase it or refresh it.
- Preserve spawn scheduling. Initializing a newly visited map may require setup, but alternating established maps must not repeatedly buy a free opening delay.
- Preserve identity and state of relevant enemies and pickups exactly once.
- Do not duplicate player attacks, enemy attacks, drops or scheduled events during transfer.
- Treat a loading pause as a neutral pause: neither side attacks or advances timers. For cached walking transitions, first test whether any special protection is necessary at all.
- Keep town fast travel a distinct, visibly safe action. Do not make field gates inherit all its arrival rules.

### One population budget around the player

Resident enemies and incoming pursuers share the active encounter budget. If both sides of a border contribute new spawns, their contributions must sum to one budget, not two complete directors. Existing pursuers consume capacity before new enemies are added.

Do not delete enemies visibly to meet a cap, or let distant pursuers reserve all capacity forever. Retire genuinely escaped enemies through the disengagement rules. Shared budgeting does not require simulating or rendering every map simultaneously.

Terrain should communicate a passage naturally. A choke can be a useful tactic; it is not an anti-camping guarantee. Never add a maximum-difficulty/minimum-reward strip.

### Ordinary enemy states

1. **Engaged:** can pursue through a connected gate while near enough and actively involved in combat. Preserve health, speed, damage, statuses, attack cooldowns, origin, and reward provenance.
2. **Disengaging:** after genuine distance/time separation or exceeding its territory limit, telegraph retreat. Stop its attacks and make it unable to take damage during the reset. It recovers and returns or retires off-screen. A player cannot keep it indefinitely half-engaged by firing from unreachable terrain.
3. **Returned/retired:** restore an appropriate resident state or remove the actor without a death event or reward. A real kill before disengagement always grants its proper reward, on either side of the border.

Try a small number of nearby pursuers and a short pursuit extension first. Values such as 6–10 seconds or roughly one screen beyond a gate are experiments, not shipped rules. Tune around actual movement speed, reachable terrain and screen size.

Ensure disengagement is visible before damage immunity begins; avoid a surprise invalid hit at an invisible line. Preserve a short opportunity to finish a legitimate close fight. Exact grace timing needs playtesting.

### Implementation constraints

Each map uses its own coordinates. Transfer through the paired gate with an explicit position/direction transform, a walkable landing location, and believable arrival timing. Do not copy the old map's coordinates into the new one.

Separate `originRegion`/encounter ownership from current map ownership. Existing `e.region` already owns boss-clear accounting; do not overwrite it simply because an actor moved.

Remove a transferred actor from the cached source list before adding it to the destination or a pending-arrival queue. Cancel or redirect pending arrival on a rapid return, and preserve identity through A → B → A. Transfer/cancel owned hazards deliberately; restoring a cached projectile must not produce a duplicate attack or an unavoidable instant hit.

`relocate` is not a pursuit system. Its current purpose is off-screen recovery of stuck/distant enemies around the player. It must not teleport a disengaging actor back into combat forever. Exclude returning actors and preserve map ownership.

Town is an explicit sanctuary. Pursuers should turn back at its boundary, and the player should not damage them from safety. Walking into town is allowed; harmless boss damage from inside town is not.

## 7. Bosses and objective commitments

Ordinary bosses belong to an encounter area, not the entire realm. Use a clearly indicated arena plus a reasonable pursuit margin. A short retreat within that margin is normal combat.

After actual disengagement:

- Give a brief, legible grace period if recovery is still possible.
- If abandonment completes, restore the boss to full health, reset its phase and combat timers, and clean up its summons and hazards.
- Do not award partial boss-clear credit, recreate loot, or replay an already claimed reward.
- Preserve unrelated exploration and completed objectives.
- Do not restore a committed objective's deadline just because its boss healed.

Crossing an arbitrary region line is not itself the reset trigger. Territorial separation and encounter participation are. If the player returns before grace expires, the same fight continues; after reset it is a new attempt at the same encounter, with the reward ledger preserved.

If an explicit attempt deadline expires, the attempt fails and can later be restarted under its normal rules. A restarted attempt may receive a fresh attempt timer, but it restarts its unfinished progress and cannot reproduce previously paid farming rewards. This differs from preserving boss damage while refreshing a timer.

Reserve an unrelenting hunter for an authored curse or optional high-reward event with visible escape/completion rules. Do not attach one to ordinary indecision or exploration.

## 8. State persistence and rewards

| State | Leave/re-enter a zone in the same expedition | Genuine encounter abandonment | End expedition |
| --- | --- | --- | --- |
| Lit beacons / opened route / taken chest | Preserve | Preserve | Follow existing run/meta rules |
| Completed local objective | Preserve completion and claimed reward | Preserve | Bank/persist according to its existing contract |
| Unfinished defence or boss | Continue through brief retreat | Reset unfinished combat state | Reset run state |
| Boss HP / phases | Preserve while engaged | Full reset | Reset |
| Ordinary mob HP | Preserve while engaged / transferred | Recover on signalled disengagement | Reset |
| Dropped pickups | Preserve identity, value and collected state | Do not duplicate or revalue | Follow existing run rules |
| Regional pressure | Preserve; initially pause while absent | No free reset | Reset for fresh run |
| Attempt reward budget | Preserve | Preserve across retries this expedition | Reset for a new expedition, unless intentionally persistent |
| Waypoint discovery / established story state | Preserve | Preserve | Preserve according to current save rules |

“Exploration persists; combat resets” applies to the relevant state, not indiscriminately to every field. Some current story milestones persist immediately; others require banking. Preserve those contracts and save compatibility. Do not reset every enemy every time a map is unloaded.

### A bounded reward budget for retryable fights

Example: a shrine defence has 60 XP in wave rewards plus a 100-XP completion reward. These numbers are illustrative.

- First attempt awards 40 wave XP, then the player abandons it.
- The next attempt can award only the remaining 20 wave XP and the unclaimed completion reward.
- A completion reward is claimable once per expedition, even after leaving and returning.

The budget covers XP actually created, including outstanding gems. Otherwise a player can leave gems on the ground and reproduce the same reward. Also audit coins, healing, acorns, kill-based banking, and on-kill effects from repeatedly spawned event mobs. Suppressing gems alone does not close every retry reward loop.

Explain depleted event rewards through the event's presentation if players can repeat it. Ordinary ambient enemies retain their ordinary drops. Natural respawning during normal play is not the same as recreating an identical reward on every boundary crossing.

## 9. XP and the incentive to advance

### Reward origin, not standing position

Proposed ordinary-enemy pipeline:

```text
enemyBaseXP = archetypeXP × authoredRewardTierMultiplier
gemBaseValue = enemyBaseXP × outlevelFactor(heroLevelAtKill, enemyRewardPar)
creditedXP = gemBaseValue × normalPlayerXPBonus
```

Enemy reward tier and par belong to the spawned enemy's origin/content band. A Woods outskirts enemy need not have the same reward tier as an interior elite. Summons must inherit an explicit source; they must not adopt the zone beneath the player accidentally.

Freeze the base gem value at death and carry provenance with it. Apply the ordinary player XP bonus once, under a documented consistent policy; the current game applies that bonus at pickup. No step uses the player's current region as an XP multiplier. Preserve fractional XP or use unbiased rounding so small rewards do not accidentally become zero or round up into a farm.

Example: a Woods elite produces a 12-XP base gem for a given hero. Killing it just inside the Meadows still produces the same gem. Pulling a Meadows slime into the Woods does not increase its value. Picking up an old gem after walking elsewhere does not upgrade its tier.

### Prototype diminishing-return curve

Let `par` mean the upper hero level this enemy's reward band is intended to support, not a combat stat that follows the player.

| Hero level relative to reward par | Example XP factor |
| --- | ---: |
| Up to par + 2 | 1.00 |
| par + 3 | 0.50 |
| par + 4 | 0.20 |
| par + 5 | 0.05 |
| par + 6 and above | 0.02 |

This combines useful preparation headroom with a sharp drop. It is a candidate curve only. A positive floor still allows indefinite grinding; do not describe it as a hard level cap or guarantee that grinding can never win. If safe area damage still makes the floor too efficient, tune rewards, density and appropriate-content accessibility together before adding a hard cap.

Provide a short, understandable low-XP indication. Do not grey out the entire XP bar as if all sources were exhausted while useful enemies and objectives remain available nearby.

### Balance advancement over time

Measure both combat XP/minute and total route XP/minute. Travel, picking up gems, deaths, retries, objectives, chests, and extraction affect the player's actual route choice. Compare the same build and unlock state across strategies.

Initial hypothesis: for a capable player, appropriate content should offer around twice the useful advancement rate of thoroughly outgrown ambient farming. This is a directional target, not a universal acceptance threshold. A struggling player may rationally accept slower, safer preparation.

Do not solve only XP while allowing low-tier coins, acorns, on-kill healing, or banking bonuses to dominate total progression. Audit those alongside XP; apply separate changes only when observed results justify them.

### Current XP arithmetic

The first threshold is 8 XP. After reaching hero level `L`, `levelUp` sets the next threshold to `floor(8 + 5L + 0.9L²)`. Calculating the actual thresholds gives:

| Reached level | Cumulative XP from level 1, without free levels |
| --- | ---: |
| 10 | 544 |
| 15 | 1,539 |
| 20 | 3,311 |
| 23 | 4,841 |
| 26 | 6,781 |
| 28 | 8,326 |
| 32 | 12,083 |

For example, level 23 → 28 needs 3,485 XP. Across 500 kills with no other rewards or bonuses, that is 6.97 XP per kill. It says nothing by itself about kills per minute, survival, or build quality.

Budget XP for an interval as `XP(exitLevel) - XP(entryLevel)`, then account for actual sources and bonuses. Do not derive a region multiplier directly from cumulative cubic growth. Growth levels and chest upgrades need separate accounting.

Large objective rewards can exceed several level thresholds. The current `gainXp` processes one level-up per invocation. Preserve excess XP and ensure subsequent choices drain correctly without losing XP, overwriting a choice, or requiring an unrelated pickup to expose an already-earned upgrade.

## 10. Cleared zones and the feeling of becoming strong

Keep enough ordinary enemies that returning players can enjoy their stronger build. On clear, stop the quest countdown and further escalation; do not leave an invisible global time multiplier increasing the zone forever.

A settled zone can retain patrols and roaming packs while retiring event waves and boss hazards. Do not empty the whole region automatically, and do not promise that every resident's current combat state will be rewritten instantly. Avoid healing or abruptly changing visible enemies merely because a clear flag flipped.

Exact settled population and pressure level require a playtest. Fable's proposal to preserve all population values is a useful starting comparison, but a late-night population may be too dense for a comfortable return route. Measure it against a modest settled population rather than choosing either extreme categorically.

Ensure the clear reward outweighs the lost farming opportunity, so delaying the boss is not the optimal economy. Returning for exploration, resources, or fun remains legitimate even when XP is low.

## 11. Examples of the intended play

### A. Curious first visit

Pip enters the Woods from the Meadows, sees a new ranged enemy, and retreats with two pursuers. They keep their identity and follow through the trail. He defeats one in the Meadows and receives its proper reward. He escapes the other; it visibly disengages and recovers. Meadows enemies elsewhere remain Meadows enemies. No permanent Dread penalty was applied.

### B. Camping at the Fallen Oak

Pip fights near the boundary for a minute. Resident enemies and pursuers share one population budget. His weapons work normally. Walking across does not heal him, refresh protection, restart waves, or alter gem values. If his build handles this terrain well, he can stay. He gets no main-objective progress from standing there and eventually outgrows these enemies' XP.

### C. Preparing for the Woods

A player earns a couple of useful upgrades in the Meadows before moving on. This is allowed. Once they outgrow the Meadows reward band, its XP declines sharply, while the Woods outskirts and interior provide a better route to the next upgrades. Test the whole route: ten extra minutes in the Meadows should not routinely beat entering the Woods earlier at an appropriate build.

### D. A deliberate Woods defence

The player finds a ruined shrine. Activating it clearly starts a defence. A prototype might require 60 seconds holding the clearing within a 100-second attempt deadline, with three escalating wave compositions. These are illustrative timings, not a replacement for a named existing quest.

Progress accumulates only while the player contests the clearing. Briefly stepping out stops progress while the deadline continues. Leaving the encounter for more than a short grace period abandons it; remaining out for the deadline also fails it. Both rules use active simulation time and follow the attempt across map transitions.

Returning after abandonment restarts unfinished defence progress. Previously paid wave rewards remain paid. Completing the defence grants the remaining completion reward, retires its hazards, and leaves the shrine restored for the expedition. Unrelated beacons and chests were never reset.

### E. Retreating from the Hollow Oak

The player leaves its territorial encounter after dealing half its health. During a short grace period, re-engagement resumes the same fight. Full abandonment visibly resets the Oak to full health and removes its encounter hazards. The player cannot hide in another map, reset a deadline, and resume at half health. They can go prepare and attempt the fight again.

### F. A fresh Woods departure

A newly discovered waypoint takes a fresh, minimally upgraded hero to an outskirts preparation route. The route must support reaching a viable interior build without first returning to the Meadows. An experienced hero arriving with an existing build moves through this preparation faster. The boss is not automatically scaled to either hero's level.

## 12. Longer zones and boss balancing

Later zones can contain more substantial objectives and longer expeditions, with recovery and exploration between fights. Do not require passive waiting just to satisfy a minimum survival time. A powerful build or skilled route should finish faster unless holding time is the explicit purpose of an objective.

Illustrative targets to investigate:

| Content | Main route duration | Boss fight at intended build |
| --- | --- | --- |
| Meadows | 6–8 minutes | 45–75 seconds |
| Woods | 9–12 minutes | 60–100 seconds |
| Later region | 12–16 minutes | 90–120 seconds |

Route durations must be labelled as fresh-start or continued-build measurements. Do not add every row into an assumed nine-zone expedition or confuse route duration with a deadline. The target for later bosses may prove too long; phase variety and playtests decide.

Initial health estimate: `bossHP ≈ expected effective DPS × desired fight duration`. Effective DPS includes resistance, misses, dodging, range and attack uptime. Then test actual fights against several plausible builds.

No universal priority order such as “spawn rate, then HP, then damage” is guaranteed. Density can both increase danger and feed area attacks, healing and XP. Tune composition, spatial pressure, elite frequency, damage, health, and safe movement opportunities together. Avoid growing speed until ordinary walking becomes an unavoidable loss.

Use at least a weak-but-viable build, an expected build, and a strong synergy build. Look for meaningful differences, not equal completion times. Good synergy should pay off, and a less efficient legal build should not be automatically impossible.

## 13. Implementation sequence

### Phase A — baseline and narrow transition fixes

1. Read repository instructions and current diffs. Preserve unrelated work.
2. Reproduce repeated crossings using walking and interaction inputs; record invulnerability, HP, outgoing damage, spawn scheduling and region state.
3. Remove refreshable walking-arrival protection or introduce a truly neutral transition pause if required. Keep existing earned protection and town travel behaviour coherent.
4. Make ordinary enemy/boss time scaling consistently local using an explicit region-time accessor. Audit speed, damage, summons and caps as well as HP.
5. Keep current exploration persistence and inactive-region pause semantics. Rebuild the generated demo and run focused travel/combat checks.

This phase does not implement the entire pressure/objective redesign.

### Phase B — observe the economy

Add a suite `tests/runtime/zone_econ.cjs` on `tests/harness.cjs` (see `tests/README.md`) or equivalent. Capture a baseline before new reward curves, then compare candidate reward bands and diminishing returns. Start with Meadows and Woods. Do not invent finished multipliers for nine regions.

### Phase C — pursuit and border continuity

Introduce explicit enemy ownership, pursuit states, transfer bookkeeping, arrival timing and shared population accounting. Include projectiles/hazards, rapid returns, and sanctuary behaviour. Keep ordinary travel usable throughout.

### Phase D — one explicit interior challenge

Implement one prototype objective with participation, deadline, abandonment, reset and reward-ledger rules. Reuse an appropriate location or clearly separate a temporary prototype from existing story quests. Avoid silently changing current camp, lodge, book, or recruitment requirements.

### Phase E — progression and completion flow

Compare fresh starts and continued builds. Decide the number of meaningful upgrades per expedition, the point of build completion, settled-zone behaviour, and whether boss completion should permit continued exploration before banking. Preserve existing clear rewards and story/save semantics.

Only then extend progression to more zones or introduce later evolution stages. Revise historical docs alongside actual behaviour changes rather than marking this proposal as built in advance.

## 14. Measurement and acceptance

Existing infrastructure:

- [tests/harness.cjs](../../tests/harness.cjs): runs real source in a Node VM with a silent canvas and isolated save behaviour.
- [tests/runtime/world_travel.cjs](../../tests/runtime/world_travel.cjs): connected travel, state preservation, waypoint/save checks.
- [tests/browser/world_travel.cjs](../../tests/browser/world_travel.cjs): real Chrome movement, map UI, travel and banking.
- [tests/runtime/run_reset.cjs](../../tests/runtime/run_reset.cjs), [tests/runtime/woods.cjs](../../tests/runtime/woods.cjs), [tests/runtime/boss_intro.cjs](../../tests/runtime/boss_intro.cjs): useful focused regressions.
- Quest/story suites under `tests/runtime/` and `tests/browser/`: select those affected by the change.
- `window.__MS.tick`: advances simulation and randomly selects upgrades; stops on several completion/menu states. It is not a complete route-playing agent.

For implementation, run `npm run check` (bundle + every runtime suite) and `npm run test:browser` for the Chrome suites affected. Confirm available runtimes and browser dependencies rather than assuming a package installation is needed. No gameplay checks were run merely to create this document.

### Economy matrix

Vary region/area, hero, real build, permanent unlock state, run level, local pressure, route strategy and random seed. A zone × level table alone is insufficient because level does not specify equipment or skill.

Record:

- XP produced and XP actually collected per active combat minute.
- XP and meaningful upgrades per total route minute, including traversal and retries.
- Kills/minute, health lost, deaths, escape success and resource consumption.
- Objective completion time and success rate; boss fight duration by build.
- Coins/acorns and banked rewards per route, including failures.
- Population, pursuer count, boundary crossings, and simulated time.

Compare direct Woods progression, modest Meadows preparation, prolonged easy farming, border camping, repeated encounter abandonment, fresh Woods starts and return visits after a clear. Repeat over recorded seeds. Report distributions and failures; do not select only successful runs or count post-death time as surviving gameplay.

Control build choices explicitly or log them. Use realistic routes for economy claims. Warping, invulnerability, disabled spawning and artificial HP are useful for isolated invariants, but results from those fixtures do not establish survival or route balance. The existing autopilot can get stuck in authored corridors.

### Required behavioural checks for the relevant phase

| Scenario | Expected result |
| --- | --- |
| Repeated walking/interaction crossings | No new protection, health, reward, cooldown reset or renewable spawn grace |
| Existing hit invulnerability crosses a gate | Its remaining duration is preserved without refresh |
| Injured ordinary enemy follows through a gate | One actor, same origin/stats/HP/status, one eventual reward |
| A → B → A before pursuer arrival | No copied actors, orphaned arrivals, duplicate hazards or lost ownership |
| Equivalent enemy dies on either side | Same reward at the same hero/build state |
| Distant ranged attacks during disengagement | Cannot safely reduce a resetting enemy's HP |
| Boss fully abandoned and revisited | Full HP/phase reset; no duplicated reward or free retained damage |
| Partial objective abandoned repeatedly | No repeated completion reward or replenished wave reward budget |
| Departure with lit beacons and collected chest | Exploration state remains intact on return |
| Leave local pressure 120s; spend 60s elsewhere | Returns at 120s local time under initial pause policy |
| Visit a harder region and retreat | Earlier region baseline does not rise because of deepest tier reached |
| Leave an active timed challenge | Progress stops; deadline/grace follows its explicit rules across maps |
| Enter town during a hostile commitment | Encounter is abandoned; sanctuary cannot provide free offensive damage |
| Receive XP spanning several levels | Remainder and all earned choices are preserved |
| Fresh start at each supported departure | A legal minimum-unlock build has a viable preparation route |
| Save/reload, separate files, fresh run | Existing discovery/story contracts preserved; run-only ledgers reset appropriately |

Passing these checks establishes mechanics, not fun. Manual play should confirm readable pursuit, understandable abandonment, satisfying return visits, and that longer objectives remain interesting.

## 15. Open decisions and continuation instructions

Highest-value unresolved decisions:

1. How many regions and minutes should a normal expedition span before extraction?
2. Should post-boss play allow a non-blocking bank/continue choice, and how should it coexist with current forced-home story moments?
3. Which existing or new location should host the first explicit timed challenge?
4. How much regional ambient escalation remains after objective-based pressure is introduced?
5. What are the reward bands for outskirts and interiors, and where should diminishing returns begin?
6. What meaningful growth remains after the current build is full?
7. How much population should a cleared region retain, and what is its settled pressure?

For further design work, resolve the expedition-length/build-budget question and play through both supported starting routes. For implementation, begin with Phase A and measurement. You do not need to settle all seven questions to fix arrival protection and inconsistent time scaling.

Suggested instruction to a continuing model:

> Read `docs/proposals/OPEN_WORLD_PROGRESSION.md`, repository instructions, and the current travel/combat code. Treat the document as a proposed direction, not completed implementation. Reproduce the transition-protection issue and verify local/global scaling. Implement a narrow first slice with focused regression coverage, preserving saves, story progression, town access and exploration state. Establish an economy baseline for Meadows and Woods before selecting final XP factors. Report observed results separately from hypotheses, and identify any remaining decision that materially changes expedition structure.

The first successful prototype should demonstrate that travel is useful, exploration is welcome, and completing appropriate challenges advances the character more effectively than exploiting a boundary. It does not need global Dread, a permanent hunter, nine tuned regions, or a fully simulated seamless realm.
