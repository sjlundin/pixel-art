# Final stabilization acceptance — prompt 11

September 16, 2026, Codex. **The requested two-region journey is completable with ordinary
controls, including deaths, retries and durable Lanternrest banking. The slice is ready for an
unfamiliar-player acceptance session, not yet for content expansion.** MF-07 remains IN PROGRESS
because that human validation has not happened. No unresolved progression blocker was reproduced
in the requested journey. This is an informed, diagnostic-assisted agent playthrough, not a human
first-session pacing measurement or an unfamiliar-player study.

## Environment and evidence boundaries

Read the root/shared agent rules, architecture, game brief, GAME_DIRECTION, ART_QUALITY_GUIDE,
MUST_FIXES, QUALITY_REVIEW, testing instructions, current feature contracts and September 15–16
implementation/verification notes. Inspected the dirty `master` checkout and relevant implementation
and tests. The checkout already contained extensive tracked and untracked work from earlier sessions.
Preserved it; no staging, commit, reset, stash, branch, art regeneration or generated-page edits.

The journey used a newly launched Chrome process and fresh Playwright incognito context at the
invented origin `http://prompt11-ordinary.test`. Requests were fulfilled locally from the private
baseline game build and repository assets. Initial localStorage was empty. This environment cannot
write the user's normal browser profile or normal game origin. The final test storage export contains
only this isolated origin. The game used its native random stream: **no ordinary-play seed**.

All movement and interaction used real keyboard events (WASD/arrows, Enter, numbered choices,
R, M, J, P, H). No warps, injected progression/upgrades, artificial kills, invulnerability,
simulation ticks, speedup or in-game autopilot completed any journey segment. Read-only `__MS`
diagnostics supplied positions, collision routes, nearby enemies, ritual state, choices and saved
state. External movement helpers chose real key presses from these observations; those helpers
are assistance beyond an unfamiliar player and must not be hidden when interpreting success.
Combat, XP, drops, damage, purchases and quest completion remained the ordinary simulation.

Evidence: [event log](../../scratch/prompt11-play/events.json),
[partial keyboard/observation log](../../scratch/prompt11-play/ordinary-keyboard-log.json),
[helper source](../../scratch/prompt11-play/controller-source.txt),
[final saved state](../../scratch/prompt11-play/final-meta.json), and 167 PNG captures under
`scratch/prompt11-play/`. The key log starts partway through the journey and is not a complete replay.
Screenshot names were written while playing: some optimistic labels precede actual completion.
Use recorded state, not filenames, as proof. In particular `candle-complete`/`candle-reward-claimed`
do not prove the reward; `125-gateway-chest-reward.png` on expedition 10 does. The initial title after
reload has no selected file; verification uses the subsequent selected File 1 state. Some captures
lag one rendered frame; saved state plus subsequent screenshots establish the final banking result.

## Ordinary journey and active-play record

Times below are expedition `G.time`, rounded to seconds, excluding town preparation, paused maps,
journals, menus and tool pauses. Total across 11 ended expeditions: **23:43.511** active simulation.
This includes some idle time while managing tools. Frequent diagnostic pauses, occasional active
tool delays and external route assistance make it unsuitable as a human completion-time estimate.

