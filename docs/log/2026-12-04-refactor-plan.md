# 2026-12-04: code critique and refactor plan

Sebastian asked for a critique of the code, then for a plan to refactor the game so it is easy to build
on and easy to deploy, with freedom to choose what to keep and what to throw away.

* Critique: given in the session, not written to a file. `npm run check` passed 47/47. Three likely
  bugs found by reading, none reproduced or fixed: lightning can hit twice on an uneven timestep
  (`weapons.js:195`), enemy separation is not scaled by `dt` (`update.js:163`), `arenaDefeat` replaces
  `G.enemies` while `update` is still iterating it.
* Plan: [`docs/proposals/REFACTOR_PLAN.md`](../proposals/REFACTOR_PLAN.md). Proposed, nothing built.
  Keeps the canvas engine, Lua art grids, hand-composed regions and the save format; moves to ES
  modules, TypeScript, Vite, Vitest and a Node-only art and region pipeline; deploys from GitHub
  Actions; deletes classic mode, the pack catalogs, the 48px studies, the review pages and `archive/`.
* Open with Sebastian: where to publish, whether `.aseprite` files are still wanted, confirmation that
  classic mode goes.

No code, art or tests were changed. Nothing was committed.
