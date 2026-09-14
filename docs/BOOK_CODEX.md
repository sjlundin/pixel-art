# The lost book and Codex — implemented

The first two zones now introduce formula discovery through a Woods expedition.
Meadow level-up cards and general tips reveal no recipes. New saves cannot evolve
weapons until their formulas have been recovered; ordinary weapon levels still
work as before.

After a banked Woods clear, Elwin offers a lost-book request at the Moonleaf Spell
Pavilion in town. Light the three Woods beacons, enter the Root Archive and open
its vault to recover the book. Its existing treasure reward remains available.
Players may discover the book before hearing Elwin's lead or defeating the guardian.
No purchase, evolved weapon, Fern rescue or Ranger Journal is required.

Return home safely at Lanternrest to preserve the book, then hand it to Elwin.
The hand-in permanently unlocks the **Unholy Book** weapon and **Codex**, without
an acorn charge. The book is no longer sold by the pavilion. Its stable internal
weapon/asset key remains `holy_book`; its existing combat behavior is preserved.

Open the Codex with **C** during play or through Elwin's menu. It pauses the game
and lists only recovered formulas, with keyboard paging and clickable rows. Recipe
details appear here deliberately, rather than on ordinary power cards or in quest
dialogue. The initial eight formulas cover Star Sword, Fireball, Boomerang, Battle
Axe, Bob-Bomb, Magic Orb, Thunder and Unholy Book. Learning a formula permanently
enables its evolution; its weapon and partner must still be earned each expedition.

Missing pages in zones three onward remain future content. The remaining existing
formulas are reserved for those pages and do not appear in a new player's Codex.
The save has separate page and formula lists ready for that content; no page
collectibles or unfinished zones are added to these first two zones.

Death, abandonment and reload before safe return lose the carried book. A banked
book remains available for hand-in across later runs and reloads. Reopening the
vault or repeating dialogue cannot repeat the reward. Book progression is separate
from region clears, camp restoration, woodland errands and Fern's journal.

Versionless existing saves keep their previously available evolution access and
receive access to the Codex's existing formulas. Existing book ownership is retained.
Migration does not mark the new quest completed; fresh slots start with neither
the book nor formulas. Each save slot owns its own discoveries.

Verification: `tools/check_book_quest.cjs` covers sealed-vault protection, beacon
retrieval, death/abandonment retry, safe banking, hand-in, free single rewards,
formula gating, migration and slot isolation. `tools/check_book_browser.cjs` checks
the rebuilt demo in Chrome, real saved reloads, menus, paging and mouse selection.
Screenshots are in `scratch/book-quest/`. Existing weapon, opening-quest, woodland
errand and run-reset regressions also pass. These are functional checks, not a
full player combat balance pass.