| Expedition | Milestones and meaningful build decisions | Outcome / observed cause |
| --- | --- | --- |
| 1, Pip | Met Tam in town; accepted map and farm lead. Completed Q/E/R/Q guide after initially pressing R too early. Sword 2 at 0:25. Morrel accepted 0:38; farm beacon 0:42; river beacon 0:52. | Death 0:54, level 2, 1 acorn banked. Backtracking into the river-path crowd. Initial wrong approach outside the town wall and northern farm/hedge detours. |
| 2, Pip | Acceptance remained; physical beacons reset. East beacon 0:12; Boomerang at 0:49; farm 0:54. | Death 1:05, level 2, 2 acorns. Western rock/corner detour into enemies; did not reach the third beacon. |
| 3, Pip | Tried building power in the Kingshill clearing; Sword 2 at 0:20, already hurt. | Death 0:26, level 2, 1 acorn. Early crowd contact during kiting. |
| 4, Pip | East 0:12; Super Star 0:58; Fireball 1:34; Heart Container 1:42 (HP 2→3, maximum 6→8). | Death 1:45, level 4, 4 acorns. Northern farm approach crowded; misleading Heart Container heal copy observed. |
| 5, Pip | Farm 0:33; Fireball 0:38; natural hearts restored health; river 1:00; Boomerang 1:02; Fireball 2 at 1:38; final east beacon 2:04. | Death 2:06, level 4, 7 acorns, while trying H recall at 1 HP before its three seconds elapsed. Completed beacon milestone persisted. |
| 6, Pip | Journal said READY despite unlit physical beacons. Returned to Morrel and completed at 0:36; chose Go Home. Spoke to Morrel by the town fountain for Kingshill lead. | Safe return, 1 acorn. Permanent rescue and next-departure tonic confirmed. |
| 7, Pip | Tonic gave maximum 8 HP. Accepted Violet at Kingshill 0:06. Rerolled first choice for Boomerang at 0:15; Sword 2 at 0:57; Boomerang 2 at 1:20; Potion at 1:31 restored 8 HP; Boomerang 3 at 1:40 and 4 at 2:13. Circling the arena killed King around 2:39; Violet saved by journal check 2:40. | Death 2:42, level 7, on the return route at 1 HP. 79 acorns banked including clear reward; rescue, clear and Pip mastery survived. No repeat rescue required. |
| 8, Violet | Accepted Violet's town lead and chose her. Bought Armor 1 (26), Cooldown 1 (18), Might 1 (18), Luck 1 (14), leaving 19 acorns; maximum 6 HP. Whetstone 0:50; rerolled for Magnet 1 at 1:03. | Death 1:10, level 3, 4 acorns. Failed bridge/road approach to Alder; helper corner stalls/dodging contributed. This was not a ritual attempt. |
| 9, Violet | Reached Alder 0:53 at full 6 HP with starter Fireball. First ritual flame exhausted after 2:09 of ritual time; alive, could retry. Fireball 2, Sword 1 and Potion earned. Second attempt began about 3:05 expedition time; flame exhausted after 3:10, still alive. Whetstone and Sword 2/3 earned; collected recovery hearts, Hourglass and a bomb drop. Third attempt began about 6:21; earned Super Star, Potion, Sword 4, then Fireball 3. Completed the full 4:30 ritual, with late flame recovering from 14% to 90%. | Death 10:57, level 12, 51 acorns, immediately after successful ritual during an unintentionally unpaused tool interval. Powered-gateway milestone survived; chest was **not** claimed in this expedition. Two failed candles were recoverable failures, not deaths. |
| 10, Violet | Returned to powered gateway; claimed chest at 0:28: free Duplicator rank now, permanent pool/route unlocked. At 0:36 chose Duplicator 2. | Death 1:03, level 2, 12 acorns. Westward route crossed Kingshill and accidentally woke King again; substantial damage followed. The destination was not reached despite the capture label. Reward/pool persisted, temporary ranks reset. |
| 11, Violet | Bought Armor 2 (52), Haste 1 (14), Magnet 1 (10), leaving 10 acorns; maximum 8 HP. Farm road avoided Kingshill. Woods entered by 0:30; Lanternrest offer 0:33 at 6 HP; Sword at level 2, 0:54. Six camp guards defeated by 1:00. Restored camp 1:01 and chose Go Home. | Safe return and 1 acorn banked. Camp secured without a Woods clear. Real browser reload, File 1 selection and map inspection retained progress. |

Deaths total **9**; both safe returns and every death produced a usable fresh expedition. Specific
final attacking enemies cannot be assigned reliably from intermittent captures; crowd contact,
route mistakes and the post-ritual idle interval are observed circumstances, not invented hit
telemetry. Some individual HP losses were hard to attribute amid overlapping actors/canopy.

After reload: File 1 displayed 11 runs, 1 land charted, 1,174 kills, longest 10:57 and 11 acorns.
Violet remained selected with Fireball 1, no temporary passives and 8 maximum HP. Armor 2 and the
five other purchased ranks, Morrel/Violet milestones, gateway reward, Duplicator pool, Woods
waypoint and `camps.lanternrest=1` remained. No Woods clear was falsely awarded. Post-reload travel
from the new camp was not played; persisted camp state and its map entry were checked, with
starting there covered separately by automated story tests.

## Handoffs and experience assessment

