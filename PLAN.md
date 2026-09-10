# Meadow Survivors - master plan

The one page that says what is being built, in what order, and who decides what. Updated by Claude
at the end of every working session. Detailed designs live in `docs/`; this file only orders them.

## Who does what

| Who | Owns | Does not do |
|---|---|---|
| **Astra** (ChatGPT) | Aesthetics: visual direction, palette, critique of every sprite, tile, map and screen, mood and colour scripts per region, silhouettes and personalities of new creatures, what "finished" looks like | Code, map data, gameplay numbers, tooling |
| **Claude** | Everything else: this plan, code, art pipeline, map composition, gameplay, tools, docs; writes every prompt for Astra and executes every decision Astra makes | Overrule Astra on looks |
| **Sebastian** | Shuttles prompts and replies (`python tools/astra.py copy` / `reply`), plays the game, has the final say on everything | |

The hand-off protocol and its tooling are in `astra/README.md`.

## Where we are (2026-09-10)

Region 1 (Castle Lumen, the Outer Ward, Willow Meadows, 176x100 tiles) is composed, drawn, wired and
has had two polish passes. The run loop, extraction choice, 12 weapons with evolutions, shrine
economy, bestiary and debug harness are built. 162 sprites. Nobody has played region 1 through by
hand yet. The landscape pass moved terrain to a softer palette than the actors use; that split is
undecided. The project is now under git (baseline commit 2026-09-10).
First playtest notes (2026-09-10) fixed the same day: the Ward HUD showed the run's 0 acorns instead
of the bank, and the Duplicator was rolling on level-ups; it is now vault treasure only.
Second round the same day: the Star Sword now cuts at the nearest beast, reaches 20 px and
melee hits stagger non-boss attacks (see the session note at the end).

Status tags: **DONE** shipped and checked; **DOING** in progress; **NEXT** queued in order;
**LATER** written down only; **WAIT(x)** blocked on x.

## M1 - Region 1 finished, not just playable

The bar: someone who has never seen the game watches thirty seconds of Willow Meadows and wants to
play it. Everything in M1 is judged against region 1 only.

| # | Task | Owner | Status |
|---|---|---|---|
| 1.1 | Visual audit of region 1 from eleven game-screen panels plus the whole map (prompt `001`) | Astra | WAIT(reply) |
| 1.2 | Decide the landscape-versus-actor palette split (prompt `002`) | Astra | WAIT(reply) |
| 1.3 | Apply the 1.1 fix list and the 1.2 decision to `art/`, `tools/regions/meadow.py` and `game.js`; re-render; second review round | Claude | WAIT(1.1, 1.2) |
| 1.4 | Real in-game frames (title, Ward with HUD, a fight, level-up, shrine menu) captured through `tools/serve.py` into pack `001`; a dedicated UI audit prompt follows once `001` is answered | Claude then Astra | DOING |
| 1.5 | First human playtest of region 1 with the checklist in `astra/README.md` (arena width against real crowds, corridor widths, the 7:00 clock, the walk to Kingshill) | Sebastian | NEXT |
| 1.6 | Tune from 1.5: spawn density per room, clock, boss HP; keep the difficulty philosophy (deaths expected, do not soften) | Claude | WAIT(1.5) |
| 1.7 | Regression harness: extend `tools/check_meadow_runtime.cjs` with a headless run (N ticks, level-ups, boss kill, both choices) that fails on any error; run it before every commit | Claude | NEXT |
| 1.8 | Atmosphere pass: Astra writes the colour script (dusk grading, light layer, emissive letters, particles, hitstop); Claude implements in the renderer | Astra then Claude | LATER |

## M2 - Two regions in one world

