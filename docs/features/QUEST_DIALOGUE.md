# Quest dialogue and important interactions

Yellow **!** markers identify an available quest or story lead. Green **?** markers
identify a ready hand-in or the next step after an encounter. Markers disappear
while the task is active and after completion. They use existing progression flags,
so loading a save does not make an accepted quest look new again.

Opening a conversation does not accept a quest. **Enter: Accept quest** starts it,
closes the dialogue and shows a confirmation above the world objective. **Esc: Later**
(also clickable) closes the offer without accepting. Active quests show their
objective with **Enter: Close**, including the current beacon count for Morrel.
Ready quests name the actual action, such as **Bring Morrel home** or **Return book**.
Violet's gateway lead explicitly says **Accept & choose**, then opens hero selection.
Grand Wizard Alder offers **Take candle & begin** or **Relight & retry** at the
southeast arch. Opening or dismissing his offer does not start the ritual.

The same states cover Tam, both Morrel conversations, Violet, Lanternrest, the Ranger Journal,
the optional Woods errands and Elwin's book. Optional errands are labelled;
springs and restored waystones are labelled as services rather than new quests.
Existing exploration-first completion and return-home banking rules remain intact.
Acceptance now persists for Woods errands and encounter retries as well; see
[the quest journal](QUEST_JOURNAL.md) for the additive save flags.

Quest dialogue has a full-width objective, explicit action and leave buttons, and
keeps the character's spoken line. Shared slate/gold panels and fixed-size wrapping separate
the character's problem from the action, reward and persistence condition. See
[stabilization UI and evidence](STABILIZATION_UX.md). World interaction prompts are hidden while any
keeper menu is open. Ordinary dialogue ends with **Enter: Close**.

In the world, the nearest usable keeper gets a small gold speech bubble with dots;
available/ready quests put their **!**/**?** inside that same bubble. Distant quest markers
remain visible, so availability and talking range are distinct. The local bubble is also
a 24×24 logical-pixel click/tap target. E, Enter and Space still interact; bindings remain
in Menu → Controls. Repeated talk banners, bottom Talk buttons and service-key prefixes
are removed. The cue disappears out of range and while reading; it stays still with reduced motion.

Implementation: `questDialogueState`, `keeperQuestMarker` and `finishDialogue` in
`src/game/` (see `docs/ARCHITECTURE.md`); presentation in `src/game/ui_menu.js`. Rebuild with
`python tools/build_demo.py`.

Verification: `node tests/runtime/quest_dialogue.cjs` and
`node tests/browser/quest_dialogue.cjs` (requires Playwright and Chrome).
Browser captures are in each generated `scratch/tests/<run>/quest-dialogue/` report.
