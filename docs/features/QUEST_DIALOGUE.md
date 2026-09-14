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
Violet's Woods lead explicitly says **Accept & choose**, then opens hero selection.

The same states cover Tam, both Morrel conversations, Violet, Lanternrest, Fern,
the optional Woods errands and Elwin's book. Optional errands are labelled;
springs and restored waystones are labelled as services rather than new quests.
Existing exploration-first completion and return-home banking rules remain intact.
There are no new save fields or migration requirements.

Quest dialogue has a full-width objective, explicit action and leave buttons, and
keeps the character's spoken line. World interaction prompts are hidden while any
keeper menu is open. Ordinary dialogue ends with **Enter: Close**.

Implementation: `questDialogueState`, `keeperQuestMarker` and `finishDialogue` in
`src/game/` (see `docs/ARCHITECTURE.md`); presentation in `src/game/ui_menu.js`. Rebuild with
`python tools/build_demo.py`.

Verification: `node tests/runtime/quest_dialogue.cjs` and
`node tests/browser/quest_dialogue.cjs` (requires Playwright and Chrome).
Browser captures are in `scratch/quest-dialogue/`.
