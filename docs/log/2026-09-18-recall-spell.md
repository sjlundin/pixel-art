# Recall as a spell: a question, a spin-out and a landing

Purpose: a recall spell should not have a cast time. H now asks a plain Recall home? question and,
on yes, spends the spell at once: the hero spins up out of the field and drops back into the Maple
Garden after the summary. Reference: the existing 960x540 menu layer (delete-file question and the
Go Home / Keep Exploring panel) and the shared `poof` effect; no new art.

Scoped changes: new fragment `src/game/recall.js` (+ `ORDER.txt`), with one hook each in
`run.js`, `update.js`, `render.js`, `render_readability.js`, `input.js`, `main.js`, `debug.js`,
`hud.js`, `weapons.js`, `audio.js` and the pause help line in `ui_controls.js`. Runtime
`expedition_return`, `combat_stats`, `performance_panel`, `progression_contract`,
`story_progression`, `woods`; browser `expedition_return`, `combat_stats`, `performance_panel`,
`controls_focus`. Docs: EXPEDITION_RETURN, ARCHITECTURE, GAME_DESIGN, GAME_DIRECTION, MAP.
Other sessions' in-flight changes were left alone.

What it does now. H from play, pause or either atlas view opens a question over the held world:
Yes, recall / No, keep going, with the acorns and clears a return would bank. Left/right and Enter,
pointer/touch, Y/N, or Escape/H to back out; no returns to whichever screen asked. Yes starts a
1.5s flight: a short gather with a sparkle ring, then the hero spins by flipping ever faster,
shrinks and rises out of the top of the screen, leaving a fading pillar of light at the takeoff
point. The flight is a cutscene - the world holds still, input is swallowed, frozen projectiles are
cleared and the hero is invulnerable - and it ends in the usual expedition summary. Dismissing the
summary drops the hero out of the sky into the Maple Garden with dust, a thud and a short shake.
Reduced motion keeps the arc and drops the flicker of the spin.

Removed with the channel: the three-second timer, the STAY STILL HUD line, and the movement and
damage interruptions.

Verification:

- `npm run check`: bundle parses, 34/34 runtime suites, seed `meadow`,
  `scratch/tests/2026-09-18T07-55-07-677Z-ATN46K/index.html`.
- `npm run test:browser`: 34/35, seed `meadow`,
  `scratch/tests/2026-09-18T07-55-15-703Z-YOV70h/index.html`. `browser/expedition_return` drives the
  real keys through question, cancel, flight and landing and writes `03-recall-question.png`,
  `04-spinning-home.png`, `05-home-safe.png`, `06-landing.png`; `controls_focus` taps Recall home in
  pause and then Yes with emulated touch.
- Frames inspected live on the dev server (`demo-alt`, `?dbg=1`) at gather, mid-rise, exit, and at
  fall, impact and settle in town.

Pre-existing failure, not from this work: `browser/pressure_clocks` clicks the field pause control
at (448,59) while `fieldControls()` places it at x 450..474, so it never opens pause. That belongs
to the in-flight escape-menu work in the untracked `src/game/ui_controls.js`; left for that session.
