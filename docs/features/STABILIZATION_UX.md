# Controls, shared UI, combat readability and pressure

September 16 stabilization prompts 7–10. These changes preserve difficulty, saves, progression,
approved sprites and animation durations. The [final stabilization pass](../log/2026-09-16-final-stabilization-acceptance.md)
completed the ordinary-control journey with read-only diagnostics; unfamiliar-player MF-07 acceptance remains open.

## Controls and focus (MF-08)

Escape (or P) opens the pause menu. Since September 17, the persistent Map/Journal/Pause/Clocks
shortcut cluster and standalone map/Codex key hints are replaced by one small pause icon for
mouse or touch (September 18: no Menu or Performance text in the field). The minimap's actual drawn bounds also open the map. Nearby keepers now use a
local tappable speech bubble; Home/Trail retain their buttons. See [quiet interaction cues](QUEST_DIALOGUE.md).
Pause offers Resume, Map, Journal, Recall home, Title, Settings,
Controls and Clocks; results offer Return to Maple Garden. Existing shortcuts remain.

Settings exposes the existing persistent auto/manual sword aim preference and fullscreen toggle.
Controls lists gameplay keys and explains automatic attacks, mouse aim and touch movement.
Arrow keys or Tab select menu actions, Enter/Space activates them, and Escape returns from a
subpage before resuming from the main menu. These pages pause simulation and clocks. Reduced
motion continues to follow the system preference. [September 17 evidence](../log/2026-09-17-escape-menu.md).

Input uses the same rectangles as drawing. UI activation clears held movement, drag and aim;
hovering/clicking UI does not become manual sword aim. Fullscreen chrome hides over menus because
it otherwise intercepts the close button at 640×360. Touch movement remains a drag joystick;
combat remains automatic. These journeys were tested with Chrome touch input emulation, not
physical mobile hardware or a comprehensive touch accessibility assessment.

Window blur or hidden document clears keyboard, joystick, pointer aim and atlas drag. Active play
becomes Pause and requires explicit Resume. Already paused reading/choice screens remain there;
focus return never resumes simulation automatically. The real tab-switch regression disables
Playwright's focus emulation: hold movement, switch tabs, release on the other tab, return, resume.
It also leaves during an active touch drag and checks no retained motion after return.

## Shared presentation and writing (MF-10)

`uiSurface`, `uiPanel`, `MENU_INK` and `UI_TYPE` extend the existing 960×540 layer. Slate panels,
gold selected/actions, pale body text, green secured rewards and red adverse states are shared by
quest offers, upgrades, journal, atlas chrome, pause and completion/results. The illustrated atlas
remains intact. Main body copy is 14–16 source pixels; compact navigation/status labels are 10–12.
Upgrade descriptions wrap at 14 instead of shrinking according to string length. Result bodies
wrap at 14. Full map details open at 14 through Read objective / details; the narrow atlas layout
retains its small labels. Long HUD notices wrap at a fixed scale away from the top-right controls.

Quest headings identify the speaker and objective once, with a character problem in the portrait
strip, an action/reward in the body and explicit accept/leave buttons. Removed redundant acceptance
hint text. Morrel, Tam, Lanternrest, the Ranger Journal and optional Woods offers describe reward lifetimes before
acceptance. Alder distinguishes permanent Duplicator-pool access from the temporary free rank.
Journal entries use READY for actual pending hand-ins; an accepted ritual retry stays ACTIVE.

The three beacons open a physical gate. Current Meadow saves must complete the ritual before the
chest becomes eligible; legacy vault access is unchanged. Woods beacons open the Root Archive.
The longest ritual offer, multi-line upgrades, carried-book journal and all-five-discovery outcomes
were inspected at normal and 640×360 sizes. Storage-failure substitutions remain in force.

## Hero states and combat feedback (MF-09)

The original absolute game-over frame call had already disappeared in the current outcome rewrite.
Results now show the production hero using named `hurt` on death and `idle` otherwise. Gameplay
uses `idle/walk/hurt`; town/rescue actors use `idle/talk`; full-body menus/files use `idle`; title
uses `walk`. Pip/Fern/Violet sheet cropping, facing, source density and authored timings are unchanged.

Presentation retains at most eight spatially separated recent damage samples, leaves space around
the player's body, moves weakness/resistance discoveries below the combat center, and deduplicates
nearby identical pickup/guard annotations. These are samples, not summed damage totals. Friendly
effects near the hero are translucent. Charge origins retain their recognizable sprites instead
of opaque white silhouettes. All charge paths and timing remain; near-identical endpoint rings
share a marker. Warnings render after friendly effects and night tint. In dense nearby crowds,
the same named hero pose renders above effects; the final pass also applies this locator when tall
foreground scenery overlaps the hero, using the existing anchors and depth order. A small foot marker locates the player. Invulnerability
uses partial visibility instead of making the hero disappear entirely. Reduced motion keeps static
warnings and omits decorative projectile trails.

