# Weapon and character sweep plan

Created docs/design/WEAPON_CHARACTER_SWEEP.md from Sebastian's design discussion and follow-up.
The brief records movement as central, automatic and active playstyles, Sword's developed-save
utility, intrinsic Fireball wildfire, discoverable steel/melee distinctions, character mobility
for objectives, and meta progression that opens new uses for familiar weapons.

The plan includes all twelve weapon roles, three character examples, passive guidelines,
technique/cooldown prototypes, art contracts, integration points, a phased sweep and evidence gates.
Its first implementation stage is a read-only Performance button/panel with truthful damage and
utility attribution. Active counters reset on city entry; a separate session-only Last expedition
snapshot remains reviewable. No performance UI, ability, balance or art changes were implemented.

Added narrow links from README.md and docs/design/GAME_DIRECTION.md. Preserved the shared
checkout's existing modifications. Two independent agent reviews checked the art/player direction
and telemetry integration contract; the latter clarified region-specific rate denominators.

Verification: npm test passed 32/32 runtime suites, seed meadow, as the repository baseline.
Report: scratch/tests/2026-09-16T08-02-34-530Z-hbKrG6/index.html.
Documentation validation covers local links and patch whitespace. No browser, visual or balance
verification is claimed for this documentation-only delivery. Implementation remains future work.

## Follow-up correction

Sebastian clarified that strong mobility may trade off against immediate killing power,
especially at expedition start. Removed slower levelling from the character direction and Fern
example. The plan explicitly excludes character-specific XP penalties or higher level requirements
as compensation for mobility. Gameplay code remains untouched.

Baseline recheck: npm test passed 32/32 runtime suites, seed meadow.
Report: scratch/tests/2026-09-16T08-16-28-078Z-Q0vfoG/index.html.
