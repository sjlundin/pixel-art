# Combat performance panel and collection

Implemented September 17–18, 2026: per-source damage/utility collection and the player-facing
Performance panel, stage 1 of the weapon sweep. No weapon values or effects were redesigned.

## Player controls

Press **K**, or select **Performance** in the pause menu or expedition results.
The field shows only a small pause icon for mouse/touch access, with no Performance label.
The panel pauses combat and captures a read-only snapshot. Back/Esc restores the screen it
was opened from and clears held movement/touch input. Introductions and modal conversations
must finish before it opens.

Current/Last (1/2 or Tab) selects the active or most recently completed expedition. The region
button (R) cycles whole-expedition and visited-region totals. Sources stay in weapon-slot order,
followed by hero/pickup effects. Rows show damage, share, kills, active time owned and damage per
second. Zero denominators and pickup ownership clocks display a dash. Active time includes travel;
this rate is not a claim about damage while continuously attacking.

Select a source to inspect damage channels or Utility (U); More (N) shows additional utility
metrics. Acquisition time is measured from expedition departure, including in regional views.
Build (B) shows weapons/evolutions, passives, shrine ranks and used preparation. Arrow keys select
sources/categories and page through rows; Enter opens details or returns to Sources. All navigation
also has mouse/touch targets. Empty town and last-result states explain what is available.

## Collection contract

`src/game/combat_stats.js` observes the existing simulation. Every production weapon supplies an
explicit owner to the central damage function. Projectiles, orbiters, Inferno explosions, Cluster
Bomb children, resonance arcs and burn ticks retain it. Violet's Hex and bomb pickups use separate
owners. Hex keeps its initiating source as explanatory context; this damage is never added to
that source a second time. Current wildfire does not exist; resonance burning is labelled as such.

Damage counts health actually removed after weakness/resistance and critical resolution, capped
at remaining positive HP. Immunity, already-dead targets and overkill add nothing. Lethal ownership
is captured before recursive effects, while kills are counted once at the existing kill guard.
Uninstrumented debug calls appear as Unattributed rather than guessing from an element or sprite.

Utility records successful `interruptEnemy` results, accepted nonzero hit knockback, guard and
Quickstep activations, and Gravity Orb pull applications (per affected enemy per simulation step).
Knockback applications do not claim distance travelled or damage prevented. Slow counters measure
enemy-seconds with the slow modifier active in the enemy update, after timer decay and a surviving
burn tick; frozen/dead enemies do not accumulate. Refreshes never grant hypothetical future time.
Longer-duration slows replace ownership; shorter/equal applications preserve the prior source.
Combined coverage is counted once per enemy per step. Unique enemies are counted per source and
also once overall/within a region, so source-specific unique counts need not sum to the overall count.

The collector maintains expedition and regional totals. Active ownership time includes no-target
walking and cooldown recovery, and excludes town, introductions, dialogue, paused panels and
outcomes. Region revisits accumulate their own denominators. Build snapshots/checkpoints record
hero/mastery, shrine, used preparation, weapon ranks/evolutions, passives, travel and ritual boundaries.
The latest build always updates; history caps at 256 checkpoints with an omitted count. This bounds
history without dropping damage or utility totals. Enemy uniqueness uses weak references.

Departure creates a fresh record. Physical home entry, recall, Go Home, death and abandonment end
collection once and clear Current immediately. Revival and field travel retain the active record.
One detached, recursively frozen Last expedition survives the return to town; it is session-only
and clears on file selection/reload. Neither measurements nor effect metadata enter save files.

## Development inspection

Open a development game with `?dbg=1` and inspect `__MS.combatStats()` in the browser console.
It returns a detached `{current, last}` snapshot; null Current means no active collection.
Sources are keyed by `weapon:<id>`, `hero:<id>`, `pickup:bomb_crate`, or `unattributed`.

Each source includes `damage`, `kills`, `channels`, `ownedSeconds`, `acquiredAt`, `rank`, and utility
metrics. The panel divides row damage by the matching expedition/region damage for share, and by
that row's ownership time for rate. `triggerDamage` is explanatory overlap, not an extra damage
contribution; it remains available through this debug snapshot.

`__MS.setCombatStatsEnabled(false)` before departure is a test-only switch for seeded parity
checks. Changing it mid-expedition is not a player feature. Synthetic fixture exports are in the
browser suite's `combat-stats/performance.json`; they are not ordinary-run balance evidence.

## Verification

`runtime/combat_stats` exercises all twelve weapons at ranks 1 and 6, damage reconciliation,
overkill/immune/recursive cases, burn replacement, actual utility, build/region/time checkpoints,
ritual retries, home/death/revival/file lifetimes and identical seeded combat with collection on/off
for all three heroes. `browser/combat_stats` uses real Escape/map/recall controls at 1440x810 and
640x360, checking that paused inspection leaves counters alone and home clears Current immediately.
Full checks, regression suites, reports and inspected images are in the
[session note](../log/2026-09-17-combat-performance-collector.md).

`runtime/performance_panel` verifies read-only presentation, regional rates, source ordering,
late acquisition, paging, build context, empty states, modal guards and exact state restoration.
`browser/performance_panel` uses actual keyboard/mouse/touch and tab switching at 1440x810 and
640x360, including results entry, held-input cleanup, a live simulation sample and labelled mixed-build
UI fixtures. Those fixtures are not ordinary-play balance evidence. See the
[panel session note](../log/2026-09-18-performance-panel.md) for reports and inspected screenshots.

Remaining: ordinary-play comparisons and subsequent weapon tuning. No unfamiliar-player validation
or balance improvement is claimed by this instrumentation.