| Handoff | Action/destination and world/map/journal agreement | Threats, reward lifetime and next outing |
| --- | --- | --- |
| Tam → Morrel | Named western road/farm, quest marker and local route agree. Guide steps recover after a wrong key. Farm fences and approach angles caused real detours. | Early contact damage is serious before a build develops. Map ownership and quest acceptance survived retries. The first outing has a concrete person to find. |
| Morrel → beacons → Morrel | Three locations agree with map. After all three, READY hand-in correctly survives death, but old journal text falsely described currently lit flames; fixed below. | Incomplete physical lighting resets. Full milestone remains. Low-health recall needs an actual safe interval; it is not an instant escape. Return offer clearly opens the town handoff. |
| Town Morrel → Violet / King | Fountain conversation, Kingshill journal and Violet's offer form a working chain. Intro pauses combat. | King silhouette and movement are identifiable; surrounding traffic remains dangerous. Potion and ranged upgrades materially changed survival. Rescue and clear survived death before reaching town. |
| Violet → Alder | Town conversation selects Violet and names southeast rune arch; map agrees. My bridge/controller detour impeded the first approach. | Starter Fireball alone was insufficient for my first two candle attempts. No numerical conclusion follows from an assisted run. Earned sword/area coverage, heals and movement made the third attempt viable. |
| Candle failure → retry → chest | Offer explains inside/outside flame, damage and retry. Alder restarts a failed flame without reaccepting the quest or erasing the build. Completion and chest are distinct steps. | Canopy sometimes hid the hero, fixed below. Powered milestone survived post-completion death, allowing chest recovery next outing. Chest explicitly distinguishes temporary rank from permanent pool/route. |
| Chest → Fallen Oak → Lanternrest | Map/journal point west and name Lanternrest. A direct route across Kingshill woke its boss; farm road succeeded. This is a navigation hazard, not a reproduced locked route. | Gift rank disappeared after death as promised; pool persisted. New zone has a meaningful six-guard objective before its guardian clock. Camp offer and return choice explain safe-home banking. |
| Lanternrest → home → reload | Restored stone offers return. Camp is separate from Woods clear. File selection and map agree with saved camp. | Temporary build reset; durable progress remained. Lodge/Fern and Hollow Oak provide subsequent objectives, but were not completed in ordinary play in this acceptance scope. |

Interruption record: map/journal/pause/reading screens stopped combat; upgrade selections required
deliberate choices and restored play. King introduction paused danger as described. Pausing between
tool calls was generally reliable; the post-ritual delay was my failure to pause, not evidence of a
focus or menu defect. External route heuristics sometimes oscillated at corners; switching to
shorter key presses recovered. Those stalls are not attributed to the game's route finder.

## Confirmed fixes and bounded revalidation

All three ordinary-play defects existed in the baseline snapshot, before this session's edits.

1. **Heart Container overstated its heal.** `data_weapons.js` now says `+1 max heart; heal half a
   heart`, matching unchanged +2 maximum HP / +1 HP. Actual offer selection regressions assert
   rendered copy, heal and passive rank in runtime `potion_slots` and browser `upgrade_rewards`.
2. **Beacon journal described flames that reset.** `ui_journal.js` now names the completed
   milestone and return destination. Runtime/browser `progression_contract` check saved credit,
   unlit retry flames and readable normal/compact journal text.
3. **Tall scenery hid the hero even outside a crowd.** `render_readability.js` extends the existing
   named-pose locator to overlap with foreground tall props using their production anchors/depth.
   Artwork, animation timing, collision and simulation are unchanged. Runtime checks cover all
   heroes under the ritual canopy, normal depth on open ground and unchanged game state during
   rendering. Browser scenery fixtures cover all three heroes, normal/compact, day/night and
   reduced motion. These are explicitly synthetic rechecks, not another ordinary ritual completion.

The documentation audit also found source-confirmed stale locked-departure copy in `ui_menu.js`
and `hub_menus.js`: fresh journeys now name Alder's candle/chest, while legacy saves retain their
old Violet lead. `story_progression` covers both reason branches. This optional legacy departure
panel was not a blocker encountered during the ordinary map route.

