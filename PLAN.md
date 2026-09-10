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
