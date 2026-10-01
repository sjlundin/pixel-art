# Quest journal and persistent acceptance

**J** or the visible Journal control opens a dedicated, paused quest log from play;
the pause menu also has a Journal button. J works from pause or the map. **J / Esc**
returns to the previous screen. Up/down selects a quest; left/right or Tab switches
between Current and Completed. The tabs, rows and close action also support clicks.
**M / Enter** or Show on map focuses the selected objective in the local atlas.

Current includes available leads and accepted quests across known regions. Each
entry names its region, status and next objective, including READY hand-ins. Completed records saved story
milestones and banked discoveries. Opening the log never accepts a quest or grants
a reward. It is available before obtaining Tam's map; map links require map access
and a discovered region. The pause screen lists the J shortcut.

Story leads already saved acceptance. Woods errands now save acceptance immediately
using `story.woods_tools_accepted` and `story.woods_lanterns_accepted`. Their items,
completion and rewards retain the existing expedition banking rules. Death preserves earned
errand acorns but loses unsecured discoveries; reload also loses unfinished-expedition acorns.
Both leave accepted objectives active and collectible.
Previously completed errands remain complete without needing the new flags.

Entries now distinguish permanent milestones, carried discoveries and temporary power rewards.
An exploration-first carried book appears even without Elwin's lead. The completed beacon quest
persists separately from the physical beacon flames, which reset each expedition. See
[the verified persistence matrix](../design/GAME_DIRECTION.md#4-progress-must-have-an-explicit-lifetime).

Lanternrest and the lodge save `story.campAccepted` and `story.lodgeAccepted` when
their encounters first begin. An unsuccessful attempt offers an ACTIVE retry action
when revisited, with no new quest marker. Encounters still start through deliberate
interaction; opening a journal or map never spawns enemies. Saves remain isolated.

Implementation: `src/game/ui_journal.js`, input/render integration, and targeted
acceptance changes in `hub_menus.js`, `hub.js` and `world.js`.

Verification: runtime `quest_journal` covers death/reload, save isolation, encounter
retry and journal pause behavior. Browser `quest_journal` covers actual keyboard and
pointer input, current/completed/empty views, native-size layout and map focus.
See the dated session note for the inspected screenshot report.