| # | Task | Owner | Status |
|---|---|---|---|
| 2.1 | Whispering Woods art brief: what makes a forest region read differently from the meadows' forest edge; landmarks, enemies, boss silhouette (prompt `003`) | Astra | WAIT(reply) |
| 2.2 | Engine: the world holds several regions; `buildWorld` loads every `demo/regions/*.json`, gates connect them, each region keeps its own clock and pool; travel through the Fallen Oak | Claude | NEXT |
| 2.3 | Compose Whispering Woods in `tools/regions/woods.py` to the brief; render; Astra reviews the composition before any tile is drawn | Claude then Astra | WAIT(2.1) |
| 2.4 | Woods tiles, landmarks, three enemies, the Hollow Oak boss (grids may be authored by Astra, built and previewed by Claude) | Astra + Claude | WAIT(2.3) |
| 2.5 | Wire the Woods: pool, clock, beacons, vault, waystone, camp, gate onward | Claude | WAIT(2.4) |
| 2.6 | Reedmarsh the same way (brief, compose, review, draw, wire) with the Marsh Hag | Astra + Claude | LATER |

## M3 - The southern realm

Haunted Hollow, Scorched Dunes, Lake Lumen with the Sunken Cathedral, Frozen Crown, Ember Peaks,
then Castle Lumen's interior as the endgame. One region at a time, same five steps as 2.1 to 2.5,
bosses in `docs/WORLD.md` order: Drowned Bishop, Cinder Wyrm, Hollow King; a frost hero for the
fourth card in the Hall of Heroes.

## M4 - Systems that deepen a run

More gate objectives (`kills`, `keys`, `survive nightfall`), the second evolution tier and passive
pairs, vault relics, a weekly seed with a tavern leaderboard. All in `docs/GAME_DESIGN.md` section 9.
Nothing here starts before M2 has two regions playable.

## Cross-cutting rules

* Commit after every completed task; never leave the tree with a broken build (`tools/build.lua`,
  `tools/export.sh`, `python tools/regions/meadow.py`, `node tools/check_meadow_runtime.cjs`,
  `python tools/build_demo.py` all pass).
* Every aesthetic decision goes into `astra/DECISIONS.md` with its prompt number before it is
  applied. If a decision breaks a hard rule in `docs/ART_DIRECTION.md`, the rule is amended in the
  same commit.
* `README.md` contents list and `docs/` stay current; `PLAN.md` status tags are updated at the end
  of every session.
* Nothing goes into the game without a render or screenshot being looked at first; nothing is
  called finished without Astra having seen it.

## Queues

**Astra** (in `astra/outbox/`, in order): `001` region 1 audit, `002` palette decision, `003`
Whispering Woods brief. Then: UI audit (1.4), atmosphere colour script (1.8), Woods composition
review (2.3).

**Claude** (next concrete tasks, in order): 1.7 regression harness;
2.2 multi-region engine; then whatever 001 and 002 unblock.

**Sebastian**: shuttle 001 to 003; play region 1 once with the checklist and write what happened
into `astra/inbox/playtest-001.md` (free text is fine).

## 2026-09-10 — Star Sword redesign (complete)

Pip now swings a visible silver sword through a directional arc, with swept collision and sequential upgrade cuts. Comet Blade is replaced by Star Sword mastery; silver/cyan trails and gold sparks/edge mark upgrades. Source art and exported sheet updated. Verified with the sword combat harness, existing meadow runtime checks, and browser captures of animation and upgrade states.

## 2026-09-10 — Star Sword feel pass (complete)

From playtest feedback. The sword aims at the nearest beast within auto-target range (260 px) and
falls back to the facing direction when nobody is near; the sweep mirrors so it always falls top to
bottom. Reach 17.5 -> 20 px (the trail follows; the blade sprite is where it was). Melee hits
(Star Sword, Vine Whip; `melee` flag in `WEAPONS`) stagger a non-boss beast out of a telegraphed
attack: the spiny's wind-up and roll (stunned 1.1 s, then it winds up again), the storm cloud's
bolt; bosses shrug it off (`interruptEnemy` in `game.js`, rules in `docs/GAME_DESIGN.md` section 3).
Verified: `tools/check_sword_runtime.cjs` covers the reach edge, nearest-beast aim and the stagger
through the real tick; `check_meadow_runtime.cjs` green; browser capture of a left-hand cut
cancelling a spiny's wind-up while the hero faces right. Astra has not seen the trail at the new
reach; it goes into the next in-game frames pack (1.4).