MF-11: locally marked historical grid/sealed-Ward/risk/backlogs in GAME_DESIGN and WORLD;
corrected current Luck, economy, Fern and debug API descriptions; retired recolor-only/16px hero,
emblem and uniform timing prescriptions in ART_DIRECTION; corrected Woods travel/entity retention
and FARM_STORY risk wording; refreshed README hero inventory and PLAN's check instruction.
README, AGENTS, CLAUDE, MAP, GAME_DIRECTION and the relevant current feature contracts route to
current rules. Historical records, old-save compatibility and unbuilt proposals remain preserved.
No source-comment instruction to seal the town or activate old risk remains; dormant legacy risk
branches/counters were intentionally retained, not promoted as current behavior.

## MF acceptance matrix

| Item | Final status and evidence reviewed/rerun |
| --- | --- |
| MF-01 | VERIFIED. `levelup.js` queue paths and upgrade_rewards runtime/browser: oversized/simultaneous/magnet XP, remainder, starting levels, rerolls/chests and fresh offers. Ordinary journey repeatedly selected earned rewards; synthetic tests establish exact counts. |
| MF-02 | VERIFIED. Consumed potion branch, potion_slots/upgrade_rewards: 0/3/4 kinds, repeats, cap, later offers and reserved ritual gift. Ordinary potions healed without occupying a slot. |
| MF-03 | VERIFIED. `run.js` shrine synchronization and preparation tests exercise all ranks/stats, actual effects, next departure, charges, hero/mastery compatibility. Ordinary purchased Armor and other ranks applied to the next outings. |
| MF-04 | VERIFIED by preparation runtime/browser: every regional clock once, travel/revisit/stock exhaustion, ritual excluded. No Sand Glass was purchased in ordinary play; do not claim otherwise. |
| MF-05 | VERIFIED by combat drop implementation/luck_drops: valid monotonic bands over all shrine/Clover combinations, boundaries, sweep kills and unchanged boss loot. Ordinary hearts/bomb recovery is observational support, not probability validation. |
| MF-06 | VERIFIED within tested storage/progression matrix. Current/legacy home/death/title/reload, discoveries and storage failure/recovery/file isolation reran. Ordinary deaths, reward recovery and real reload add end-to-end evidence; corrected beacon copy closes an observed wording gap. |
| MF-07 | IN PROGRESS. Pressure implementation/tests and the entire ordinary-control journey pass. Unfamiliar-player comprehension and unassisted pacing remain pending. |
| MF-08 | VERIFIED for browser keyboard/pointer/touch emulation and focus suites; ordinary keyboard journey passed. Physical mobile hardware and accessibility study not claimed. |
| MF-09 | VERIFIED for reviewed scenes, including this pass's canopy repair. Named hero bindings, production/menu/result views, 30/80/150 stress, night/reduced-motion and normal spawns inspected. Dense 150 fixtures remain crowded and do not prove every possible scene readable. |
| MF-10 | VERIFIED for tested normal/compact main flow, longest offers, rewards, journal/map/pause/results. Corrected Heart Container and beacon language. Small atlas labels and navigation learning remain human-test questions. |
| MF-11 | VERIFIED for current entry points and listed contradictory contracts. Historical snapshots are locally labelled; active feature/copy contracts reconciled, compatibility retained. |

## Automated checks and visual artifacts

All paths below are relative to the repository; reports include suite logs, snapshot SHA-256 and
individual screenshots. `scratch/` evidence is local/ignored, not committed durable CI storage.

| Run | Result / seed | Report |
| --- | --- | --- |
| Baseline `npm test` | 32/32, `meadow` | `scratch/tests/2026-09-16T08-14-20-078Z-ZWaSZo/index.html` |
| Baseline `npm run check` | bundle + 9 Python + 4 tooling Node + 32 runtime, `meadow` | `scratch/tests/2026-09-16T08-14-53-559Z-tYB7kf/index.html` |
| Baseline full browser / ordinary frozen build | 32/32, `prompt11` for automated tests only | `scratch/tests/2026-09-16T08-14-59-221Z-1hQaUt/index.html` |
| Focused fixes: combat_readability, upgrade_rewards, progression_contract | 3/3 browser, `prompt11-fixes` | `scratch/tests/2026-09-16T09-15-44-648Z-oDKfd8/index.html` |
| Full browser after core fixes | 32/32, `prompt11-final` | `scratch/tests/2026-09-16T09-18-56-401Z-xALfkI/index.html` |
| Final `npm run check` | bundle + 9 Python + 4 tooling Node + 32/32 runtime, `meadow` | `scratch/tests/2026-09-16T09-20-25-536Z-9Fwi3k/index.html` |
| After last locked-departure copy: story, ui_hierarchy, progression_contract | 3/3 browser, `prompt11-final-copy` | `scratch/tests/2026-09-16T09-20-46-731Z-ETatEh/index.html` |

