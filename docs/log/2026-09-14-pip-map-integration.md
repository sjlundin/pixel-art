# Integrate refined Pip with the atlas and onboarding

The user confirmed all other activity had ended and authorized completing the integration.
Preserved the 125 pending paths in commit `f6a8867`, including map onboarding, Arcana assets,
verification tooling and documentation. An additional byte-for-byte backup and SHA-256 inventory
are under `C:/dev/pixel-art/scratch/pip-integration/`.

Merged `codex/adopt-pip` into `codex/integrate-pip` in an isolated worktree based on that checkpoint.
Resolved README by retaining all catalog references and the approved Pip link. Resolved the combat
review adapter by keeping both the new-player setup bypass and a copied hero using `garden_pip`,
which lets the comparison swap its original/study/refined artwork independently of production.
Corrected the manifest count and production screenshot documentation.

Production Pip now uses the approved 48px sheet in gameplay, town and hero menus, preserving a
24px logical footprint. The existing illustrated atlas, first-map introduction, Arcana library and
test tooling remain present. Fern and Violet retain their previous sprites. No additional playable
regions or replacement terrain were introduced.

Verification in `C:/dev/pixel-art-integrate-pip`, seed `meadow`:

- `npm run check`: bundle parses, 9 Python and 4 Node tooling checks, 19/19 runtime suites.
- Full `npm run test:browser`: 19/19 suites, including Pip production, Pip comparison, map,
  map_atlas, map_onboarding, world_travel, weapons, dialogue and Arcana.
- Browser report: `scratch/tests/2026-09-14T10-56-31-761Z-cAgaF4/index.html` in that worktree.
  Opened the report and inspected production combat and hero-menu screenshots, the world atlas,
  and the fresh-file opening thought. Pip's production suite checks all 15 frames in both facings,
  white flashes, animation timing, logical dimensions, menu crops and keyboard movement.
- Runtime report: `scratch/tests/2026-09-14T10-56-29-322Z-vDzONn/index.html`.

Fast-forwarded the reviewed merge `5747d3f` into `refactor/agentic-codebase`. Ran the normal dev
refresher, which rebuilt and exported all 283 sheets because the shared art builder changed.
The only additional tracked output was 22 manifest entries gaining their existing authored
per-frame durations; PNGs, Aseprite files and sheet metadata were unchanged. Preserved that
generated manifest so a fresh checkout matches the rebuilt game.

Final verification after that rebuild in `C:/dev/pixel-art`: `npm run check` passed all tooling
checks and 19/19 runtime suites; full `npm run test:browser` passed 19/19, seed `meadow`.
Final browser report: `scratch/tests/2026-09-14T10-58-47-636Z-AL4bvz/index.html`; opened the report
and inspected its production combat and world-atlas screenshots. Also loaded the actual server
at `http://127.0.0.1:8765/demo/index.html?dbg=1&headless=1` in a fresh browser context: HTTP 200,
no JavaScript errors, production `pip_refined`, 48px source / 24px logical size, 960x540 buffer,
embedded atlas and 283 sheets. Inspected `scratch/pip-integration/dev-game.png` from that page.
Existing user saves were not accessed or changed by this fresh-context smoke test.
