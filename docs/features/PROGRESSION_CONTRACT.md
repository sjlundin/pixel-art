# Progression lifetimes and expedition outcomes

The matrix in [Game Direction](../design/GAME_DIRECTION.md#4-progress-must-have-an-explicit-lifetime)
describes the existing runtime contract. MF-06's progression and wording work changes presentation,
not payout, death penalties, mastery, shrine rules, hero eligibility or the save format.

- Accepted quests, map-guide progress, waypoints, Ford Camp, completed beacon quest credit,
  Morrel/Violet rescue milestones, gateway power and Duplicator pool access persist immediately.
- Home, ordinary death and **T from pause** bank earned acorns, region clears and mastery.
  Reload does not bank or resume an unfinished expedition. Existing banked progress remains.
- The Woods book, Ranger Journal (unlocks Fern), restored camp and completed optional discoveries require
  safe return. Their acceptance flags remain after unsuccessful expeditions. Errand acorns are
  ordinary earnings and still bank on death/title abandonment.
- Existing compatibility exception: a banked Woods clear also enables Lanternrest on the next
  game start, including after death/title abandonment. The outcome panel reports that route with
  clear rewards instead of falsely listing the camp as lost. Legacy Meadow/Hollow hero eligibility
  and the single-file `stages` migration remain intact.
- Levels, selected powers, physical beacon flames, field pickups and encounter progress reset.
  Spent supplies are not refunded. Permanent purchases and remaining supply stock stay. The
  gateway chest unlocks a permanent Duplicator offer and grants one temporary rank only in the
  expedition that claims it. Securing the book and handing it to Elwin remain separate steps.

Title/pause, quests, journal, records, mastery, upgrades and completion/results now use these
lifetimes. Completion and results use two readable columns on the existing 960×540 menu layer;
all carried discoveries fit without the old five-line truncation. Keyboard and pointer return/
continue rectangles are unchanged. The journal includes a book found before accepting Elwin's lead.
`G.outcomeDiscoveries` is a presentation snapshot taken before home banking; it is never saved.

Verification is deterministic outcome testing, not an ordinary-play difficulty acceptance run:
`runtime/progression_contract` exercises 24 current/legacy combinations plus the old `stages`
migration, real beacon/camp/rescue/ritual-chest/errand/book paths, exact payouts and fresh games.
Fixtures use warps, controlled damage and ritual completion; the separate gateway suite covers
the full ritual duration (135 seconds since September 17). `browser/progression_contract` uses actual keyboard/pointer controls
and browser reload, with normal 1440×810 and compact 640×360 screenshots. Existing quest, book,
ritual, upgrade and expedition suites provide surrounding regressions.

See [the session note](../log/2026-09-16-progression-contract.md) for final reports and inspected views.
**Storage follow-up completed:** [Storage Reliability](STORAGE_RELIABILITY.md) adds unavailable
storage/failed-write injection, persistent nonblocking feedback, truthful in-memory outcome and
reload wording, recovery and three-file isolation. The progression cases and surrounding browser
suites were rerun successfully with that implementation; [final evidence](../log/2026-09-16-storage-reliability.md).
MF-06 is VERIFIED. Successful writes preserve the matrix above; pending session progress still
requires keeping the page open until recovery and never overwrites an unreadable existing garden.