No baseline check failed. An intermediate **new test setup** failed in story_progression by assuming
`menu('setout')` left a keeper menu open (it routes elsewhere). Corrected the fixture to exercise
the menu model directly; the final complete check passes. Intermediate failure report:
`scratch/tests/2026-09-16T09-18-58-472Z-UGWsrm/index.html`. No game regression was concealed as a
pre-existing failure. The full browser snapshot precedes only the last optional locked-departure
wording; final scoped browser and complete runtime checks cover that final source state.

Opened baseline, focused, full and final scoped HTML reports. Visually inspected contact sheets in
`scratch/prompt11-visual/` covering baseline all-hero ordinary/30/80/150 combat, night/reduced motion,
preparation, drops, gateway, hero states, progression, quest offers and storage warnings; final
controls, pressure, onboarding, UI hierarchy, all-hero menus/results, upgrade/potion copy, journal
and all 12 canopy fixtures. Also opened compact ritual/journal images at original size and ordinary
reward/reload milestones. Essential copy fits inspected panels; hero identity/feet remain visible
in repaired canopy views. Stress fixtures show persistent charge paths and dangerous congestion.
Screenshots alone do not prove a novice can interpret every warning.

## Remaining limits, recommendations and next milestone

**No known unfinished blocker in the requested journey.** Acceptance remains incomplete at MF-07's
unfamiliar-player gate. The observed nine deaths and two failed candles do not justify weakening
combat: diagnostic assistance, imperfect controller navigation, frequent pauses, one unseeded run
and tool-induced idle damage prevent balance estimates. No numerical balance changes proposed or
applied in this pass. Review future measured pacing separately from correctness fixes.

Subjective recommendations: observe whether players understand that completed beacon credit can
outlive its flames, find the farm detours, avoid waking King on the westward crossing, read candle
recovery under pressure, and distinguish Woods waypoint discovery from secured Lanternrest. The
six-guard camp provided a clear change of objective; later lodge/book/guardian journeys are outside
this ordinary acceptance scope. Audio quality, frame-time budgets, accessibility, physical touch
and unassisted combat learning were not comprehensively measured.

**Recommended next milestone: conduct and record an unfamiliar-player two-region acceptance
session, then fix only reproduced comprehension/interaction blockers before deciding on expansion.**

### Unfamiliar-player script — PENDING, not conducted

Use a separate temporary browser profile/origin with an empty save, current private build and normal
difficulty. Do not inspect or overwrite the participant's existing saves. Record build hash, input
device, viewport, prior genre familiarity, wall time, active time, choices and every death/retry.
Allow multiple sessions with the same isolated file; do not impose the agent's 23:44 as a target.

1. Say only: “Start a new garden, help the people you meet, and tell me what you think you should
   do next.” Let the player find Tam, use the map and reach Morrel without coaching.
2. Follow their beacon and rescue journey. At each handoff ask neutrally: “What will you do next,
   and where? What do you think you keep if you die?” Record the answer before any correction.
3. Let them pursue Violet, choose a hero/build and discover Alder's ritual. If they fail, observe
   whether they can identify the cause and retry. Never grant levels, kills, protection or warps.
4. After the chest, ask what changed now versus future expeditions. Let them enter the Woods,
   interpret Lanternrest, restore it and decide how to secure it using the game's instructions.
5. After a safe return, ask them to reload, find the saved progress and explain their next objective.
   Record confusion, dead ends, unnoticed damage, requests for help and task abandonment verbatim.

Pause the study if the player requests help; record any assistance and mark the corresponding
unassisted step incomplete. Death is not failure of the study. Passing requires locating the next
action, recovering from setbacks, accurately explaining reward lifetimes, and verifying secured
progress without developer instruction. Report observations separately from preferences and
balance proposals. Until this actually occurs, keep MF-07 IN PROGRESS and expansion on hold.
