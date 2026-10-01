# Morrel returns to the apothecary

Morrel stays at the fountain after his farm rescue until Violet is rescued, then
disappears from the fountain and appears at his shop. The apothecary stays closed
until both rescues are complete. Its note, interaction prompt, map description,
service label and stock decorations follow the same availability rule. Existing
saves with a meadow clear still count as having rescued Violet.

Verification: `npm run check` passed (bundle, 13 tooling checks, 20/20 runtime
suites). Browser `farm` and `quest_dialogue` passed, seed `meadow`, including real
Enter/Escape input and reload persistence. Opened the report and inspected the
closed/open shop screenshots in
`scratch/tests/2026-09-15T11-46-33-347Z-qfVjoX/index.html`; also inspected the note,
empty fountain and potion menu in the preceding passing run
`scratch/tests/2026-09-15T11-45-52-260Z-QTUQhc/index.html`.

An intermediate screenshot setup moved outside interaction range; corrected the
test position and reran both browser suites successfully. Existing art edits in
`world.js` and `render.js` were preserved. Changes remain uncommitted in the shared
checkout. No outstanding work for this fix.
