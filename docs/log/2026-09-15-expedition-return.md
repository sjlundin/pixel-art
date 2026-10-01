# Expedition return and continued exploration

Implemented walking into town to bank an expedition, three-second H recall from
play/pause/map (Q alias on pause; pointer/touch world-map button), damage/movement
interruption, and Go Home / Keep Exploring on boss, camp and Morrel rescue completion.
Continuing preserves the build and does not enable legacy all-or-nothing risk.
Updated completion/return documentation and regression tests. Built demo/index.html.

Validation (seed meadow): npm run check passed (9 Python tooling tests, 4 Node
tooling tests, 22/22 runtime suites). Runtime report:
../../scratch/tests/2026-09-15T12-00-11-737Z-7lHd0n/index.html
Browser expedition_return, world_travel, farm, heart_woods and woods_errands passed
in ../../scratch/tests/2026-09-15T11-59-36-250Z-SyQT5h/index.html. quest_dialogue
initially expected forced return; updated the obsolete assertion and verified
1/1 in ../../scratch/tests/2026-09-15T12-00-15-094Z-JDTAtk/index.html.
Opened reports and inspected completion, pause, recall and safe-return screenshots
in the initial 6/6 browser run 2026-09-15T11-58-01-723Z-tkjoQp, plus the final
quest-dialogue/06b-morrel-continue.png. Real keyboard and pointer checks cover the
new actions; runtime covers damage cancellation and reward/death accounting.

Grand Wizard weapon quests are only a proposal in docs/proposals/GRAND_WIZARD.md.
No Wizard art, NPC or weapon unlock changes implemented. Existing town-only outbound
fast travel and title abandonment remain. Shared checkout contains other sessions'
changes; preserved them and left overlapping files uncommitted.
