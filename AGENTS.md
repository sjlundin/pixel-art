# Working on Meadow Survivors

Read `docs/AGENTS.md` for the shared-checkout rules and `docs/ARCHITECTURE.md` for the code map.
Use `CLAUDE.md` for the game brief and `docs/design/` for the design of record; the working rules
apply to every agent, regardless of provider.

Agents normally work on different areas in the same checkout. Keep edits scoped, preserve other
sessions' work, and coordinate overlapping files. Use a worktree for broad or overlapping changes.

Run `npm run check` for code changes. For visible or interactive changes, also run the relevant
browser suites, for example `npm run test:browser -- quest_dialogue`. Open the generated report
and inspect its screenshots before claiming the appearance is verified. Details: `tests/README.md`.
