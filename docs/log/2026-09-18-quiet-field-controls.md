# Quiet field controls

Player problem: persistent Performance and Menu text covers the gameplay view.
Primary pillar: readable survival; leave more space for the world and combat.
Reference: existing slate field controls and pause menu.
Scope: `ui_controls.js`, existing controls/performance browser suites and their feature notes.
Contract: one 24×24 logical-pixel pause target, drawn with crisp pixels in existing UI colors;
Performance stays in the pause menu/results and on K. No progression or encounter changes.
Acceptance: real touch pause/menu navigation and keyboard K at normal and compact sizes;
inspect field and pause screenshots, check absence of both field labels, run `npm run check`.
No new art assets or save changes.

Verified:
- Baseline `npm test`: 34/34 runtime suites, seed `meadow`.
- `npm run check`: bundle parsing, 9 Python and 4 Node tooling tests, 34/34 runtime suites,
  seed `meadow`; report `scratch/tests/2026-09-18T07-20-12-069Z-2NUlTi/index.html`.
- Browser `controls_focus`, `performance_panel`, `quiet_interactions`: 3/3, seed `quiet-field`;
  report `scratch/tests/2026-09-18T07-20-06-479Z-zvhzpl/index.html` opened.
- Inspected `controls-focus/normal-field.png`, `controls-focus/compact-field.png`,
  `performance-panel/normal-03-quiet-field.png` and `performance-panel/compact-13-pause-entry.png`.
  Field labels are absent, the muted pause icon is legible, and Performance remains in the menu.
  Real touch opens pause and Performance, keyboard K retains direct access and exact return state.
  Touch coverage uses browser emulation, not physical mobile hardware.

The checkout started on `main` with extensive existing changes; edits stayed scoped and no branch
or commit was created. Other sessions' work was preserved.
