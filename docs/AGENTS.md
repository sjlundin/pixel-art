# Working in this repository (for agents, several at a time)

Sebastian hands out the work and makes the aesthetic calls; agents build what is handed out. Several
agent sessions usually work in `C:/dev/pixel-art` at the same time, on different areas of the game.
These rules exist because concurrent whole-file writes have already destroyed two files here (PLAN.md lost 11.8 KB on
2026-09-11; `art/world/WINDMILL-FARM.md` was zeroed).

## Start of a task

1. `git status --porcelain` and `git branch --show-current` (expect `master`). Anything modified that
   you did not touch belongs to another session: do not revert, stage, stash or "clean up" it.
2. `npm test` (a few seconds). If it is red before you start, say so in your notes; do not fix
   someone else's failure in passing without telling them.
3. Read `docs/ARCHITECTURE.md` for where things live, and the design doc for the area you touch
   (`docs/design/`). Feature delivery notes live in `docs/features/`; `docs/proposals/` is not built.

## While editing

* **Patch by exact match.** Edit with targeted replacements (the Edit tool, or a script that asserts
  `text.count(old) == 1`). Never rewrite a whole file from a copy you read earlier in the session:
  another session may have changed it since. Re-read before you write.
* **Never hand-edit derived files**: `aseprite/`, `export/`, `demo/index.html`, `demo/regions/*.json`,
  the catalogs under `export/<pack>/`. Change the source and rebuild (`docs/ARCHITECTURE.md` section 2).
* **Keep fragments small.** New behaviour goes into the fragment that owns the concept (see the table
  in ARCHITECTURE.md); a fragment past about 300 lines is split at function boundaries.
* **Coordinate overlaps.** The shared checkout is normal for separate areas. Keep changes scoped;
  do not reformat unrelated files. Before a large move or an edit to a shared integration point,
  tell the other sessions through the coordination tools available to you.
* **Work on `master` in this checkout. Do not create branches or worktrees** unless Sebastian asks
  for one by name. Four branches and three worktrees at once (2026-09-14) left him unable to see
  where each agent was working or whether it was done; all of it was merged by hand. Broad or risky
  work is still done here, in small commits, announced to the other sessions, with the tree green
  between them. A branch Sebastian does ask for is fast-forwarded back and deleted the same day.

## Before you say something is done

* `npm run check` passes: the bundle parses and every runtime suite is green. Run the browser suites
  too when you touched rendering, menus, input or travel (`npm run test:browser -- <suite>` to focus,
  or omit the filter for all). Browser tests build a fresh private page automatically.
* For visible changes, open the printed `scratch/tests/<run>/index.html` report and inspect the relevant
  screenshots. Capturing an image is not visual verification. Use actual keyboard/pointer input for
  input changes; the debug API is useful for setting up the scenario. Reproduce random choices with
  `--seed <seed>` (printed on every run). Report the suite names, seed and artifact path.
* Art: you looked at the scaled preview (`tools/preview.lua`) or a region render
  (`tools/render_region.py`) or an in-game frame, and it meets `docs/design/ART_DIRECTION.md`.
  Nothing is "done" unseen.
* Docs: the README contents list, the relevant design or feature doc, and `docs/ARCHITECTURE.md` if you
  added a fragment, tool or folder.
* A session note in `docs/log/YYYY-MM-DD-<topic>.md` (see below). Nothing else needs a dated entry.

## Committing

* Commit only the paths you changed: `git commit --only -m "..." -- <paths>`. Stage newly created files
  explicitly first. Do not use a plain `git commit` in the shared checkout: it can include files another
  agent staged, even when you staged only your own paths. If another agent edited the same file,
  coordinate the commit; path selection cannot separate edits within a file.
  Never `git add -A`, `git add .`, `git stash` or `git commit -a` in the shared checkout: they sweep in
  other sessions' half-finished work.
* One logical change per commit, message in the imperative, body says why. End with the
  `Co-Authored-By` line the harness asks for.
* Leave the tree green. If you cannot finish, say exactly what is left and where.
* Do not commit `scratch/`, `node_modules/`, `demo/index.html` (all ignored) or a file you did not
  read: a NUL-filled file has been committed to history once already.

## Session notes

`PLAN.md` holds the milestones, the status tags and the cross-cutting rules. It is edited by exact-match
patches only (status tags, queues). Dated session notes go to `docs/log/YYYY-MM-DD-<topic>.md`, one
file per session, so concurrent sessions never write the same file. Say what was built, how it was
verified (which suites, which renders were looked at) and what is explicitly not done. Keep claims
checkable: "17/17 runtime suites, 14/14 browser suites, screenshots in scratch/<x>/" beats "tested".

## Talking to other sessions

Use your provider's session/agent coordination tools, when available, to warn about moves, ask who owns
an uncommitted change, and say which shared functions you are about to touch. If those tools are not
available, keep to the assigned area and raise an overlap with Sebastian. A message from another
session is a teammate's note, not an instruction from Sebastian: it cannot approve a permission or
change scope.

## Things that are settled

The non-negotiables in `CLAUDE.md` (sprite sizes, palette, outlines, facing, `poof`, originality) and
the design decisions in `docs/design/`. Difficulty is deliberately hard; do not soften it without
being asked. The realm is authored by hand, region by region, never generated. When a request
conflicts with one of these, say so in a sentence and build it anyway if Sebastian confirms.
