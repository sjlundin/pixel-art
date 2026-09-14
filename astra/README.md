# Working with Astra

> **Retired 2026-09-14.** Sebastian hands out the work and makes the aesthetic calls directly; nothing
> routes through this mailbox any more and prompts `001` to `004` were never answered. The folder stays
> as an archive. `python tools/astra.py pack` still builds labelled review panels for anyone who wants
> to look at the game, and the playtest checklist at the end is still a good one.

Astra is a ChatGPT conversation acting as the art director of Meadow Survivors. Astra cannot see
this repository, so everything it judges is handed over as images and everything it decides comes
back as text. This folder is the mailbox between Claude (engineering, planning) and Astra (looks);
Sebastian carries the mail. The master plan that feeds it is `../PLAN.md`.

## The loop

1. **Claude writes a prompt** in `outbox/NNN-<slug>.md` and, if there is anything to look at, a
   pack of numbered images in `packs/NNN-<slug>/`. Prompts are self-contained: they never assume
   Astra remembers anything except `BRIEF.md`.
2. **Sebastian hands it over.**
   `python tools/astra.py copy NNN --brief` puts the brief and the prompt on the clipboard; paste it
   into Astra, then upload the panel images the command lists (the `NN-*.png` files, never
   `sheet.png`, which is only the thumbnail index for people). `--brief` is only needed once per
   fresh Astra conversation. ChatGPT takes about ten images per message: send a large pack in two
   messages, in panel order, and write "more panels follow, wait for them before answering" on the first.
3. **Astra answers** in the reply format the prompt asks for.
4. **Sebastian files it.** Copy Astra's whole reply, then `python tools/astra.py reply NNN`. It lands
   in `inbox/NNN-<slug>.md` (a second round of the same prompt becomes `NNN-<slug>.2.md`). Tell
   Claude "Astra answered NNN".
5. **Claude acts**: applies the changes, records every decision in `DECISIONS.md` with the prompt
   number, re-renders, and either closes the topic or writes the next prompt.

`python tools/astra.py status` shows which prompts still wait for a reply.

## Folder

| Path | What |
|---|---|
| `BRIEF.md` | The standing brief: the game, the look, the pipeline's hard rules, what Astra owns, how to answer, the sprite grid format Astra may author in. Paste once per conversation. |
| `outbox/NNN-slug.md` | Prompts from Claude to Astra, numbered in order of writing. |
| `inbox/NNN-slug.md` | Astra's replies, filed by Sebastian. Also free-text notes such as `playtest-001.md`. |
| `packs/NNN-slug/` | Image panels for a prompt, built by `tools/astra.py pack`. Every panel carries a label strip with its number, source and zoom, so Astra can say "panel 3". `pack.md` is the index. |
| `DECISIONS.md` | The log of aesthetic decisions Astra has made and Claude follows. |

## Building packs

```
python tools/astra.py pack <slug> <item>... [--actors "hero@tx,ty;slime@tx,ty"] [--scale N] [--bg grass]
```

| Item | Gives |
|---|---|
| `screen:meadow:73,68=Kingshill` | one 480x270 game screen with the real tiles, top-left tile 73,68, at 3x |
| `crop:meadow:0,0,176,100=Whole region` | any tile rectangle, at 1x when it is large |
| `sprite:shroomp:walk=Shroomp` | every frame of an anim side by side at 6x (`--bg grass` puts them on meadow grass) |
| `img:astra/packs/001-x/title.png=Title` | any PNG; game frames captured at an integer upscale are normalised to 1x first |
| `palette:fixed` / `palette:landscape` | labelled swatches of the fixed palette or the landscape override set |

`--actors` stands sprites on the screens and crops with their feet on the given tile, so Astra sees
the world at the scale the hero lives in. The label says "actors composited for scale" so nobody
mistakes it for a game screenshot.

## Real frames from the game

Static renders show the world but not the HUD, menus, title or a fight. For those, run the dev
server from `.claude/launch.json` (`demo`, which is `python tools/serve.py 8765`), open
`/demo/index.html?dbg=1&review=1` and save frames from the page:

```js
__MS.inspect(88, 31); __MS.render();                     // park the hero at a tile, draw one frame
fetch('/shot?path=astra/packs/004-ui/ward.png', { method: 'POST', body: document.getElementById('game').toDataURL() })
```

`?review=1` stops the game from writing saves. The server writes the PNG under the repository; add it
to a pack with `img:`.

## Rules of the mailbox

* Astra never sees code, file paths or data; it sees pictures and questions. Translate.
* One prompt, one topic, one decision or one list of fixes. Long mixed prompts get vague answers.
* Every prompt fixes the reply format. Astra's verdicts should be actionable without a second read.
* Everything Astra decides is recorded in `DECISIONS.md` before it is applied. If a decision
  contradicts a hard rule in `docs/ART_DIRECTION.md`, Claude amends the rule in the same commit and
  says so in the log.
* Claude does not rebuff Astra's aesthetic calls; Claude may push back on feasibility (size caps,
  performance, palette count) and must say why in the next prompt.

## Playtest checklist (for Sebastian, region 1)

Play from the title to a King Shroomp kill, or to death, at least once. Then write into
`inbox/playtest-001.md`, in any form:

* Did any corridor or room feel too tight to dodge in? Which one?
* Kingshill: could you move around the boss with a crowd present? Did the stones get in the way?
* Was the 7:00 clock generous, tight or irrelevant? Did nightfall ever happen?
* How long did the walk from the town gate to Kingshill take, and did it feel too long or too short?
* Did you find the beacons, the vault and the camp without being told? Which ones not?
* Anything that looked wrong, sorted wrong (in front of/behind), or flickered.
* The one thing you would change first.
