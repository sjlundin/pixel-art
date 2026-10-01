# Local save reliability

Meadow Survivors still uses three independent localStorage files and the existing JSON format.
Reward lifetimes, save migration eligibility, difficulty and progression are unchanged. This is
the storage half of MF-06; [Progression Contract](PROGRESSION_CONTRACT.md) records its other half.

## Failure and recovery contract

- Every storage operation catches unavailable-storage/getter, read, quota/write and removal errors.
  `saveMeta()` returns true only when the selected file's write succeeds. A disabled debug review
  save or no selected file returns false.
- Failed writes retain the latest serialized value **per storage key**, including all three files
  and preferences. Selecting another file cannot copy one garden over another. Revisiting a pending
  file loads its in-memory snapshot. A successful write updates the cache and clears that pending key.
- A persistent, nonblocking **Progress is not being saved** status appears across title, files,
  gameplay and overlays. It names pending file numbers and says to keep the page open. The panel
  uses the established slate/gold/body palette, reserves space outside the canvas and exposes a
  native keyboard/pointer Retry save button. There are no save-failure modals or repeated alerts.
- The live loop retries at most once per five seconds; Retry save also attempts recovery. Successful
  reads alone cannot clear pending writes. The warning disappears only when all outstanding storage
  operations recover. Recovery writes the pending snapshots, not a newly banked active expedition:
  reload still does not save or resume unfinished expedition rewards.
- A slot that could not be read is labelled **UNAVAILABLE**, with an explicit temporary-garden option.
  It is never assumed empty. If recovery finds that slot empty (and no legacy garden for file 1),
  the temporary garden can be saved. If a saved garden exists, neither saving nor deleting the
  temporary garden may overwrite/delete it. The notice identifies the protected file and explains:
  reload opens the original and loses temporary progress. Other files remain isolated and usable.
- A failed confirmed deletion leaves the file, active META and file selection intact, displays
  **DELETE FAILED. FILE KEPT. TRY AGAIN.**, and requires another explicit delete request. Availability
  checks remove only the reserved unused `meadow_storage_probe` key; they never retry deleting a
  player's garden. Legacy migration cleanup may retry automatically after the destination is durable.
- Legacy migration keeps the old single-file data until a successful copy (or a successfully read,
  existing file 1). Failed reads/writes never remove the only old copy. Existing file 1 wins as before;
  versionless book, journey, gateway, `stages` and hero compatibility remain unchanged.

## Save-success presentation audit

| Surface/path | Behavior while selected file is unsaved |
|---|---|
| Home and death results | Progress/discoveries are labelled **IN MEMORY**; text says to keep the page open. |
| Pause/reload instructions | Explicitly warn that reload loses unsaved progress, instead of promising to keep unlocks. |
| Completed journal entries, gateway/quest rewards, book and waypoint details | Permanent/saved claims become session/in-memory wording before paragraph wrapping. |
| Shrine, power-pool and shop menus | Rank/payment/power changes still apply in this session; permanent labels become session-only. The persistent notice explains durability. |
| Accepted quests, hero selection, supplies, beacons, camps and ordinary reward banners | Continue to describe the action that occurred in memory; the global notice stays visible. None emits a separate successful-save toast. |
| Title/files and last-file preference | Notice stays visible after leaving an expedition; pending slots retain their own data; unreadable slots are not labelled empty. |
| Sword-aim setting | Uses the same safe storage queue; the setting remains usable when its write fails. |

`progressText` centralizes failure wording at the menu/world text boundaries, before wrapping.
It is presentation-only and cannot alter saved data or reward rules. Previously saved rewards may
receive conservative session wording while newer changes to the selected garden remain unsaved.

## Evidence and limitations

`runtime/storage_reliability` covers each failed file individually and all three together, latest
pending values, switching, successful reload, unavailable/cached reads, automatic retry, last-file
preference errors, legacy copy/cleanup failure, hidden existing/legacy protection and failed deletion.
`browser/storage_reliability` injects a throwing localStorage getter and QuotaExceededError, runs at
1440×810 and 640×360, and exercises real keyboard/pointer purchase, movement, journal, pause, title,
file selection, home, deletion and retry controls. It verifies actual browser reload of all three
files and automatic recovery without clicking. Existing progression and story suites are rerun.

All fixtures use in-memory Maps or isolated browser contexts with test-only origins. No player
browser profile or production-origin save is read, changed or cleared. These tests establish local
storage behavior, not MF-07 ordinary-play pacing. Browser data deletion and closing/reloading before
recovery still lose unsaved session progress; the game now states that limitation explicitly.

Final reports and inspected views: [session note](../log/2026-09-16-storage-reliability.md).