`combat_readability` captures ordinary production spawning and explicitly synthetic 30/80/150
initial-enemy fixtures, for each hero with a representative three-weapon build, plus night/reduced
motion at 150. Every fixture then receives actual held movement input. The 150 scene is deliberately
surrounded and dangerous; it is not an estimate of ordinary spawning frequency or a promised escape.
Before/after JSON snapshots are exactly equal for all 18 scenarios: enemies, positions, HP, damage,
player health, clocks and builds. No population, damage or collision values were lowered.

## Pressure explanation (MF-07 partial)

The HUD distinguishes QUEST WAITING, QUEST RUNNING, RITUAL, NIGHT, DAWN and SAFE. A separate
PRESSURE elapsed time and +HIT indicator remain visible even while the quest countdown waits.
Clocks [?] explains the live values in a paused reading panel and returns to the prior screen.

| System | Existing rule, unchanged |
|---|---|
| Expedition time | Advances during active field simulation, including ritual attempts; stops in town, reading/choice/pause screens and boss entrance cinematics. Resets next expedition. |
| Ordinary new-enemy HP | `ceil(base * (1 + min(minutes,14)*.4) * regionHp * nightMultiplier)`; Woods region multiplier is 1.7; night is 1.5. |
| Ordinary speed/damage | Speed `base * (1 + min(.5,minutes*.06))`, ×1.2 at night. Damage +1 strictly after five expedition minutes, another +1 at night. |
| Regional spawning | Local active elapsed time changes pool, group size and interval. Revisits preserve elapsed time; time in another region is excluded. Ordinary spawning pauses in ritual and marked Woods defenses. |
| Quest countdown | Meadows waits for story readiness; Woods waits for restored Lanternrest and pauses during lodge defense. Night begins at zero. Sand Glass extends both regional countdowns once. |
| Ritual | 135 seconds of inside-circle progress, six 22.5-second phases, shown by a filling rune ring, local stat overrides. Outside drains flame and pauses **progress**; scheduled groups can still spawn. Retry resets ritual elapsed/flame, not expedition pressure. Ordinary spawns resume at the then-current global/regional pressure. |
| Other encounters | Lanternrest and lodge use kill objectives, not independent countdowns. Boss entrance presentation lasts 3.8 seconds per queued boss and freezes active simulation. |

The explanation is read-only. Separate [balance observations](../proposals/PRESSURE_BALANCE_OBSERVATIONS.md)
recommend measurements; no tuning was made. Fresh/established fixtures, boundaries, regional returns,
retry, paused reading and post-ritual ordinary spawning are covered. These are functional checks,
not the full no-warp journey or unfamiliar-player study required by MF-07.

## Evidence

- Baseline: 29/29 runtime, seed `meadow`, `scratch/tests/2026-09-16T06-42-56-582Z-sDAz6R/`.
- Controls: 3/3 browser (`controls_focus`, `quest_journal`, `expedition_return`), seed `mf08`,
  `scratch/tests/2026-09-16T06-47-30-868Z-Yrl2q9/`; field/pause screenshots inspected.
- UI: seven flow suites passed, seed `mf10`, `scratch/tests/2026-09-16T06-50-17-592Z-OOCZXW/`.
  Long-content refinements: `scratch/tests/2026-09-16T06-52-29-659Z-C42nGI/` and
  `scratch/tests/2026-09-16T06-53-18-733Z-ITKIjZ/`; offers, full details, upgrades, journal and results inspected.
- Combat before: `scratch/tests/2026-09-16T06-54-34-218Z-LqURpZ/combat-readability/`.
  After: `scratch/tests/2026-09-16T06-58-40-772Z-WW6LVj/combat-readability/`, seed `mf09-compare`.
  `scenarios.json` matches exactly; image filenames explicitly identify stress populations.
  Hero poses/crops: `scratch/tests/2026-09-16T06-57-10-634Z-cHIer6/hero-density/`.
- Pressure: 4/4 browser, seed `mf07-pressure`, `scratch/tests/2026-09-16T07-02-24-913Z-TPPrUe/`;
  fresh/established HUD, waits, Woods transition, ritual and continuation panels inspected.

Final integrated checks and the scoped file list are in the
[session note](../log/2026-09-16-stabilization-controls-readability.md).
