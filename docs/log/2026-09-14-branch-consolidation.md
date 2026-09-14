# 2026-09-14: Branch consolidation, master only

Sebastian asked for every branch to be checked (does it build, is it merged), for as much as possible
to be removed, and for all the latest changes to end up in `master`. He does not want agents creating
branches freely: it is hard to oversee where they are working and whether they are done.

## Found

* No remote. Four local branches: `master` 8dbe511, `refactor/agentic-codebase` 446ff4d,
  `codex/adopt-pip` 5f3d057, `codex/integrate-pip` 5747d3f, `codex/map-atlas` 0f5ff31. Three
  worktrees, `C:/dev/pixel-art-{adopt-pip,integrate-pip,map-atlas}`, all clean.
* All three `codex/*` branches were already merged into `refactor/agentic-codebase` (8c0a058 and
  5747d3f); `master` was a strict ancestor of it, so a fast-forward was possible.
* `npm run check` green in all four checkouts: 20/20 in the shared checkout (with the uncommitted
  work below included), 17/17 adopt-pip, 19/19 integrate-pip, 18/18 map-atlas.
* The shared checkout held the finished but uncommitted change set of the hud-map-treasure session
  (27 files, its own note says the tree was green and nothing was committed).

## Done

* Committed that change set as 7f1647f with explicit paths (`git commit --only -- <paths>`).
* `master` fast-forwarded 8dbe511 -> 7f1647f with `git merge --ff-only` and checked out.
* Removed the three worktrees; deleted `codex/adopt-pip`, `codex/integrate-pip`, `codex/map-atlas`
  and `refactor/agentic-codebase`. `git branch -a` now lists `master` only.
* `docs/AGENTS.md`: the "risky work belongs in a worktree" bullet is replaced by "work on `master` in
  this checkout, no branches or worktrees unless Sebastian asks for one by name"; the start-of-task
  check expects `master`; the committing section no longer suggests a worktree. `CLAUDE.md`'s
  read-first line names the rule.

## Not done

* `docs/ARCHITECTURE.md` and `docs/guides/ADDING_ART.md` still say the tools derive the repository
  root from their own location, so a worktree would build itself. That is a fact about the tools,
  not an invitation, and was left alone.
* Older notes in `docs/log/` mention the `codex/*` branches as history.
* Nothing pushed: the repository has no remote.
